from decimal import Decimal
from django.core.management import call_command
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Address, Category, Inventory, Order, Product, Role, User


class FlowchartIntegrationTests(APITestCase):
    """End-to-end verification of Flowcharts 2, 3, 4, 5, 6, and 7."""

    @classmethod
    def setUpTestData(cls):
        call_command("seed_data")

    def _login(self, email: str, password: str):
        return self.client.post(
            "/api/v1/auth/login/",
            {"email": email, "password": password},
            format="json",
        )

    @override_settings(DEBUG=True)
    def test_auth_workflow_and_gates(self):
        # Register new customer
        reg = self.client.post(
            "/api/v1/auth/register/",
            {
                "email": "newbuyer@agrimarket.local",
                "password": "StrongPassword#2026",
                "full_name": "New Buyer",
                "role": Role.CUSTOMER,
            },
            format="json",
        )
        self.assertEqual(reg.status_code, status.HTTP_201_CREATED)
        token = reg.data["verification_token"]

        # Unverified email cannot login
        res = self._login("newbuyer@agrimarket.local", "StrongPassword#2026")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(res.data["code"], "unverified_email")

        # Verify email
        verify = self.client.post("/api/v1/auth/verify-email/", {"token": token}, format="json")
        self.assertEqual(verify.status_code, status.HTTP_200_OK)

        # Wrong password -> invalid_credentials
        bad = self._login("newbuyer@agrimarket.local", "WrongPass#123")
        self.assertEqual(bad.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(bad.data["code"], "invalid_credentials")

        # Valid login -> session cookie + user modules
        ok = self._login("newbuyer@agrimarket.local", "StrongPassword#2026")
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.assertEqual(ok.data["user"]["primary_role"], Role.CUSTOMER)

        # Inactive account blocked
        user = User.objects.get(email="newbuyer@agrimarket.local")
        user.is_active = False
        user.save()
        self.client.post("/api/v1/auth/logout/")
        inactive = self._login("newbuyer@agrimarket.local", "StrongPassword#2026")
        self.assertEqual(inactive.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(inactive.data["code"], "inactive_account")

    def test_rbac_enforcement_and_ownership_scoping(self):
        # Customer cannot access roles management or product creation -> 403
        self._login("customer@agrimarket.local", "CustomerPass#2026")
        self.assertEqual(self.client.get("/api/v1/roles/").status_code, status.HTTP_403_FORBIDDEN)
        cat = Category.objects.first()
        self.assertEqual(
            self.client.post(
                "/api/v1/products/",
                {"category": cat.id, "name": "Unauthorized Crop", "price": "10.00", "stock_quantity": 5},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Farmer creates own product, Seller cannot edit Farmer's product
        self._login("farmer@agrimarket.local", "FarmerPass#2026")
        created = self.client.post(
            "/api/v1/products/",
            {"category": cat.id, "name": "Farm Fresh Spinach", "price": "6.50", "stock_quantity": 20},
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        pid = created.data["product"]["id"]

        self._login("seller@agrimarket.local", "SellerPass#2026")
        denied = self.client.patch(
            f"/api/v1/products/{pid}/",
            {"price": "99.00"},
            format="json",
        )
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

    def test_customer_shopping_checkout_payment_retry_and_stock_deduction(self):
        self._login("customer@agrimarket.local", "CustomerPass#2026")
        product = Product.objects.filter(inventory__quantity__gt=5).first()
        initial_stock = product.inventory.quantity

        # Invalid quantity rejected
        bad_qty = self.client.post(
            "/api/v1/cart/items/",
            {"product_id": product.id, "quantity": 0},
            format="json",
        )
        self.assertEqual(bad_qty.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(bad_qty.data["code"], "invalid_quantity")

        # Add valid quantity
        add_ok = self.client.post(
            "/api/v1/cart/items/",
            {"product_id": product.id, "quantity": 2},
            format="json",
        )
        self.assertEqual(add_ok.status_code, status.HTTP_200_OK)

        # Insufficient stock on update rejected
        item_id = add_ok.data["items"][0]["id"]
        too_many = self.client.patch(
            f"/api/v1/cart/items/{item_id}/",
            {"quantity": initial_stock + 50},
            format="json",
        )
        self.assertEqual(too_many.status_code, status.HTTP_400_BAD_REQUEST)

        # Checkout with valid address
        address = Address.objects.filter(user__email="customer@agrimarket.local").first()
        order_res = self.client.post(
            "/api/v1/orders/",
            {"address_id": address.id},
            format="json",
        )
        self.assertEqual(order_res.status_code, status.HTTP_201_CREATED)
        order_id = order_res.data["id"]

        # Simulate payment failed -> retry -> succeeded
        failed = self.client.post(
            f"/api/v1/orders/{order_id}/pay/",
            {"outcome": "fail"},
            format="json",
        )
        self.assertEqual(failed.status_code, status.HTTP_402_PAYMENT_REQUIRED)
        self.assertEqual(failed.data["code"], "payment_failed")

        paid = self.client.post(
            f"/api/v1/orders/{order_id}/pay/",
            {"outcome": "success"},
            format="json",
        )
        self.assertEqual(paid.status_code, status.HTTP_200_OK)
        self.assertEqual(paid.data["order"]["status"], Order.STATUS_CONFIRMED)

        product.inventory.refresh_from_db()
        self.assertEqual(product.inventory.quantity, initial_stock - 2)
