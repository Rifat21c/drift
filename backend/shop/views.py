import json
from decimal import Decimal

from django.conf import settings
from django.core.validators import validate_email
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.core.exceptions import ValidationError
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST, require_http_methods

from .emails import email_backend_is_real_sender, send_order_confirmation_email
from .models import Customer, Order, Product


def money(value: Decimal) -> int | float:
    if value == value.to_integral_value():
        return int(value)
    return float(value)


def read_json(request) -> dict:
    try:
        return json.loads(request.body.decode("utf-8") or "{}")
    except json.JSONDecodeError:
        return {}


def session_customer(request) -> Customer | None:
    customer_id = request.session.get("customer_id")
    if not customer_id:
        return None

    return Customer.objects.filter(id=customer_id).first()


def require_admin_customer(request) -> Customer | JsonResponse:
    customer = session_customer(request)
    if not customer or customer.role != Customer.Role.ADMIN:
        return JsonResponse({"detail": "Store owner access is required."}, status=403)

    return customer


def product_payload(product: Product) -> dict:
    return {
        "id": product.id,
        "name": product.name,
        "category": product.category,
        "drop": product.drop,
        "price": money(product.price),
        "compareAt": money(product.compare_at) if product.compare_at is not None else None,
        "rating": float(product.rating),
        "reviews": product.reviews,
        "tags": product.tags,
        "sizes": product.sizes,
        "colors": product.colors,
        "image": product.image,
        "gallery": product.gallery,
        "description": product.description,
        "stock": product.stock,
        "isNew": product.is_new,
        "isSale": product.is_sale,
    }


def customer_payload(customer: Customer) -> dict:
    return {
        "name": customer.name,
        "email": customer.email,
        "phone": customer.phone,
        "role": customer.role,
        "tier": customer.tier,
    }


def order_payload(order: Order, include_private: bool = False) -> dict:
    payload = {
        "id": order.public_id,
        "status": order.status,
        "date": order.date,
        "items": order.items,
        "total": money(order.total),
        "progress": order.progress,
        "paymentMethod": order.payment_method,
        "paymentStatus": order.payment_status,
        "confirmationEmailStatus": order.confirmation_email_status,
        "confirmationEmailError": order.confirmation_email_error,
        "confirmationEmailSentAt": order.confirmation_email_sent_at.isoformat() if order.confirmation_email_sent_at else None,
    }

    if include_private:
        payload.update(
            {
                "customer": {
                    "name": order.customer_name,
                    "email": order.customer_email,
                    "phone": order.customer_phone,
                },
                "shipping": order.shipping,
                "cart": order.cart,
                "subtotal": money(order.subtotal),
                "discount": money(order.discount),
                "shippingTotal": money(order.shipping_total),
                "createdAt": order.created_at.isoformat(),
            }
        )

    return payload


def order_admin_payload(order: Order) -> dict:
    return {
        **order_payload(order, include_private=True),
    }


@require_GET
def health(_request):
    return JsonResponse(
        {
            "status": "ok",
            "debug": settings.DEBUG,
            "products": Product.objects.filter(active=True).count(),
            "orders": Order.objects.count(),
            "emailConfigured": email_backend_is_real_sender(),
        }
    )


@require_GET
def products(_request):
    queryset = Product.objects.filter(active=True).order_by("sort_order", "name")
    return JsonResponse({"products": [product_payload(product) for product in queryset]})


@require_GET
def product_detail(_request, product_id: str):
    try:
        product = Product.objects.get(id=product_id, active=True)
    except Product.DoesNotExist:
        return JsonResponse({"detail": "Product not found."}, status=404)

    return JsonResponse({"product": product_payload(product)})


