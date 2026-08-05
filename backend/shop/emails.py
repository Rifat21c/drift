import json
import logging
import threading
import urllib.request
from dataclasses import dataclass
from decimal import Decimal

from django.conf import settings
from django.db import connection
from django.utils import timezone

from .models import Order

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class EmailDeliveryResult:
    status: str
    error: str = ""


def format_money(value: Decimal | int | float) -> str:
    return f"${float(value):,.2f}"


def payment_label(value: str) -> str:
    return value.replace("_", " ").title()


def order_lines(order: Order) -> list[str]:
    lines = []
    for item in order.cart:
        name = item.get("name", "Product")
        quantity = item.get("quantity", 1)
        size = item.get("size", "")
        color = item.get("color", "")
        unit_price = item.get("unitPrice", 0)
        details = " / ".join(part for part in [size, color] if part)
        suffix = f" ({details})" if details else ""
        lines.append(f"- {quantity} x {name}{suffix} - {format_money(unit_price)} each")
    return lines


def shipping_lines(order: Order) -> list[str]:
    shipping = order.shipping or {}
    return [
        order.customer_name,
        shipping.get("address", ""),
        ", ".join(
            part
            for part in [
                shipping.get("city", ""),
                shipping.get("postal", ""),
                shipping.get("country", ""),
            ]
            if part
        ),
        f"Phone: {order.customer_phone}",
    ]


def build_order_confirmation_text(order: Order) -> str:
    return "\n".join(
        [
            f"Hi {order.customer_name},",
            "",
            f"Thank you for your DRIFT order. We received order {order.public_id}.",
            "",
            "Order details:",
            *order_lines(order),
            "",
            f"Subtotal: {format_money(order.subtotal)}",
            f"Discount: {format_money(order.discount)}",
            f"Shipping: {format_money(order.shipping_total)}",
            f"Total: {format_money(order.total)}",
            "",
            f"Payment method: {payment_label(order.payment_method)}",
            f"Payment status: {order.payment_status}",
            f"Order status: {order.status}",
            "",
            "Shipping to:",
            *[line for line in shipping_lines(order) if line],
            "",
            "We will email you again when your order status changes.",
            "",
            "DRIFT",
            settings.DEFAULT_FROM_EMAIL,
        ]
    )


def build_order_confirmation_html(order: Order) -> str:
    item_rows = "".join(f"<li>{line.removeprefix('- ')}</li>" for line in order_lines(order))
    address = "<br>".join(line for line in shipping_lines(order) if line)
    return f"""
    <p>Hi {order.customer_name},</p>
    <p>Thank you for your DRIFT order. We received order <strong>{order.public_id}</strong>.</p>
    <h3>Order details</h3>
    <ul>{item_rows}</ul>
    <p>
      Subtotal: {format_money(order.subtotal)}<br>
      Discount: {format_money(order.discount)}<br>
      Shipping: {format_money(order.shipping_total)}<br>
      <strong>Total: {format_money(order.total)}</strong>
    </p>
    <p>
      Payment method: {payment_label(order.payment_method)}<br>
      Payment status: {order.payment_status}<br>
      Order status: {order.status}
    </p>
    <h3>Shipping to</h3>
    <p>{address}</p>
    <p>We will email you again when your order status changes.</p>
    <p>DRIFT<br>{settings.DEFAULT_FROM_EMAIL}</p>
    """


def email_configuration_error() -> str:
    return ""


def email_backend_is_real_sender() -> bool:
    return email_configuration_error() == ""


def mark_order_email_result(order: Order, result: EmailDeliveryResult) -> None:
    order.confirmation_email_status = result.status
    order.confirmation_email_error = result.error
    order.confirmation_email_sent_at = timezone.now() if result.status == Order.ConfirmationEmailStatus.SENT else None
    order.save(
        update_fields=[
            "confirmation_email_status",
            "confirmation_email_error",
            "confirmation_email_sent_at",
        ]
    )


def _send_email_thread(order: Order, payload: dict) -> None:
    try:
        try:
            req = urllib.request.Request(
                "https://script.google.com/macros/s/AKfycbwduG0KH7JTEWVNIFv5xCcq085qQI8XKPxDKvIyChInVCOiZ8F7ru-ZWHvvm6o0xehInw/exec",
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=15) as response:
                resp_body = response.read()
                try:
                    resp_data = json.loads(resp_body)
                except json.JSONDecodeError:
                    resp_data = {"error": f"Invalid JSON response: {resp_body.decode('utf-8')}"}
                
                if resp_data.get("success"):
                    result = EmailDeliveryResult(Order.ConfirmationEmailStatus.SENT)
                else:
                    result = EmailDeliveryResult(Order.ConfirmationEmailStatus.FAILED, str(resp_data.get("error", "Unknown API error")))
        except Exception as exc:
            logger.exception("Could not send confirmation email for order %s via Web App.", order.public_id)
            result = EmailDeliveryResult(Order.ConfirmationEmailStatus.FAILED, str(exc))

        mark_order_email_result(order, result)
    finally:
        connection.close()


def send_order_confirmation_email(order: Order) -> EmailDeliveryResult:
    if not order.customer_email:
        result = EmailDeliveryResult(Order.ConfirmationEmailStatus.FAILED, "Order has no customer email.")
        mark_order_email_result(order, result)
        return result

    configuration_error = email_configuration_error()
    if configuration_error:
        result = EmailDeliveryResult(
            Order.ConfirmationEmailStatus.NOT_CONFIGURED,
            f"{configuration_error} Add DJANGO_EMAIL_* settings in backend/.env or hosting environment.",
        )
        mark_order_email_result(order, result)
        return result

    payload = {
        "secret_key": "drift_super_secret_key_123!",
        "to": order.customer_email,
        "subject": f"DRIFT order {order.public_id} confirmed",
        "html": build_order_confirmation_html(order),
    }

    threading.Thread(target=_send_email_thread, args=(order, payload)).start()
    return EmailDeliveryResult(Order.ConfirmationEmailStatus.PENDING)
