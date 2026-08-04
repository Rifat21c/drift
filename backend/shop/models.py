from django.contrib.auth.hashers import check_password, make_password
from django.db import models


class Product(models.Model):
    class Category(models.TextChoices):
        T_SHIRTS = "T-Shirts"
        HOODIES = "Hoodies"
        SWEATPANTS = "Sweatpants"
        OUTERWEAR = "Outerwear"
        ACCESSORIES = "Accessories"

    id = models.SlugField(primary_key=True, max_length=90)
    name = models.CharField(max_length=160)
    category = models.CharField(max_length=32, choices=Category.choices)
    drop = models.CharField(max_length=160)
    price = models.DecimalField(max_digits=8, decimal_places=2)
    compare_at = models.DecimalField(max_digits=8, decimal_places=2, blank=True, null=True)
    rating = models.DecimalField(max_digits=3, decimal_places=1)
    reviews = models.PositiveIntegerField(default=0)
    tags = models.JSONField(default=list)
    sizes = models.JSONField(default=list)
    colors = models.JSONField(default=list)
    image = models.CharField(max_length=255)
    gallery = models.JSONField(default=list)
    description = models.TextField()
    stock = models.PositiveIntegerField(default=0)
    is_new = models.BooleanField(default=False)
    is_sale = models.BooleanField(default=False)
    active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("sort_order", "name")

    def __str__(self) -> str:
        return self.name


class Customer(models.Model):
    class Role(models.TextChoices):
        CUSTOMER = "customer"
        ADMIN = "admin"

    name = models.CharField(max_length=120)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=40, blank=True)
    password_hash = models.CharField(max_length=255)
    role = models.CharField(max_length=16, choices=Role.choices, default=Role.CUSTOMER)
    tier = models.CharField(max_length=80, default="Member")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("email",)

    def set_password(self, raw_password: str) -> None:
        self.password_hash = make_password(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password(raw_password, self.password_hash)

    def __str__(self) -> str:
        return self.email


class Order(models.Model):
    class ConfirmationEmailStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        SENT = "sent", "Sent"
        NOT_CONFIGURED = "not_configured", "Email not configured"
        FAILED = "failed", "Failed"

    public_id = models.CharField(max_length=24, unique=True)
    customer = models.ForeignKey(Customer, blank=True, null=True, on_delete=models.SET_NULL, related_name="orders")
    customer_name = models.CharField(max_length=160, default="")
    customer_email = models.EmailField(default="")
    customer_phone = models.CharField(max_length=40, blank=True)
    status = models.CharField(max_length=80, default="Order confirmed")
    date = models.CharField(max_length=80)
    items = models.JSONField(default=list)
    cart = models.JSONField(default=list)
    shipping = models.JSONField(default=dict)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2)
    payment_method = models.CharField(max_length=80, default="cash_on_delivery")
    payment_status = models.CharField(max_length=80, default="Pending")
    confirmation_email_status = models.CharField(
        max_length=24,
        choices=ConfirmationEmailStatus.choices,
        default=ConfirmationEmailStatus.PENDING,
    )
    confirmation_email_sent_at = models.DateTimeField(blank=True, null=True)
    confirmation_email_error = models.TextField(blank=True)
    progress = models.PositiveIntegerField(default=20)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return self.public_id
