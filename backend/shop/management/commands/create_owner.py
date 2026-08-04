import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from shop.models import Customer


class Command(BaseCommand):
    help = "Create or update the store owner account for frontend and Django admin access."

    def handle(self, *args, **options):
        email = os.environ.get("DRIFT_OWNER_EMAIL", "").strip().lower()
        password = os.environ.get("DRIFT_OWNER_PASSWORD", "")
        name = os.environ.get("DRIFT_OWNER_NAME", "Store Owner").strip() or "Store Owner"

        if not email or not password:
            self.stdout.write(
                self.style.WARNING(
                    "Skipping owner account. Set DRIFT_OWNER_EMAIL and DRIFT_OWNER_PASSWORD to create one."
                )
            )
            return

        customer, _created = Customer.objects.update_or_create(
            email=email,
            defaults={
                "name": name,
                "role": Customer.Role.ADMIN,
                "tier": "Owner",
            },
        )
        customer.set_password(password)
        customer.save(update_fields=["password_hash", "updated_at"])

        User = get_user_model()
        admin_user, _created = User.objects.update_or_create(
            username=email,
            defaults={
                "email": email,
                "first_name": name,
                "is_staff": True,
                "is_superuser": True,
                "is_active": True,
            },
        )
        admin_user.set_password(password)
        admin_user.save()

        self.stdout.write(self.style.SUCCESS(f"Store owner account is ready for {email}."))