@csrf_exempt
@require_POST
def register(request):
    data = read_json(request)
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    phone = str(data.get("phone", "")).strip()

    if not name or not email or not password:
        return JsonResponse({"detail": "Name, email, and password are required."}, status=400)

    invalid_email = email_error(email)
    if invalid_email:
        return JsonResponse({"detail": invalid_email}, status=400)

    if len(password) < 8:
        return JsonResponse({"detail": "Password must be at least 8 characters."}, status=400)

    if Customer.objects.filter(email__iexact=email).exists():
        return JsonResponse({"detail": "An account already exists for this email."}, status=409)

    customer = Customer(name=name, email=email, phone=phone, role=Customer.Role.CUSTOMER, tier="Member")
    customer.set_password(password)
    customer.save()
    request.session["customer_id"] = customer.id

    return JsonResponse({"user": customer_payload(customer)}, status=201)


@csrf_exempt
@require_POST
def login(request):
    data = read_json(request)
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    try:
        customer = Customer.objects.get(email__iexact=email)
    except Customer.DoesNotExist:
        return JsonResponse({"detail": "Invalid email or password."}, status=401)

    if not customer.check_password(password):
        return JsonResponse({"detail": "Invalid email or password."}, status=401)

    request.session["customer_id"] = customer.id
    return JsonResponse({"user": customer_payload(customer)})


@csrf_exempt
@require_POST
def logout(request):
    request.session.flush()
    return JsonResponse({"status": "ok"})


def next_order_id() -> str:
    latest_public_id = Order.objects.order_by("-public_id").values_list("public_id", flat=True).first()
    try:
        base = int(str(latest_public_id).split("-")[-1]) + 1 if latest_public_id else 24001
    except ValueError:
        base = 24000 + Order.objects.count() + 1

    public_id = f"DM-{base}"
    while Order.objects.filter(public_id=public_id).exists():
        base += 1
        public_id = f"DM-{base}"
    return public_id


def date_label() -> str:
    today = timezone.localdate()
    return f"{today.strftime('%B')} {today.day}, {today.year}"


def shipping_value(shipping: dict, key: str) -> str:
    return str(shipping.get(key, "")).strip()


COMMON_EMAIL_TYPOS = {
    "gmail.vom": "gmail.com",
    "gamil.com": "gmail.com",
    "gmial.com": "gmail.com",
    "yahoo.vom": "yahoo.com",
    "hotmail.vom": "hotmail.com",
    "outlook.vom": "outlook.com",
}


def email_error(email: str) -> str | None:
    try:
        validate_email(email)
    except ValidationError:
        return "Enter a valid email address."

    domain = email.split("@")[-1].lower()
    if domain in COMMON_EMAIL_TYPOS:
        return f"Did you mean {email.rsplit('@', 1)[0]}@{COMMON_EMAIL_TYPOS[domain]}?"

    return None


