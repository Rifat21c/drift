from django.core.management.base import BaseCommand, CommandError

from shop.emails import email_configuration_error, send_order_confirmation_email
from shop.models import Order


class Command(BaseCommand):
    help = "Send or resend order confirmation emails using the configured SMTP sender."

    def add_arguments(self, parser):
        parser.add_argument("public_ids", nargs="*", help="Order IDs, for example DM-24004.")
        parser.add_argument(
            "--all-unsent",
            action="store_true",
            help="Send confirmations for pending, failed, or not-configured orders.",
        )

    def handle(self, *args, **options):
        configuration_error = email_configuration_error()
        if configuration_error:
            raise CommandError(configuration_error)

        public_ids = options["public_ids"]
        all_unsent = options["all_unsent"]
        if not public_ids and not all_unsent:
            raise CommandError("Pass one or more order IDs, or use --all-unsent.")

        queryset = Order.objects.all()
        if all_unsent:
            queryset = queryset.filter(
                confirmation_email_status__in=[
                    Order.ConfirmationEmailStatus.PENDING,
                    Order.ConfirmationEmailStatus.NOT_CONFIGURED,
                    Order.ConfirmationEmailStatus.FAILED,
                ]
            )
        else:
            queryset = queryset.filter(public_id__in=public_ids)
            found_ids = set(queryset.values_list("public_id", flat=True))
            missing_ids = sorted(set(public_ids) - found_ids)
            if missing_ids:
                raise CommandError(f"Order not found: {', '.join(missing_ids)}")

        orders = list(queryset.order_by("public_id"))
        if not orders:
            self.stdout.write(self.style.WARNING("No orders need confirmation email resend."))
            return

        sent = 0
        failed = 0
        for order in orders:
            result = send_order_confirmation_email(order)
            if result.status in (Order.ConfirmationEmailStatus.SENT, Order.ConfirmationEmailStatus.PENDING):
                sent += 1
                self.stdout.write(self.style.SUCCESS(f"Sent (or enqueued) confirmation for {order.public_id} to {order.customer_email}."))
            else:
                failed += 1
                self.stdout.write(
                    self.style.ERROR(f"{order.public_id} was not sent: {result.status} {result.error}".strip())
                )

        if failed:
            raise CommandError(f"Sent {sent}; failed {failed}.")

        self.stdout.write(self.style.SUCCESS(f"Sent {sent} confirmation email(s)."))
