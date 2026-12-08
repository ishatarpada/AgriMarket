import logging
import uuid
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.files.storage import FileSystemStorage
from django.core.mail import send_mail
from django.core.signing import BadSignature, SignatureExpired, TimestampSigner
from django.db import transaction
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from PIL import Image, UnidentifiedImageError

from .models import (
    Address,
    Cart,
    CartItem,
    Inventory,
    Notification,
    Order,
    OrderItem,
    Payment,
    Product,
)

logger = logging.getLogger("agrimarket")


class AuthTokenService:
    """Generates and validates email verification & password reset tokens (Flowchart 2)."""

    _signer = TimestampSigner(salt="agrimarket-email-verify")

    @classmethod
    def make_email_verification_token(cls, user_id: int) -> str:
        return cls._signer.sign(str(user_id))

    @classmethod
    def verify_email_token(cls, token: str, max_age: int = 86400) -> int | None:
        try:
            raw = cls._signer.unsign(token, max_age=max_age)
            return int(raw)
        except (BadSignature, SignatureExpired, ValueError):
            return None

    @staticmethod
    def make_password_reset_payload(user) -> tuple[str, str]:
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        return uid, token

    @staticmethod
    def resolve_password_reset(uidb64: str, token: str, user_model):
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = user_model.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, user_model.DoesNotExist):
            return None
        if default_token_generator.check_token(user, token):
            return user
        return None


class NotificationService:
    """Persists DB notifications and dispatches Email/SMS notifications (Flowchart 1 & 8)."""

    @staticmethod
    def notify(user, message: str, email_subject: str | None = None) -> Notification:
        notif = Notification.objects.create(user=user, message=message)
        if email_subject:
            try:
                send_mail(
                    subject=email_subject,
                    message=message,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=True,
                )
            except Exception as exc:
                logger.warning("Email dispatch warning for %s: %s", user.email, exc)
        return notif


class LocationService:
    """Validates delivery addresses before stock/payment processing (Flowchart 5 & 8)."""

    @staticmethod
    def validate_address(address: Address) -> tuple[bool, str]:
        if not address.line1 or len(address.line1.strip()) < 4:
            return False, "Invalid delivery address: street line is too short."
        if not address.city or len(address.city.strip()) < 2:
            return False, "Invalid delivery address: city is required."
        if not address.country or len(address.country.strip()) < 2:
            return False, "Invalid delivery address: country is required."
        return True, "Address verified."


class PaymentGatewayService:
    """External payment gateway adapter (Flowchart 5 & 8)."""

    @staticmethod
    def charge(order: Order, outcome: str = "success", card_last4: str = "4242") -> tuple[bool, Payment, str]:
        """
        Process payment through the configured gateway mode.
        In sandbox mode, accepts outcome='success' or 'fail' so Flowchart 5 retry/cancel
        paths can be exercised end-to-end.
        """
        ref = f"GW-{uuid.uuid4().hex[:12].upper()}"
        if settings.PAYMENT_GATEWAY_MODE == "sandbox" and outcome == "fail":
            payment = Payment.objects.create(
                order=order,
                amount=order.total,
                status=Payment.STATUS_FAILED,
                gateway_reference=ref,
            )
            logger.info("Payment failed for order=%s ref=%s", order.id, ref)
            return False, payment, "Payment declined by gateway. You can retry or cancel."

        payment = Payment.objects.create(
            order=order,
            amount=order.total,
            status=Payment.STATUS_SUCCEEDED,
            gateway_reference=f"{ref}-{card_last4}",
        )
        logger.info("Payment succeeded for order=%s ref=%s", order.id, payment.gateway_reference)
        return True, payment, "Payment confirmed."


class FileUploadService:
    """Validates and stores product images safely (Flowchart 4 & 7)."""

    @staticmethod
    def validate_and_save_product_image(uploaded_file) -> str:
        if uploaded_file.size > settings.MAX_IMAGE_UPLOAD_BYTES:
            raise ValidationError("Image exceeds maximum allowed size of 5 MB.")

        ext = Path(uploaded_file.name).suffix.lower()
        if ext not in settings.ALLOWED_IMAGE_EXTENSIONS:
            raise ValidationError("Unsupported file extension. Allowed: .jpg, .jpeg, .png, .webp.")

        try:
            uploaded_file.seek(0)
            with Image.open(uploaded_file) as img:
                img_format = img.format
                img.verify()
            if img_format not in settings.ALLOWED_IMAGE_FORMATS:
                raise ValidationError("Invalid image content format.")
        except (UnidentifiedImageError, OSError, ValueError) as exc:
            raise ValidationError("Uploaded file is not a valid image.") from exc

        uploaded_file.seek(0)
        storage = FileSystemStorage(
            location=Path(settings.MEDIA_ROOT) / "products",
            base_url=f"{settings.MEDIA_URL}products/",
        )
        safe_name = f"{uuid.uuid4().hex}{ext}"
        saved_name = storage.save(safe_name, uploaded_file)
        return storage.url(saved_name)