@csrf_exempt
@require_http_methods(["GET", "POST"])
def orders(request):
    if request.method == "GET":
        email = request.GET.get("email", "").strip()
        queryset = Order.objects.select_related("customer").order_by("-public_id")
        if not email:
            return JsonResponse({"orders": []})

        requester = session_customer(request)
        if not requester:
            return JsonResponse({"detail": "Sign in to view orders."}, status=403)

        if requester and requester.role != Customer.Role.ADMIN and requester.email.lower() != email.lower():
            return JsonResponse({"detail": "You can only view orders for your account."}, status=403)

        queryset = queryset.filter(Q(customer__email__iexact=email) | Q(customer_email__iexact=email))
        return JsonResponse({"orders": [order_payload(order, include_private=bool(email)) for order in queryset[:20]]})

    data = read_json(request)
    cart = data.get("cart") or []
    coupon = str(data.get("coupon") or "").strip().upper()
    shipping = data.get("shipping") or {}
    payment_method = str(data.get("paymentMethod") or "cash_on_delivery").strip()
    customer = session_customer(request)

    if not cart:
        return JsonResponse({"detail": "Cart is empty."}, status=400)

    if not customer:
        return JsonResponse({"detail": "Sign in with a customer account before placing an order."}, status=403)

    registered_email = customer.email.strip().lower()
    invalid_email = email_error(registered_email)
    if invalid_email:
        return JsonResponse({"detail": invalid_email}, status=400)

    first_name = shipping_value(shipping, "firstName")
    last_name = shipping_value(shipping, "lastName")
    customer_name = f"{first_name} {last_name}".strip() or customer.name
    customer_email = registered_email
    customer_phone = shipping_value(shipping, "phone") or customer.phone
    shipping = {**shipping, "email": registered_email}

    required_shipping = {
        "first name": first_name,
        "last name": last_name,
        "email": customer_email,
        "phone": customer_phone,
        "address": shipping_value(shipping, "address"),
        "city": shipping_value(shipping, "city"),
        "postal code": shipping_value(shipping, "postal"),
        "country": shipping_value(shipping, "country"),
    }
    missing = [label for label, value in required_shipping.items() if not value]
    if missing:
        return JsonResponse({"detail": f"Missing checkout field: {', '.join(missing)}."}, status=400)

    if customer_phone and customer.phone != customer_phone:
        customer.phone = customer_phone
        customer.save(update_fields=["phone", "updated_at"])

    try:
        with transaction.atomic():
            subtotal = Decimal("0")
            line_items = []
            cart_snapshot = []

            for item in cart:
                product_id = str(item.get("productId", ""))
                quantity = max(1, int(item.get("quantity", 1)))
                product = Product.objects.select_for_update().get(id=product_id, active=True)

                if product.stock < quantity:
                    return JsonResponse(
                        {"detail": f"{product.name} only has {product.stock} left in stock."},
                        status=409,
                    )

                product.stock -= quantity
                product.save(update_fields=["stock", "updated_at"])

                subtotal += product.price * quantity
                line_items.append(product.name)
                cart_snapshot.append(
                    {
                        "productId": product.id,
                        "name": product.name,
                        "size": item.get("size"),
                        "color": item.get("color"),
                        "quantity": quantity,
                        "unitPrice": money(product.price),
                    }
                )

            discount = subtotal * Decimal("0.10") if coupon == "DRIFT10" else Decimal("0")
            shipping_cost = Decimal("0") if subtotal - discount > Decimal("150") else Decimal("12")
            total = subtotal - discount + shipping_cost

            order = Order.objects.create(
                public_id=next_order_id(),
                customer=customer,
                customer_name=customer_name,
                customer_email=customer_email,
                customer_phone=customer_phone,
                status="Order confirmed",
                date=date_label(),
                items=line_items,
                cart=cart_snapshot,
                shipping=shipping,
                subtotal=subtotal,
                discount=discount,
                shipping_total=shipping_cost,
                total=total,
                payment_method=payment_method,
                payment_status="Pending",
                progress=20,
            )
    except Product.DoesNotExist:
        return JsonResponse({"detail": "One or more cart items are unavailable."}, status=404)
    except (TypeError, ValueError):
        return JsonResponse({"detail": "Cart payload is invalid."}, status=400)

    send_order_confirmation_email(order)
    order.refresh_from_db()
    return JsonResponse({"order": order_payload(order, include_private=True)}, status=201)


@require_GET
def admin_orders(request):
    admin_customer = require_admin_customer(request)
    if isinstance(admin_customer, JsonResponse):
        return admin_customer

    queryset = Order.objects.select_related("customer").order_by("-public_id")
    return JsonResponse({"orders": [order_admin_payload(order) for order in queryset[:50]]})


@require_GET
def admin_stats(request):
    admin_customer = require_admin_customer(request)
    if isinstance(admin_customer, JsonResponse):
        return admin_customer

    revenue = sum((order.total for order in Order.objects.all()), Decimal("0"))
    return JsonResponse(
        {
            "products": Product.objects.filter(active=True).count(),
            "orders": Order.objects.count(),
            "revenue": money(revenue),
            "customers": Customer.objects.count(),
        }
    )
