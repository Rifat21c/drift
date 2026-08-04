import json
from decimal import Decimal

from django.core import mail
from django.test import TestCase, override_settings

from .models import Customer, Order, Product


def create_product(product_id: str = "signal-oversized-tee", stock: int = 5) -> Product:
    return Product.objects.create(
        id=product_id,
        name="Signal Oversized Tee",
        category="T-Shirts",
        drop="Tokyo Static Drop",
        price=Decimal("68"),
        compare_at=Decimal("88"),
        rating=Decimal("4.9"),
        reviews=146,
        tags=["oversized"],
        sizes=["S", "M", "L"],
        colors=[{"name": "Ink", "value": "#090907"}],
        image="/photos/signal-tee.jpg",
        gallery=["/photos/signal-tee.jpg"],
        description="Heavyweight cotton jersey.",
        stock=stock,
        is_new=True,
        is_sale=True,
    )


def checkout_payload(email: str = "customer@example.com") -> dict:
    return {
        "customer": {"email": email},
        "coupon": "DRIFT10",
        "paymentMethod": "cash_on_delivery",
        "shipping": {
            "firstName": "Taylor",
            "lastName": "Reed",
            "email": email,
            "phone": "+1 555 0148",
            "address": "120 Market Street",
            "city": "New York",
            "postal": "10001",
            "country": "United States",
        },
        "cart": [
            {
                "productId": "signal-oversized-tee",
                "size": "M",
                "color": "Ink",
                "quantity": 2,
            }
        ],
    }


@override_settings(ALLOWED_HOSTS=["localhost", "testserver"], DEBUG=False)
class ShopApiTests(TestCase):
    def setUp(self) -> None:
        self.customer = Customer.objects.create(
            name="Taylor Reed",
            email="customer@example.com",
            phone="+1 555 0148",
            role="customer",
            tier="Member",
        )
        self.customer.set_password("strongpass123")
        self.customer.save()
        create_product()

    def sign_in_customer(self) -> None:
        response = self.client.post(
            "/api/auth/login/",
            data=json.dumps({"email": "customer@example.com", "password": "strongpass123"}),
            content_type="application/json",
            HTTP_HOST="localhost",
        )
        self.assertEqual(response.status_code, 200)

    def test_health_reports_debug_false(self):
        response = self.client.get("/api/health/", HTTP_HOST="localhost")

        self.assertEqual(response.status_code, 200)
        self.assertIs(response.json()["debug"], False)

    def test_product_catalog_returns_frontend_shape(self):
        response = self.client.get("/api/products/", HTTP_HOST="localhost")

        self.assertEqual(response.status_code, 200)
        product = response.json()["products"][0]
        self.assertEqual(product["id"], "signal-oversized-tee")
        self.assertEqual(product["compareAt"], 88)
        self.assertEqual(product["isNew"], True)

    def test_register_creates_customer_account(self):
        response = self.client.post(
            "/api/auth/register/",
            data=json.dumps(
                {
                    "name": "Morgan Lane",
                    "email": "morgan@example.com",
                    "phone": "+1 555 0199",
                    "password": "anotherstrongpass",
                }
            ),
            content_type="application/json",
            HTTP_HOST="localhost",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["user"]["email"], "morgan@example.com")
        self.assertTrue(Customer.objects.filter(email="morgan@example.com").exists())

    def test_login_returns_customer_without_password(self):
        response = self.client.post(
            "/api/auth/login/",
            data=json.dumps({"email": "customer@example.com", "password": "strongpass123"}),
            content_type="application/json",
            HTTP_HOST="localhost",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["user"]["email"], "customer@example.com")
        self.assertNotIn("password", response.json()["user"])

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.console.EmailBackend")
    def test_order_creation_stores_customer_details_and_reduces_stock(self):
        self.sign_in_customer()

        response = self.client.post(
            "/api/orders/",
            data=json.dumps(checkout_payload()),
            content_type="application/json",
            HTTP_HOST="localhost",
        )

        self.assertEqual(response.status_code, 201)
        order = response.json()["order"]
        self.assertEqual(order["total"], 134.4)
        self.assertEqual(order["customer"]["email"], "customer@example.com")
        self.assertEqual(order["shipping"]["address"], "120 Market Street")
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(Product.objects.get(id="signal-oversized-tee").stock, 3)
        self.assertEqual(Order.objects.get().confirmation_email_status, Order.ConfirmationEmailStatus.NOT_CONFIGURED)

    def test_order_creation_requires_customer_account(self):
        response = self.client.post(
            "/api/orders/",
            data=json.dumps(checkout_payload()),
            content_type="application/json",
            HTTP_HOST="localhost",
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["detail"], "Sign in with a customer account before placing an order.")
        self.assertEqual(Order.objects.count(), 0)

    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
        DEFAULT_FROM_EMAIL="DRIFT <orders@example.com>",
        DRIFT_SUPPORT_EMAIL="support@example.com",
    )
    def test_order_creation_sends_confirmation_email_with_details(self):
        self.sign_in_customer()

        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.post(
                "/api/orders/",
                data=json.dumps(checkout_payload(email="different@example.com")),
                content_type="application/json",
                HTTP_HOST="localhost",
            )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(len(mail.outbox), 1)
        message = mail.outbox[0]
        self.assertEqual(message.to, ["customer@example.com"])
        self.assertIn("DRIFT order DM-24001 confirmed", message.subject)
        self.assertIn("Signal Oversized Tee", message.body)
        self.assertIn("120 Market Street", message.body)
        self.assertIn("Total: $134.40", message.body)
        order = Order.objects.get()
        self.assertEqual(order.customer_email, "customer@example.com")
        self.assertEqual(order.shipping["email"], "customer@example.com")
        self.assertEqual(order.confirmation_email_status, Order.ConfirmationEmailStatus.SENT)
        self.assertIsNotNone(order.confirmation_email_sent_at)

    def test_register_rejects_common_email_typo(self):
        response = self.client.post(
            "/api/auth/register/",
            data=json.dumps(
                {
                    "name": "Morgan Lane",
                    "email": "customer@gmail.vom",
                    "phone": "+1 555 0199",
                    "password": "anotherstrongpass",
                }
            ),
            content_type="application/json",
            HTTP_HOST="localhost",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("customer@gmail.com", response.json()["detail"])
        self.assertFalse(Customer.objects.filter(email="customer@gmail.vom").exists())

    def test_admin_orders_show_received_buyer_details(self):
        owner = Customer.objects.create(
            name="Store Owner",
            email="owner@example.com",
            role="admin",
            tier="Owner",
        )
        owner.set_password("ownerstrongpass")
        owner.save()
        self.sign_in_customer()
        self.client.post(
            "/api/orders/",
            data=json.dumps(checkout_payload()),
            content_type="application/json",
            HTTP_HOST="localhost",
        )
        self.client.post("/api/auth/logout/", content_type="application/json", HTTP_HOST="localhost")
        self.client.post(
            "/api/auth/login/",
            data=json.dumps({"email": "owner@example.com", "password": "ownerstrongpass"}),
            content_type="application/json",
            HTTP_HOST="localhost",
        )

        response = self.client.get("/api/admin/orders/", HTTP_HOST="localhost")

        self.assertEqual(response.status_code, 200)
        order = response.json()["orders"][0]
        self.assertEqual(order["customer"]["name"], "Taylor Reed")
        self.assertEqual(order["cart"][0]["name"], "Signal Oversized Tee")
