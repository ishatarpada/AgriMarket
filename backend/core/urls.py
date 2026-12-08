from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AddressViewSet,
    BankDetailViewSet,
    CartItemAddView,
    CartItemDetailView,
    CartView,
    CategoryViewSet,
    ContactInquiryView,
    CsrfInitView,
    FAQViewSet,
    ForgotPasswordView,
    HealthCheckView,
    InventoryViewSet,
    LoginView,
    LogoutView,
    MeView,
    NotificationViewSet,
    OrderViewSet,
    PermissionListView,
    ProductViewSet,
    ProfileView,
    RegisterView,
    ReportsAnalyticsView,
    ResendVerificationView,
    ResetPasswordView,
    RoleViewSet,
    SupportTicketViewSet,
    UserManagementViewSet,
    VerifyEmailView,
)

router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")
router.register("products", ProductViewSet, basename="product")
router.register("inventory", InventoryViewSet, basename="inventory")
router.register("orders", OrderViewSet, basename="order")
router.register("users", UserManagementViewSet, basename="user")
router.register("roles", RoleViewSet, basename="role")
router.register("addresses", AddressViewSet, basename="address")
router.register("bank-details", BankDetailViewSet, basename="bank-detail")
router.register("notifications", NotificationViewSet, basename="notification")
router.register("faqs", FAQViewSet, basename="faq")
router.register("support-tickets", SupportTicketViewSet, basename="support-ticket")

urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="health"),
    path("auth/csrf/", CsrfInitView.as_view(), name="auth-csrf"),
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/verify-email/", VerifyEmailView.as_view(), name="auth-verify-email"),
    path("auth/resend-verification/", ResendVerificationView.as_view(), name="auth-resend-verification"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("auth/forgot-password/", ForgotPasswordView.as_view(), name="auth-forgot-password"),
    path("auth/reset-password/", ResetPasswordView.as_view(), name="auth-reset-password"),
    path("cart/", CartView.as_view(), name="cart"),
    path("cart/items/", CartItemAddView.as_view(), name="cart-item-add"),
    path("cart/items/<int:item_id>/", CartItemDetailView.as_view(), name="cart-item-detail"),
    path("profile/", ProfileView.as_view(), name="profile"),
    path("permissions/", PermissionListView.as_view(), name="permissions"),
    path("reports/", ReportsAnalyticsView.as_view(), name="reports"),
    path("contact/", ContactInquiryView.as_view(), name="contact"),
    path("", include(router.urls)),
]
