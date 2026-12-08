from decimal import Decimal
from django.contrib.auth.password_validation import validate_password
from django.utils.text import slugify
from rest_framework import serializers

from .models import (
    Address,
    BankDetail,
    Cart,
    CartItem,
    Category,
    FAQ,
    Inventory,
    Notification,
    Order,
    OrderItem,
    Payment,
    Permission,
    Product,
    ProductImage,
    Role,
    SupportTicket,
    User,
    UserProfile,
)
from .rbac import ROLE_MODULES


class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = ["id", "code", "name"]


class RoleSerializer(serializers.ModelSerializer):
    permissions = PermissionSerializer(many=True, read_only=True)
    permission_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False
    )

    class Meta:
        model = Role
        fields = ["id", "name", "description", "permissions", "permission_ids"]


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ["full_name", "phone"]


class UserSummarySerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()
    roles = serializers.SerializerMethodField()
    primary_role = serializers.SerializerMethodField()
    permissions = serializers.SerializerMethodField()
    modules = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "is_active",
            "email_verified",
            "created_at",
            "full_name",
            "phone",
            "roles",
            "primary_role",
            "permissions",
            "modules",
        ]

    def get_full_name(self, obj: User) -> str:
        profile = getattr(obj, "profile", None)
        return profile.full_name if profile else obj.email.split("@")[0]

    def get_phone(self, obj: User) -> str:
        profile = getattr(obj, "profile", None)
        return profile.phone if profile else ""

    def get_roles(self, obj: User) -> list[str]:
        return obj.get_role_names()

    def get_primary_role(self, obj: User) -> str:
        return obj.primary_role()

    def get_permissions(self, obj: User) -> list[str]:
        return sorted(obj.get_permission_codes())

    def get_modules(self, obj: User) -> list[str]:
        modules = set()
        for role_name in obj.get_role_names():
            modules.update(ROLE_MODULES.get(role_name, []))
        return sorted(modules)


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    full_name = serializers.CharField(max_length=255)
    phone = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    role = serializers.ChoiceField(
        choices=[Role.CUSTOMER, Role.FARMER, Role.SELLER],
        default=Role.CUSTOMER,
        required=False,
    )

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class CategorySerializer(serializers.ModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description"]

    def validate(self, attrs):
        if not attrs.get("slug") and attrs.get("name"):
            base_slug = slugify(attrs["name"])
            slug = base_slug
            counter = 1
            qs = Category.objects.all()
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            while qs.filter(slug=slug).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            attrs["slug"] = slug
        return attrs


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image_url", "sort_order"]


class ProductSerializer(serializers.ModelSerializer):
    seller_id = serializers.IntegerField(read_only=True)
    seller_name = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    stock_quantity = serializers.IntegerField(write_only=True, required=False, min_value=0)
    quantity = serializers.SerializerMethodField()
    in_stock = serializers.SerializerMethodField()
    image_url = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "seller_id",
            "seller_name",
            "category",
            "category_name",
            "name",
            "price",
            "description",
            "is_active",
            "created_at",
            "images",
            "quantity",
            "in_stock",
            "stock_quantity",
            "image_url",
        ]

    def get_seller_name(self, obj: Product) -> str:
        profile = getattr(obj.seller, "profile", None)
        return profile.full_name if profile else obj.seller.email

    def get_quantity(self, obj: Product) -> int:
        inv = getattr(obj, "inventory", None)
        return inv.quantity if inv else 0

    def get_in_stock(self, obj: Product) -> bool:
        return obj.is_active and self.get_quantity(obj) > 0

    def validate_price(self, value: Decimal) -> Decimal:
        if value <= 0:
            raise serializers.ValidationError("Price must be greater than zero.")
        return value

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Product name must be at least 2 characters.")
        return cleaned


class InventorySerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    seller_id = serializers.IntegerField(source="product.seller_id", read_only=True)
    category_name = serializers.CharField(source="product.category.name", read_only=True)

    class Meta:
        model = Inventory
        fields = ["id", "product_id", "product_name", "seller_id", "category_name", "quantity", "updated_at"]

    def validate_quantity(self, value: int) -> int:
        if value < 0:
            raise serializers.ValidationError("Stock quantity cannot be negative.")
        return value


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = ["id", "line1", "city", "postal_code", "country"]

    def validate_line1(self, value: str) -> str:
        if len(value.strip()) < 4:
            raise serializers.ValidationError("Street address must be at least 4 characters.")
        return value.strip()


class BankDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = BankDetail
        fields = ["id", "account_holder", "bank_name", "account_reference"]


class CartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    unit_price = serializers.DecimalField(source="product.price", max_digits=12, decimal_places=2, read_only=True)
    available_stock = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    line_total = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            "id",
            "product",
            "product_name",
            "unit_price",
            "quantity",
            "available_stock",
            "image_url",
            "line_total",
        ]

    def get_available_stock(self, obj: CartItem) -> int:
        inv = getattr(obj.product, "inventory", None)
        return inv.quantity if inv else 0

    def get_image_url(self, obj: CartItem) -> str:
        first_img = obj.product.images.first()
        return first_img.image_url if first_img else ""

    def get_line_total(self, obj: CartItem) -> str:
        return f"{obj.product.price * obj.quantity:.2f}"


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ["id", "updated_at", "items", "subtotal"]

    def get_subtotal(self, obj: Cart) -> str:
        total = sum((item.product.price * item.quantity for item in obj.items.select_related("product")), Decimal("0.00"))
        return f"{total:.2f}"


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    seller_id = serializers.IntegerField(source="product.seller_id", read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "product_id", "product_name", "seller_id", "quantity", "unit_price"]


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ["id", "amount", "status", "gateway_reference", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)
    delivery_address = AddressSerializer(read_only=True)
    customer_email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "user_id",
            "customer_email",
            "delivery_address",
            "status",
            "total",
            "created_at",
            "items",
            "payments",
        ]


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "message", "read_at", "created_at"]


class FAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ["id", "question", "answer", "is_published"]


class SupportTicketSerializer(serializers.ModelSerializer):
    customer_email = serializers.CharField(source="user.email", read_only=True)
    assigned_to_email = serializers.SerializerMethodField()

    class Meta:
        model = SupportTicket
        fields = [
            "id",
            "user_id",
            "customer_email",
            "assigned_to",
            "assigned_to_email",
            "subject",
            "description",
            "status",
            "created_at",
        ]
        read_only_fields = ["user_id", "customer_email", "assigned_to_email", "created_at"]

    def get_assigned_to_email(self, obj: SupportTicket) -> str | None:
        return obj.assigned_to.email if obj.assigned_to else None
