import logging
from decimal import Decimal

from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import connection, transaction
from django.db.models import Q, Sum
from django.middleware.csrf import get_token
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import (
    Address,
    BankDetail,
    CartItem,
    Category,
    FAQ,
    Inventory,
    Notification,
    Order,
    Permission,
    Product,
    ProductImage,
    Role,
    RolePermission,
    SupportTicket,
    User,
    UserProfile,
    UserRole,
)
from .rbac import HasRBACPermission, require_permission
from .serializers import (
    AddressSerializer,
    BankDetailSerializer,
    CartSerializer,
    CategorySerializer,
    FAQSerializer,
    InventorySerializer,
    LoginSerializer,
    NotificationSerializer,
    OrderSerializer,
    PermissionSerializer,
    ProductSerializer,
    RegisterSerializer,
    RoleSerializer,
    SupportTicketSerializer,
    UserProfileSerializer,
    UserSummarySerializer,
)
from .services import (
    AuthTokenService,
    FileUploadService,
    NotificationService,
    OrderCheckoutService,
)

logger = logging.getLogger("agrimarket")


class HealthCheckView(APIView):
    """Monitoring & database health probe (Flowchart 8)."""

    permission_classes = [AllowAny]

    def get(self, request):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
            db_ok = True
        except Exception as exc:
            logger.error("Health check DB error: %s", exc)
            db_ok = False
        return Response(
            {
                "status": "ok" if db_ok else "degraded",
                "database": "connected" if db_ok else "unreachable",
                "timestamp": timezone.now().isoformat(),
            },
            status=status.HTTP_200_OK if db_ok else status.HTTP_503_SERVICE_UNAVAILABLE,
        )


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfInitView(APIView):
    """Issues CSRF cookie for SPA clients."""

    permission_classes = [AllowAny]

    def get(self, request):
        token = get_token(request)
        return Response({"csrfToken": token})


class RegisterView(APIView):
    """Public registration with email verification link generation (Flowchart 2)."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @transaction.atomic
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = User.objects.create_user(
            email=data["email"],
            password=data["password"],
            is_active=True,
            email_verified=False,
        )
        UserProfile.objects.create(
            user=user,
            full_name=data["full_name"].strip(),
            phone=data.get("phone", "").strip(),
        )
        role_name = data.get("role", Role.CUSTOMER)
        role, _ = Role.objects.get_or_create(name=role_name)
        UserRole.objects.create(user=user, role=role)

        token = AuthTokenService.make_email_verification_token(user.id)
        verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
        NotificationService.notify(
            user,
            f"Verify your AgriMarket email address: {verify_url}",
            email_subject="Verify your AgriMarket account",
        )
        logger.info("Registered user=%s role=%s", user.email, role_name)
        return Response(
            {
                "message": "Registration successful. Please verify your email before logging in.",
                "verification_token": token if settings.DEBUG else None,
                "verify_url": verify_url if settings.DEBUG else None,
            },
            status=status.HTTP_201_CREATED,
        )


class VerifyEmailView(APIView):
    """Email verification link handler (Flowchart 2)."""

    permission_classes = [AllowAny]

    def post(self, request):
        token = (request.data.get("token") or "").strip()
        if not token:
            return Response({"detail": "Verification token is required."}, status=status.HTTP_400_BAD_REQUEST)
        user_id = AuthTokenService.verify_email_token(token)
        if not user_id:
            return Response({"detail": "Invalid or expired verification link."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            user = User.objects.get(pk=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User account not found."}, status=status.HTTP_404_NOT_FOUND)
        user.email_verified = True
        user.save(update_fields=["email_verified"])
        return Response({"message": "Email verified successfully. You may now sign in."})


class ResendVerificationView(APIView):
    """Resends email verification link for unverified accounts (Flowchart 2)."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        email = (request.data.get("email") or "").strip().lower()
        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response({"message": "If the account exists, a verification link has been sent."})
        if user.email_verified:
            return Response({"message": "Email is already verified."})

        token = AuthTokenService.make_email_verification_token(user.id)
        verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
        NotificationService.notify(
            user,
            f"Verify your AgriMarket email address: {verify_url}",
            email_subject="AgriMarket Email Verification",
        )
        return Response(
            {
                "message": "Verification email sent.",
                "verification_token": token if settings.DEBUG else None,
                "verify_url": verify_url if settings.DEBUG else None,
            }
        )


