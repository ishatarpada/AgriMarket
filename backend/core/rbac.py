from rest_framework.permissions import BasePermission

from .models import Role

# All 8 dashboard modules mapped to permission codes (Flowchart 3)
PERMISSION_DEFINITIONS = [
    ("dashboard.view", "View authorized dashboard"),
    ("users.view", "View users"),
    ("users.manage", "Create, edit, activate/deactivate users"),
    ("roles.manage", "Manage roles and permission policies"),
    ("products.view", "View products"),
    ("products.create", "Add products"),
    ("products.edit", "Edit products"),
    ("products.delete", "Delete products"),
    ("inventory.view", "View inventory"),
    ("inventory.manage", "Manage stock quantities"),
    ("orders.view", "View orders"),
    ("orders.create", "Place orders and checkout"),
    ("orders.manage", "Update order statuses"),
    ("customers.view", "View customer directory"),
    ("support.view", "View support tickets"),
    ("support.create", "Create support tickets"),
    ("support.manage", "Respond to and manage support tickets"),
    ("reports.view", "View reports and analytics"),
    ("profile.manage", "Manage own profile, addresses, bank details"),
]

ROLE_DESCRIPTIONS = {
    Role.SUPER_ADMIN: "Platform-wide administrator with all modules and role/policy management.",
    Role.ADMIN: "Operations administrator managing non-super users, catalog, inventory, orders, and support.",
    Role.FARMER: "Producer managing own farm products, stock inventory, incoming orders, and analytics.",
    Role.SELLER: "Merchant managing own product listings, inventory, orders, and sales reports.",
    Role.CUSTOMER: "Shopper browsing products, managing cart/checkout, viewing own orders, and support requests.",
    Role.SUPPORT_STAFF: "Support agent handling assigned support tickets and scoped customer/order views.",
}

ROLE_DEFAULT_PERMISSIONS = {
    Role.SUPER_ADMIN: [code for code, _ in PERMISSION_DEFINITIONS],
    Role.ADMIN: [
        "dashboard.view",
        "users.view",
        "users.manage",
        "products.view",
        "products.create",
        "products.edit",
        "products.delete",
        "inventory.view",
        "inventory.manage",
        "orders.view",
        "orders.manage",
        "customers.view",
        "support.view",
        "support.manage",
        "reports.view",
        "profile.manage",
    ],
    Role.FARMER: [
        "dashboard.view",
        "products.view",
        "products.create",
        "products.edit",
        "products.delete",
        "inventory.view",
        "inventory.manage",
        "orders.view",
        "orders.manage",
        "reports.view",
        "profile.manage",
    ],
    Role.SELLER: [
        "dashboard.view",
        "products.view",
        "products.create",
        "products.edit",
        "products.delete",
        "inventory.view",
        "inventory.manage",
        "orders.view",
        "orders.manage",
        "reports.view",
        "profile.manage",
    ],
    Role.CUSTOMER: [
        "dashboard.view",
        "products.view",
        "orders.view",
        "orders.create",
        "support.view",
        "support.create",
        "profile.manage",
    ],
    Role.SUPPORT_STAFF: [
        "dashboard.view",
        "customers.view",
        "orders.view",
        "support.view",
        "support.manage",
        "profile.manage",
    ],
}

ROLE_MODULES = {
    Role.SUPER_ADMIN: [
        "users",
        "roles",
        "products",
        "inventory",
        "orders",
        "customers",
        "support",
        "reports",
        "profile",
    ],
    Role.ADMIN: [
        "users",
        "products",
        "inventory",
        "orders",
        "customers",
        "support",
        "reports",
        "profile",
    ],
    Role.FARMER: ["products", "inventory", "orders", "reports", "profile"],
    Role.SELLER: ["products", "inventory", "orders", "reports", "profile"],
    Role.CUSTOMER: ["orders", "support", "profile"],
    Role.SUPPORT_STAFF: ["customers", "orders", "support", "profile"],
}


class HasRBACPermission(BasePermission):
    """Server-side RBAC check enforced on every protected DRF view (Flowchart 3 Step 03)."""

    required_permission: str | None = None
    message = "Access denied: you do not have permission to perform this action."

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False

        perm = getattr(view, "required_permission", self.required_permission)
        if callable(perm):
            perm = perm(request, view)
        if not perm:
            return user.has_rbac_permission("dashboard.view")
        if isinstance(perm, (list, tuple, set)):
            return any(user.has_rbac_permission(p) for p in perm)
        return user.has_rbac_permission(perm)


def require_permission(code: str | tuple[str, ...]):
    """Factory returning a DRF permission class bound to a specific RBAC permission code."""

    class _BoundRBACPermission(HasRBACPermission):
        required_permission = code

    _BoundRBACPermission.__name__ = f"RBAC_{str(code).replace('.', '_')}"
    return _BoundRBACPermission
