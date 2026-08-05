import logging
import threading
from dataclasses import dataclass
from decimal import Decimal

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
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
    if settings.EMAIL_BACKEND == "django.core.mail.backends.locmem.EmailBackend":
        return ""

    if settings.EMAIL_BACKEND != "django.core.mail.backends.smtp.EmailBackend":
        return "Email is not using SMTP. Set DJANGO_EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend."

    checks = {
        "DJANGO_EMAIL_HOST": settings.EMAIL_HOST,
        "DJANGO_EMAIL_HOST_USER": settings.EMAIL_HOST_USER,
        "DJANGO_EMAIL_HOST_PASSWORD": settings.EMAIL_HOST_PASSWORD,
        "DJANGO_DEFAULT_FROM_EMAIL": settings.DEFAULT_FROM_EMAIL,
    }
    missing = [name for name, value in checks.items() if not str(value).strip()]
    if missing:
        return f"SMTP sender is missing: {', '.join(missing)}."

    placeholder_tokens = (
        "drift.local",
        "your-provider",
        "your-domain",
        "replace-this",
        "your-smtp-password",
    )
    placeholders = [
        name
        for name, value in checks.items()
        if any(token in str(value).lower() for token in placeholder_tokens)
    ]
    if placeholders:
        return f"SMTP sender still has placeholder values: {', '.join(placeholders)}."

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


def _send_email_thread(order: Order, message: EmailMultiAlternatives) -> None:
    try:
        try:
            sent_count = message.send(fail_silently=False)
        except Exception as exc:
            logger.exception("Could not send confirmation email for order %s.", order.public_id)
            result = EmailDeliveryResult(Order.ConfirmationEmailStatus.FAILED, str(exc))
            mark_order_email_result(order, result)
            return

        if sent_count > 0:
            result = EmailDeliveryResult(Order.ConfirmationEmailStatus.SENT)
        else:
            result = EmailDeliveryResult(Order.ConfirmationEmailStatus.FAILED, "Email backend returned zero sent messages.")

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

    message = EmailMultiAlternatives(
        subject=f"DRIFT order {order.public_id} confirmed",
        body=build_order_confirmation_text(order),
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[order.customer_email],
        reply_to=[settings.DRIFT_SUPPORT_EMAIL],
    )
    message.attach_alternative(build_order_confirmation_html(order), "text/html")

    threading.Thread(target=_send_email_thread, args=(order, message)).start()
    return EmailDeliveryResult(Order.ConfirmationEmailStatus.PENDING)