class LoginView(APIView):
    """
    Implements Flowchart 2 & 3 Step 01:
    1. Validate credentials
    2. Check account active
    3. Check email verified
    4. Identify role & dashboard permission
    5. Create HttpOnly session + CSRF cookie
    """

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].strip().lower()
        password = serializer.validated_data["password"]

        existing = User.objects.filter(email__iexact=email).first()
        if not existing or not existing.check_password(password):
            return Response(
                {"code": "invalid_credentials", "detail": "Invalid credentials. Please check your email and password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not existing.is_active:
            return Response(
                {"code": "inactive_account", "detail": "Your account is inactive. Please contact support."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if not existing.email_verified:
            return Response(
                {"code": "unverified_email", "detail": "Your email address is not verified yet."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if not existing.has_rbac_permission("dashboard.view"):
            return Response(
                {"code": "permission_denied", "detail": "Permission denied: no authorized dashboard access."},
                status=status.HTTP_403_FORBIDDEN,
            )

        user = authenticate(request, username=existing.email, password=password)
        if not user:
            return Response(
                {"code": "invalid_credentials", "detail": "Authentication failed."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        login(request, user)
        csrf_token = get_token(request)
        logger.info("User logged in: %s role=%s", user.email, user.primary_role())
        return Response(
            {
                "message": "Login successful.",
                "csrfToken": csrf_token,
                "user": UserSummarySerializer(user).data,
            }
        )


class LogoutView(APIView):
    """Invalidates server session & clears cookie (Flowchart 2)."""

    permission_classes = [AllowAny]

    def post(self, request):
        if request.user.is_authenticated:
            logger.info("User logged out: %s", request.user.email)
        logout(request)
        response = Response({"message": "Successfully logged out."})
        response.delete_cookie(settings.SESSION_COOKIE_NAME)
        return response


class MeView(APIView):
    """Returns current authenticated user profile, roles, permissions, and modules."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"user": UserSummarySerializer(request.user).data})


class ForgotPasswordView(APIView):
    """Generates password reset email link (Flowchart 2)."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        email = (request.data.get("email") or "").strip().lower()
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if not user:
            return Response({"message": "If an account exists, a password reset link has been sent."})
        uid, token = AuthTokenService.make_password_reset_payload(user)
        reset_url = f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}"
        NotificationService.notify(
            user,
            f"Reset your AgriMarket password: {reset_url}",
            email_subject="AgriMarket Password Reset",
        )
        return Response(
            {
                "message": "Password reset link generated.",
                "uid": uid if settings.DEBUG else None,
                "token": token if settings.DEBUG else None,
                "reset_url": reset_url if settings.DEBUG else None,
            }
        )


class ResetPasswordView(APIView):
    """Applies new password from reset token (Flowchart 2)."""

    permission_classes = [AllowAny]

    def post(self, request):
        uid = (request.data.get("uid") or "").strip()
        token = (request.data.get("token") or "").strip()
        new_password = request.data.get("new_password") or ""

        if not uid or not token or len(new_password) < 8:
            return Response(
                {"detail": "Valid uid, token, and password (8+ characters) are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = AuthTokenService.resolve_password_reset(uid, token, User)
        if not user:
            return Response({"detail": "Invalid or expired reset link."}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.save(update_fields=["password"])
        return Response({"message": "Password updated successfully. You may now sign in."})


class CategoryViewSet(viewsets.ModelViewSet):
    """Catalog categories: public read, Admin/Super Admin write."""

    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [AllowAny()]
        return [IsAuthenticated(), require_permission("products.create")()]


class ProductViewSet(viewsets.ModelViewSet):
    """
    Product catalog & Admin/Seller/Farmer product management (Flowchart 4 & 6B).
    Enforces server-side RBAC + ownership scoping.
    """

    serializer_class = ProductSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = Product.objects.select_related("category", "seller", "seller__profile", "inventory").prefetch_related("images")
        user = self.request.user
        scope = self.request.query_params.get("scope")

        if self.action in {"list", "retrieve", "availability"} and scope != "mine":
            if not (user.is_authenticated and (user.is_superuser or user.roles.filter(name__in=[Role.SUPER_ADMIN, Role.ADMIN]).exists())):
                if scope == "manage" and user.is_authenticated:
                    qs = qs.filter(seller=user)
                else:
                    qs = qs.filter(is_active=True)
        elif user.is_authenticated and scope == "mine":
            qs = qs.filter(seller=user)

        category_slug = self.request.query_params.get("category")
        if category_slug:
            qs = qs.filter(category__slug=category_slug)

        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))

        in_stock = self.request.query_params.get("in_stock")
        if in_stock == "true":
            qs = qs.filter(inventory__quantity__gt=0)
        return qs

    def get_permissions(self):
        if self.action in {"list", "retrieve", "availability"}:
            return [AllowAny()]
        if self.action == "create":
            return [IsAuthenticated(), require_permission("products.create")()]
        if self.action in {"update", "partial_update", "upload_image", "delete_image"}:
            return [IsAuthenticated(), require_permission("products.edit")()]
        if self.action == "destroy":
            return [IsAuthenticated(), require_permission("products.delete")()]
        return [IsAuthenticated(), HasRBACPermission()]

    def _check_ownership(self, request, product: Product):
        is_admin = request.user.is_superuser or request.user.roles.filter(
            name__in=[Role.SUPER_ADMIN, Role.ADMIN]
        ).exists()
        if not is_admin and product.seller_id != request.user.id:
            return Response(
                {"detail": "Access denied: you can only modify your own products."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return None

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"detail": "Invalid product information. Correct and resubmit.", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )
        stock_qty = serializer.validated_data.pop("stock_quantity", 0)
        image_url = serializer.validated_data.pop("image_url", "").strip()
        product = Product.objects.create(seller=request.user, **serializer.validated_data)
        Inventory.objects.create(product=product, quantity=stock_qty)
        if image_url:
            ProductImage.objects.create(product=product, image_url=image_url, sort_order=0)
        for idx, file_obj in enumerate(request.FILES.getlist("images")):
            try:
                saved_url = FileUploadService.validate_and_save_product_image(file_obj)
            except DjangoValidationError as exc:
                raise
            ProductImage.objects.create(product=product, image_url=saved_url, sort_order=idx + 1)

        out = self.get_serializer(product)
        return Response({"message": "Changes saved", "product": out.data}, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        product = self.get_object()
        denied = self._check_ownership(request, product)
        if denied:
            return denied
        serializer = self.get_serializer(product, data=request.data, partial=partial)
        if not serializer.is_valid():
            return Response(
                {"detail": "Invalid product information. Correct and resubmit.", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )
        stock_qty = serializer.validated_data.pop("stock_quantity", None)
        image_url = serializer.validated_data.pop("image_url", None)
        for attr, val in serializer.validated_data.items():
            setattr(product, attr, val)
        product.save()

        if stock_qty is not None:
            inv, _ = Inventory.objects.get_or_create(product=product)
            inv.quantity = stock_qty
            inv.save(update_fields=["quantity", "updated_at"])

        if image_url:
            ProductImage.objects.create(product=product, image_url=image_url.strip(), sort_order=product.images.count())

        return Response({"message": "Changes saved", "product": self.get_serializer(product).data})

    def destroy(self, request, *args, **kwargs):
        product = self.get_object()
        denied = self._check_ownership(request, product)
        if denied:
            return denied
        if product.order_items.exists():
            product.is_active = False
            product.save(update_fields=["is_active"])
            return Response({"message": "Product archived because it has existing orders."})
        product.delete()
        return Response({"message": "Changes saved"}, status=status.HTTP_200_OK)

    @action(detail=True, methods=["get"], permission_classes=[AllowAny])
    def availability(self, request, pk=None):
        product = self.get_object()
        inv = getattr(product, "inventory", None)
        qty = inv.quantity if inv else 0
        available = product.is_active and qty > 0
        return Response(
            {
                "product_id": product.id,
                "name": product.name,
                "is_active": product.is_active,
                "quantity": qty,
                "in_stock": available,
                "status_label": "In Stock" if available else "Out of Stock",
            }
        )

    @action(detail=True, methods=["post"], url_path="images")
    def upload_image(self, request, pk=None):
        product = self.get_object()
        denied = self._check_ownership(request, product)
        if denied:
            return denied
        file_obj = request.FILES.get("image")
        if not file_obj:
            return Response({"detail": "Image file is required."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            saved_url = FileUploadService.validate_and_save_product_image(file_obj)
        except DjangoValidationError as exc:
            return Response({"detail": exc.message}, status=status.HTTP_400_BAD_REQUEST)

        img = ProductImage.objects.create(
            product=product,
            image_url=saved_url,
            sort_order=product.images.count(),
        )
        return Response({"id": img.id, "image_url": img.image_url, "sort_order": img.sort_order}, status=status.HTTP_201_CREATED)


class InventoryViewSet(viewsets.ModelViewSet):
    """Inventory management scoped to owner for Farmer/Seller, platform-wide for Admin/Super Admin."""

    serializer_class = InventorySerializer
    http_method_names = ["get", "patch", "put"]
    lookup_field = "product_id"

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [IsAuthenticated(), require_permission("inventory.view")()]
        return [IsAuthenticated(), require_permission("inventory.manage")()]

    def get_queryset(self):
        qs = Inventory.objects.select_related("product", "product__category", "product__seller")
        user = self.request.user
        is_admin = user.is_superuser or user.roles.filter(name__in=[Role.SUPER_ADMIN, Role.ADMIN]).exists()
        if not is_admin:
            qs = qs.filter(product__seller=user)
        return qs

    def update(self, request, *args, **kwargs):
        inv = self.get_object()
        is_admin = request.user.is_superuser or request.user.roles.filter(
            name__in=[Role.SUPER_ADMIN, Role.ADMIN]
        ).exists()
        if not is_admin and inv.product.seller_id != request.user.id:
            return Response({"detail": "Access denied."}, status=status.HTTP_403_FORBIDDEN)
        return super().update(request, *args, **kwargs)


class CartView(APIView):
    """Customer shopping cart operations (Flowchart 5)."""

    permission_classes = [IsAuthenticated, require_permission("orders.create")]

    def get(self, request):
        cart = OrderCheckoutService.get_or_create_cart(request.user)
        return Response(CartSerializer(cart).data)


class CartItemAddView(APIView):
    permission_classes = [IsAuthenticated, require_permission("orders.create")]

    def post(self, request):
        product_id = request.data.get("product_id")
        try:
            quantity = int(request.data.get("quantity", 1))
        except (TypeError, ValueError):
            return Response({"code": "invalid_quantity", "detail": "Invalid quantity."}, status=status.HTTP_400_BAD_REQUEST)

        if quantity <= 0:
            return Response({"code": "invalid_quantity", "detail": "Quantity must be at least 1."}, status=status.HTTP_400_BAD_REQUEST)

        product = Product.objects.select_related("inventory").filter(pk=product_id, is_active=True).first()
        if not product:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)

        available = product.inventory.quantity if hasattr(product, "inventory") else 0
        if available <= 0:
            return Response({"code": "out_of_stock", "detail": "Product Out of Stock."}, status=status.HTTP_400_BAD_REQUEST)

        cart = OrderCheckoutService.get_or_create_cart(request.user)
        item, created = CartItem.objects.get_or_create(cart=cart, product=product, defaults={"quantity": 0})
        new_qty = quantity if created else item.quantity + quantity
        if new_qty > available:
            return Response(
                {"code": "invalid_quantity", "detail": f"Only {available} units available in stock."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        item.quantity = new_qty
        item.save()
        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)


class CartItemDetailView(APIView):
    permission_classes = [IsAuthenticated, require_permission("orders.create")]

    def patch(self, request, item_id: int):
        cart = OrderCheckoutService.get_or_create_cart(request.user)
        item = CartItem.objects.select_related("product__inventory").filter(pk=item_id, cart=cart).first()
        if not item:
            return Response({"detail": "Cart item not found."}, status=status.HTTP_404_NOT_FOUND)

        try:
            quantity = int(request.data.get("quantity", 0))
        except (TypeError, ValueError):
            return Response({"code": "invalid_quantity", "detail": "Invalid quantity."}, status=status.HTTP_400_BAD_REQUEST)

        if quantity <= 0:
            return Response({"code": "invalid_quantity", "detail": "Quantity must be at least 1."}, status=status.HTTP_400_BAD_REQUEST)

        available = item.product.inventory.quantity if hasattr(item.product, "inventory") else 0
        if quantity > available:
            return Response(
                {"code": "invalid_quantity", "detail": f"Insufficient stock. Available: {available}."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        item.quantity = quantity
        item.save(update_fields=["quantity"])
        return Response(CartSerializer(cart).data)

    def delete(self, request, item_id: int):
        cart = OrderCheckoutService.get_or_create_cart(request.user)
        CartItem.objects.filter(pk=item_id, cart=cart).delete()
        return Response(CartSerializer(cart).data)


class AddressViewSet(viewsets.ModelViewSet):
    """User delivery addresses (Flowchart 6B: /api/v1/addresses/)."""

    serializer_class = AddressSerializer

    def get_permissions(self):
        return [IsAuthenticated(), require_permission("profile.manage")()]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class BankDetailViewSet(viewsets.ModelViewSet):
    """Farmer/Seller payout bank details (Flowchart 6A: bank_details)."""

    serializer_class = BankDetailSerializer

    def get_permissions(self):
        return [IsAuthenticated(), require_permission("profile.manage")()]

    def get_queryset(self):
        return BankDetail.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class OrderViewSet(viewsets.ModelViewSet):
    """
    Orders, Checkout, Stock Verification, Payment Gateway & Cancel flows (Flowchart 5 & 6B).
    Scoped by role: Customer sees own orders; Farmer/Seller see orders containing their products;
    Admin/Super Admin/Support Staff see platform orders.
    """

    serializer_class = OrderSerializer
    http_method_names = ["get", "post", "patch"]

    def get_permissions(self):
        if self.action in {"create", "pay", "cancel"}:
            return [IsAuthenticated(), require_permission("orders.create")()]
        if self.action in {"partial_update", "update"}:
            return [IsAuthenticated(), require_permission("orders.manage")()]
        return [IsAuthenticated(), require_permission("orders.view")()]

    def get_queryset(self):
        user = self.request.user
        qs = Order.objects.select_related("user", "delivery_address").prefetch_related("items__product", "payments")
        if user.is_superuser or user.roles.filter(
            name__in=[Role.SUPER_ADMIN, Role.ADMIN, Role.SUPPORT_STAFF]
        ).exists():
            return qs
        if user.roles.filter(name__in=[Role.FARMER, Role.SELLER]).exists():
            return qs.filter(Q(user=user) | Q(items__product__seller=user)).distinct()
        return qs.filter(user=user)

    def create(self, request, *args, **kwargs):
        address_id = request.data.get("address_id")
        if not address_id:
            return Response(
                {"code": "invalid_address", "detail": "Please select a delivery address."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order, err = OrderCheckoutService.create_order_from_cart(request.user, int(address_id))
        if err:
            return Response(err, status=status.HTTP_400_BAD_REQUEST)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        order = self.get_object()
        new_status = request.data.get("status")
        valid_statuses = {choice[0] for choice in Order.STATUS_CHOICES}
        if new_status not in valid_statuses:
            return Response({"detail": "Invalid order status."}, status=status.HTTP_400_BAD_REQUEST)
        order.status = new_status
        order.save(update_fields=["status"])
        NotificationService.notify(order.user, f"Order #{order.id} status updated to {new_status}.")
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    def pay(self, request, pk=None):
        order = self.get_object()
        if order.user_id != request.user.id:
            return Response({"detail": "Access denied."}, status=status.HTTP_403_FORBIDDEN)
        outcome = request.data.get("outcome", "success")
        card_last4 = str(request.data.get("card_last4", "4242"))[-4:]
        ok, payment, msg = OrderCheckoutService.process_order_payment(order, outcome=outcome, card_last4=card_last4)
        order.refresh_from_db()
        if not ok:
            return Response(
                {
                    "code": "payment_failed",
                    "detail": msg,
                    "order": OrderSerializer(order).data,
                },
                status=status.HTTP_402_PAYMENT_REQUIRED,
            )
        return Response(
            {
                "message": msg,
                "order": OrderSerializer(order).data,
            }
        )

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        is_admin = request.user.is_superuser or request.user.roles.filter(
            name__in=[Role.SUPER_ADMIN, Role.ADMIN]
        ).exists()
        if order.user_id != request.user.id and not is_admin:
            return Response({"detail": "Access denied."}, status=status.HTTP_403_FORBIDDEN)
        updated = OrderCheckoutService.cancel_order(order)
        return Response({"message": "Order cancelled.", "order": OrderSerializer(updated).data})


class UserManagementViewSet(viewsets.ModelViewSet):
    """
    User management (Flowchart 3 & 6B: /api/v1/users/).
    Admin manages non-super users; Super Admin manages all users.
    """

    serializer_class = UserSummarySerializer
    http_method_names = ["get", "post", "patch", "delete"]

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [IsAuthenticated(), require_permission(("users.view", "customers.view"))()]
        return [IsAuthenticated(), require_permission("users.manage")()]

    def get_queryset(self):
        user = self.request.user
        qs = User.objects.select_related("profile").prefetch_related("roles")
        if user.roles.filter(name=Role.SUPER_ADMIN).exists() or user.is_superuser:
            return qs
        if user.roles.filter(name=Role.ADMIN).exists():
            return qs.exclude(roles__name=Role.SUPER_ADMIN).exclude(is_superuser=True)
        # Support staff & others with customers.view see only customers
        return qs.filter(roles__name=Role.CUSTOMER).distinct()

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        email = (request.data.get("email") or "").strip().lower()
        password = request.data.get("password") or ""
        full_name = (request.data.get("full_name") or "").strip()
        phone = (request.data.get("phone") or "").strip()
        role_name = request.data.get("role", Role.CUSTOMER)

        if not email or len(password) < 8 or not full_name:
            return Response(
                {"detail": "Email, full_name, and password (8+ chars) are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if User.objects.filter(email__iexact=email).exists():
            return Response({"detail": "Email already exists."}, status=status.HTTP_400_BAD_REQUEST)

        is_super = request.user.is_superuser or request.user.roles.filter(name=Role.SUPER_ADMIN).exists()
        if role_name == Role.SUPER_ADMIN and not is_super:
            return Response({"detail": "Only Super Admin can assign Super Admin role."}, status=status.HTTP_403_FORBIDDEN)

        role = Role.objects.filter(name=role_name).first()
        if not role:
            return Response({"detail": "Invalid role."}, status=status.HTTP_400_BAD_REQUEST)

        new_user = User.objects.create_user(
            email=email,
            password=password,
            is_active=True,
            email_verified=True,
            is_staff=role_name in {Role.SUPER_ADMIN, Role.ADMIN},
            is_superuser=role_name == Role.SUPER_ADMIN,
        )
        UserProfile.objects.create(user=new_user, full_name=full_name, phone=phone)
        UserRole.objects.create(user=new_user, role=role)
        return Response(UserSummarySerializer(new_user).data, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def partial_update(self, request, *args, **kwargs):
        target = self.get_object()
        is_super = request.user.is_superuser or request.user.roles.filter(name=Role.SUPER_ADMIN).exists()
        if target.roles.filter(name=Role.SUPER_ADMIN).exists() and not is_super:
            return Response({"detail": "Access denied."}, status=status.HTTP_403_FORBIDDEN)

        if "is_active" in request.data:
            target.is_active = bool(request.data["is_active"])
        if "email_verified" in request.data:
            target.email_verified = bool(request.data["email_verified"])
        target.save()

        profile, _ = UserProfile.objects.get_or_create(user=target, defaults={"full_name": target.email})
        if "full_name" in request.data:
            profile.full_name = str(request.data["full_name"]).strip()
        if "phone" in request.data:
            profile.phone = str(request.data["phone"]).strip()
        profile.save()

        if "role" in request.data:
            role_name = request.data["role"]
            if role_name == Role.SUPER_ADMIN and not is_super:
                return Response({"detail": "Only Super Admin can assign Super Admin role."}, status=status.HTTP_403_FORBIDDEN)
            role = Role.objects.filter(name=role_name).first()
            if role:
                UserRole.objects.filter(user=target).delete()
                UserRole.objects.create(user=target, role=role)

        return Response(UserSummarySerializer(target).data)

    def destroy(self, request, *args, **kwargs):
        target = self.get_object()
        if target.id == request.user.id:
            return Response({"detail": "You cannot deactivate your own account."}, status=status.HTTP_400_BAD_REQUEST)
        target.is_active = False
        target.save(update_fields=["is_active"])
        return Response({"message": "User account deactivated."})


class RoleViewSet(viewsets.ModelViewSet):
    """Super Admin Role & Policy Administration (Flowchart 3)."""

    queryset = Role.objects.prefetch_related("permissions").all()
    serializer_class = RoleSerializer

    def get_permissions(self):
        return [IsAuthenticated(), require_permission("roles.manage")()]

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        role = self.get_object()
        if "description" in request.data:
            role.description = request.data["description"]
            role.save(update_fields=["description"])
        if "permission_ids" in request.data:
            perm_ids = request.data["permission_ids"]
            RolePermission.objects.filter(role=role).delete()
            for pid in perm_ids:
                perm = Permission.objects.filter(pk=pid).first()
                if perm:
                    RolePermission.objects.create(role=role, permission=perm)
        return Response(RoleSerializer(role).data)


class PermissionListView(APIView):
    permission_classes = [IsAuthenticated, require_permission("roles.manage")]

    def get(self, request):
        return Response(PermissionSerializer(Permission.objects.all(), many=True).data)


class ProfileView(APIView):
    """Own profile & settings (Flowchart 3)."""

    permission_classes = [IsAuthenticated, require_permission("profile.manage")]

    def get(self, request):
        return Response(UserSummarySerializer(request.user).data)

    def patch(self, request):
        profile, _ = UserProfile.objects.get_or_create(
            user=request.user, defaults={"full_name": request.user.email}
        )
        serializer = UserProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSummarySerializer(request.user).data)


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer

    def get_permissions(self):
        return [IsAuthenticated()]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

    @action(detail=True, methods=["post"])
    def read(self, request, pk=None):
        notif = self.get_object()
        if not notif.read_at:
            notif.read_at = timezone.now()
            notif.save(update_fields=["read_at"])
        return Response(NotificationSerializer(notif).data)


class FAQViewSet(viewsets.ModelViewSet):
    serializer_class = FAQSerializer

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [AllowAny()]
        return [IsAuthenticated(), require_permission("support.manage")()]

    def get_queryset(self):
        if self.request.user.is_authenticated and self.request.user.has_rbac_permission("support.manage"):
            return FAQ.objects.all()
        return FAQ.objects.filter(is_published=True)


class SupportTicketViewSet(viewsets.ModelViewSet):
    serializer_class = SupportTicketSerializer

    def get_permissions(self):
        if self.action == "create":
            return [IsAuthenticated(), require_permission(("support.create", "support.manage"))()]
        if self.action in {"update", "partial_update"}:
            return [IsAuthenticated(), require_permission("support.manage")()]
        return [IsAuthenticated(), require_permission(("support.view", "support.manage"))()]

    def get_queryset(self):
        user = self.request.user
        qs = SupportTicket.objects.select_related("user", "assigned_to")
        if user.is_superuser or user.roles.filter(name__in=[Role.SUPER_ADMIN, Role.ADMIN]).exists():
            return qs
        if user.roles.filter(name=Role.SUPPORT_STAFF).exists():
            return qs.filter(Q(assigned_to=user) | Q(assigned_to__isnull=True))
        return qs.filter(user=user)

    def perform_create(self, serializer):
        ticket = serializer.save(user=self.request.user, status=SupportTicket.STATUS_OPEN)
        NotificationService.notify(
            self.request.user,
            f"Support ticket #{ticket.id} created: {ticket.subject}",
        )

    def partial_update(self, request, *args, **kwargs):
        ticket = self.get_object()
        if "status" in request.data:
            ticket.status = request.data["status"]
        if "assigned_to" in request.data:
            assignee_id = request.data["assigned_to"]
            ticket.assigned_to = User.objects.filter(pk=assignee_id).first() if assignee_id else None
        ticket.save()
        NotificationService.notify(
            ticket.user,
            f"Support ticket #{ticket.id} status updated to {ticket.status}.",
        )
        return Response(SupportTicketSerializer(ticket).data)


class ContactInquiryView(APIView):
    """Public Contact Us form handler (Flowchart 2)."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        name = (request.data.get("name") or "").strip()
        email = (request.data.get("email") or "").strip()
        subject = (request.data.get("subject") or "").strip()
        message = (request.data.get("message") or "").strip()

        if not name or not email or not subject or len(message) < 5:
            return Response(
                {"detail": "Please provide name, valid email, subject, and message."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        logger.info("Public contact inquiry from %s <%s>: %s", name, email, subject)
        return Response({"message": "Thank you for contacting AgriMarket. Our support team will respond shortly."})


class ReportsAnalyticsView(APIView):
    """Scoped reports & analytics (Flowchart 3: Admin/Super Admin platform-wide, Farmer/Seller own)."""

    permission_classes = [IsAuthenticated, require_permission("reports.view")]

    def get(self, request):
        user = request.user
        is_admin = user.is_superuser or user.roles.filter(
            name__in=[Role.SUPER_ADMIN, Role.ADMIN]
        ).exists()

        if is_admin:
            orders = Order.objects.all()
            products = Product.objects.all()
            low_stock = Inventory.objects.select_related("product").filter(quantity__lte=10)
            total_revenue = (
                orders.exclude(status=Order.STATUS_CANCELLED).aggregate(total=Sum("total"))["total"]
                or Decimal("0.00")
            )
            return Response(
                {
                    "scope": "platform",
                    "total_users": User.objects.count(),
                    "total_products": products.count(),
                    "total_orders": orders.count(),
                    "confirmed_orders": orders.filter(status=Order.STATUS_CONFIRMED).count(),
                    "total_revenue": f"{total_revenue:.2f}",
                    "open_tickets": SupportTicket.objects.filter(status=SupportTicket.STATUS_OPEN).count(),
                    "low_stock_items": [
                        {"product_id": inv.product_id, "name": inv.product.name, "quantity": inv.quantity}
                        for inv in low_stock[:10]
                    ],
                }
            )

        # Farmer / Seller scoped analytics
        own_products = Product.objects.filter(seller=user)
        own_orders = Order.objects.filter(items__product__seller=user).distinct()
        own_revenue = Decimal("0.00")
        for order in own_orders.exclude(status=Order.STATUS_CANCELLED):
            for item in order.items.filter(product__seller=user):
                own_revenue += item.unit_price * item.quantity
        low_stock = Inventory.objects.select_related("product").filter(
            product__seller=user, quantity__lte=10
        )
        return Response(
            {
                "scope": "own",
                "total_products": own_products.count(),
                "total_orders": own_orders.count(),
                "total_revenue": f"{own_revenue:.2f}",
                "low_stock_items": [
                    {"product_id": inv.product_id, "name": inv.product.name, "quantity": inv.quantity}
                    for inv in low_stock[:10]
                ],
            }
        )
