from django.conf import settings
from django.core.mail import EmailMessage
from django.core.management.base import BaseCommand, CommandError

from shop.emails import email_configuration_error


class Command(BaseCommand):
    help = "Send a test email using the configured Django email backend."

    def add_arguments(self, parser):
        parser.add_argument("recipient", help="Email address that should receive the test email.")

    def handle(self, *args, **options):
        recipient = options["recipient"].strip()
        if not recipient:
            raise CommandError("Recipient email is required.")

        configuration_error = email_configuration_error()
        if configuration_error:
            raise CommandError(
                f"{configuration_error} This command only reports success when a real SMTP sender is configured."
            )

        message = EmailMessage(
            subject="DRIFT email test",
            body=(
                "This is a DRIFT email test.\n\n"
                f"Email backend: {settings.EMAIL_BACKEND}\n"
                f"Email host: {settings.EMAIL_HOST}\n"
                f"From: {settings.DEFAULT_FROM_EMAIL}\n"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[recipient],
            reply_to=[settings.DRIFT_SUPPORT_EMAIL],
        )
        sent_count = message.send(fail_silently=False)

        if sent_count:
            self.stdout.write(self.style.SUCCESS(f"Sent test email to {recipient}."))
        else:
            raise CommandError("Email backend did not send the message.")
