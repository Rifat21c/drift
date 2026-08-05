from django.contrib import admin, messages

from .emails import email_configuration_error, send_order_confirmation_email
from .models import Customer, Order, Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "price", "stock", "is_new", "is_sale", "active")
    list_filter = ("category", "is_new", "is_sale", "active")
    search_fields = ("id", "name", "drop", "tags")
    ordering = ("sort_order", "name")


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "phone", "role", "tier")
    list_filter = ("role", "tier")
    search_fields = ("name", "email")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "public_id",
        "customer_name",
        "customer_email",
        "status",
        "payment_status",
        "confirmation_email_status",
        "total",
        "created_at",
    )
    list_filter = ("status", "payment_status", "payment_method", "confirmation_email_status")
    search_fields = ("public_id", "customer_email", "customer_name", "customer_phone")
    readonly_fields = ("created_at", "confirmation_email_sent_at", "confirmation_email_error")
    actions = ("resend_confirmation_emails",)

    @admin.action(description="Send or resend confirmation email")
    def resend_confirmation_emails(self, request, queryset):
        configuration_error = email_configuration_error()
        if configuration_error:
            self.message_user(request, configuration_error, messages.ERROR)
            return

        sent = 0
        failed = 0
        for order in queryset:
            result = send_order_confirmation_email(order)
            if result.status in (Order.ConfirmationEmailStatus.SENT, Order.ConfirmationEmailStatus.PENDING):
                sent += 1
            else:
                failed += 1

        level = messages.SUCCESS if failed == 0 else messages.WARNING
        self.message_user(
            request,
            f"Sent {sent} confirmation email(s). Failed {failed}.",
            level,
        )