class OrderCheckoutService:
    """Implements Flowchart 5: address validation -> stock check -> order -> payment/retry/cancel."""

    @staticmethod
    def get_or_create_cart(user) -> Cart:
        cart, _ = Cart.objects.get_or_create(user=user)
        return cart

    @staticmethod
    @transaction.atomic
    def create_order_from_cart(user, address_id: int) -> tuple[Order | None, dict | None]:
        cart = Cart.objects.filter(user=user).first()
        if not cart:
            return None, {"code": "empty_cart", "detail": "Your cart is empty."}

        cart_items = list(cart.items.select_related("product", "product__inventory"))
        if not cart_items:
            return None, {"code": "empty_cart", "detail": "Your cart is empty."}

        try:
            address = Address.objects.get(id=address_id, user=user)
        except Address.DoesNotExist:
            return None, {"code": "invalid_address", "detail": "Invalid delivery address selected."}

        addr_ok, addr_msg = LocationService.validate_address(address)
        if not addr_ok:
            return None, {"code": "invalid_address", "detail": addr_msg}

        # Lock inventory rows to prevent race conditions during stock verification
        product_ids = [item.product_id for item in cart_items]
        inventories = {
            inv.product_id: inv
            for inv in Inventory.objects.select_for_update().filter(product_id__in=product_ids)
        }

        insufficient = []
        total = Decimal("0.00")
        for item in cart_items:
            inv = inventories.get(item.product_id)
            available = inv.quantity if inv else 0
            if not item.product.is_active or item.quantity <= 0 or item.quantity > available:
                insufficient.append(
                    {
                        "product_id": item.product_id,
                        "product_name": item.product.name,
                        "requested": item.quantity,
                        "available": available,
                    }
                )
            total += item.product.price * item.quantity

        if insufficient:
            return None, {
                "code": "insufficient_stock",
                "detail": "Insufficient stock for one or more cart items.",
                "items": insufficient,
            }

        order = Order.objects.create(
            user=user,
            delivery_address=address,
            status=Order.STATUS_PENDING,
            total=total,
        )
        for item in cart_items:
            OrderItem.objects.create(
                order=order,
                product=item.product,
                quantity=item.quantity,
                unit_price=item.product.price,
            )

        return order, None

    @staticmethod
    @transaction.atomic
    def process_order_payment(order: Order, outcome: str = "success", card_last4: str = "4242"):
        order = Order.objects.select_for_update().get(pk=order.pk)
        if order.status == Order.STATUS_CANCELLED:
            return False, None, "Order has already been cancelled."
        if order.status in {Order.STATUS_CONFIRMED, Order.STATUS_PROCESSING, Order.STATUS_SHIPPED, Order.STATUS_DELIVERED}:
            return True, order.payments.filter(status=Payment.STATUS_SUCCEEDED).first(), "Order already paid."

        order_items = list(order.items.select_related("product"))
        product_ids = [item.product_id for item in order_items]
        inventories = {
            inv.product_id: inv
            for inv in Inventory.objects.select_for_update().filter(product_id__in=product_ids)
        }

        for item in order_items:
            inv = inventories.get(item.product_id)
            if not inv or inv.quantity < item.quantity:
                return False, None, f"Insufficient stock for {item.product.name}."

        ok, payment, msg = PaymentGatewayService.charge(order, outcome=outcome, card_last4=card_last4)
        if not ok:
            return False, payment, msg

        # Deduct stock & clear cart on successful payment
        for item in order_items:
            inv = inventories[item.product_id]
            inv.quantity -= item.quantity
            inv.save(update_fields=["quantity", "updated_at"])

            # Notify product owner (Farmer/Seller)
            NotificationService.notify(
                item.product.seller,
                f"New order #{order.id}: {item.quantity} x {item.product.name} purchased.",
                email_subject=f"AgriMarket Order #{order.id} Received",
            )

        order.status = Order.STATUS_CONFIRMED
        order.save(update_fields=["status"])

        CartItem.objects.filter(cart__user=order.user).delete()
        NotificationService.notify(
            order.user,
            f"Order #{order.id} confirmed! Total ${order.total} paid (Ref: {payment.gateway_reference}).",
            email_subject=f"AgriMarket Order #{order.id} Confirmation",
        )
        return True, payment, msg

    @staticmethod
    @transaction.atomic
    def cancel_order(order: Order) -> Order:
        order = Order.objects.select_for_update().get(pk=order.pk)
        if order.status == Order.STATUS_CANCELLED:
            return order
        if order.status == Order.STATUS_PENDING:
            order.status = Order.STATUS_CANCELLED
            order.save(update_fields=["status"])
            Payment.objects.create(
                order=order,
                amount=order.total,
                status=Payment.STATUS_CANCELLED,
                gateway_reference="USER_CANCELLED",
            )
            NotificationService.notify(order.user, f"Order #{order.id} was cancelled.")
        return order
