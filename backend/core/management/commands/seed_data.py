from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import (
    Address,
    BankDetail,
    Category,
    FAQ,
    Inventory,
    Notification,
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
from core.rbac import PERMISSION_DEFINITIONS, ROLE_DEFAULT_PERMISSIONS, ROLE_DESCRIPTIONS


class Command(BaseCommand):
    help = "Seeds initial RBAC roles, permissions, sample users, categories, products, FAQs, and tickets."

    @transaction.atomic
    def handle(self, *args, **options):
        perm_map = {}
        for code, name in PERMISSION_DEFINITIONS:
            perm, _ = Permission.objects.get_or_create(code=code, defaults={"name": name})
            if perm.name != name:
                perm.name = name
                perm.save(update_fields=["name"])
            perm_map[code] = perm

        role_map = {}
        for role_name, description in ROLE_DESCRIPTIONS.items():
            role, _ = Role.objects.get_or_create(name=role_name, defaults={"description": description})
            role_map[role_name] = role
            for code in ROLE_DEFAULT_PERMISSIONS[role_name]:
                RolePermission.objects.get_or_create(role=role, permission=perm_map[code])

        demo_users = [
            ("superadmin@agrimarket.local", "SuperAdmin#2026", "Aarav Patel", "+91-9876500001", Role.SUPER_ADMIN, True),
            ("admin@agrimarket.local", "AdminPass#2026", "Meera Shah", "+91-9876500002", Role.ADMIN, True),
            ("farmer@agrimarket.local", "FarmerPass#2026", "Ramesh Desai", "+91-9876500003", Role.FARMER, False),
            ("seller@agrimarket.local", "SellerPass#2026", "Priya Nair", "+91-9876500004", Role.SELLER, False),
            ("customer@agrimarket.local", "CustomerPass#2026", "Kiran Joshi", "+91-9876500005", Role.CUSTOMER, False),
            ("support@agrimarket.local", "SupportPass#2026", "Devika Rao", "+91-9876500006", Role.SUPPORT_STAFF, False),
        ]

        created_users = {}
        for email, password, full_name, phone, role_name, is_staff in demo_users:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "is_active": True,
                    "email_verified": True,
                    "is_staff": is_staff,
                    "is_superuser": role_name == Role.SUPER_ADMIN,
                },
            )
            if created:
                user.set_password(password)
                user.save()
            UserProfile.objects.get_or_create(
                user=user,
                defaults={"full_name": full_name, "phone": phone},
            )
            UserRole.objects.get_or_create(user=user, role=role_map[role_name])
            created_users[role_name] = user

        categories_data = [
            ("Fresh Produce", "fresh-produce", "Farm-harvested organic vegetables, fruits, and greens."),
            ("Grains & Pulses", "grains-pulses", "Whole grains, millets, lentils, and heritage rice."),
            ("Dairy & Honey", "dairy-honey", "Raw forest honey, A2 ghee, and farm-fresh dairy."),
            ("Seeds & Farm Inputs", "seeds-inputs", "Heirloom seeds, bio-fertilizers, and agri tools."),
        ]
        categories = {}
        for name, slug, desc in categories_data:
            cat, _ = Category.objects.get_or_create(
                slug=slug,
                defaults={"name": name, "description": desc},
            )
            categories[slug] = cat

        farmer = created_users[Role.FARMER]
        seller = created_users[Role.SELLER]
        customer = created_users[Role.CUSTOMER]
        support = created_users[Role.SUPPORT_STAFF]

        products_data = [
            (
                farmer,
                "fresh-produce",
                "Organic Heirloom Tomatoes (5 kg)",
                "18.50",
                "Sun-ripened chemical-free heirloom tomatoes harvested daily from Gujarat farms.",
                45,
                "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80",
            ),
            (
                farmer,
                "grains-pulses",
                "Kala Namak Heritage Rice (10 kg)",
                "32.00",
                "Aromatic organic heritage rice cultivated with traditional rainwater methods.",
                28,
                "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",
            ),
            (
                seller,
                "dairy-honey",
                "Wildflower Raw Forest Honey (1 kg)",
                "24.00",
                "Unfiltered, cold-extracted raw honey sourced directly from tribal apiaries.",
                30,
                "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80",
            ),
            (
                seller,
                "seeds-inputs",
                "Organic Neem Cake Bio-Fertilizer (25 kg)",
                "29.99",
                "Cold-pressed neem cake soil enricher and natural pest deterrent.",
                16,
                "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80",
            ),
            (
                farmer,
                "fresh-produce",
                "Farm-Fresh Alphonso Mangoes (Dozen)",
                "42.00",
                "Naturally ripened carbide-free Ratnagiri Alphonso mangoes.",
                0,
                "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=80",
            ),
            (
                seller,
                "grains-pulses",
                "Stone-Ground Pearl Millet Flour (5 kg)",
                "14.75",
                "Freshly milled bajra flour packed for maximum nutrition.",
                60,
                "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80",
            ),
        ]

        for owner, slug, name, price, desc, qty, img_url in products_data:
            product, created = Product.objects.get_or_create(
                name=name,
                seller=owner,
                defaults={
                    "category": categories[slug],
                    "price": price,
                    "description": desc,
                    "is_active": True,
                },
            )
            if created:
                Inventory.objects.create(product=product, quantity=qty)
                ProductImage.objects.create(product=product, image_url=img_url, sort_order=0)

        Address.objects.get_or_create(
            user=customer,
            line1="42 Green Valley Road, Satellite",
            defaults={"city": "Ahmedabad", "postal_code": "380015", "country": "India"},
        )

        BankDetail.objects.get_or_create(
            user=farmer,
            account_reference="ACCT-FARM-9012",
            defaults={"account_holder": "Ramesh Desai", "bank_name": "State Agri Cooperative Bank"},
        )
        BankDetail.objects.get_or_create(
            user=seller,
            account_reference="ACCT-SELL-4418",
            defaults={"account_holder": "Priya Nair", "bank_name": "National Rural Bank"},
        )

        faqs_data = [
            (
                "How do Farmers and Sellers list products?",
                "Register or sign in with a Farmer or Seller account, open your Dashboard, and use Product Management to assign categories, upload images, set pricing, and update inventory.",
            ),
            (
                "How is stock verified during checkout?",
                "Before payment is processed, the Django backend verifies real-time MySQL inventory rows atomically. If stock is insufficient, you can adjust your cart or cancel checkout.",
            ),
            (
                "How are roles and permissions enforced?",
                "Every protected API request verifies your HttpOnly session cookie, CSRF token, assigned roles, and RBAC permission codes on the Django server.",
            ),
        ]
        for q, a in faqs_data:
            FAQ.objects.get_or_create(question=q, defaults={"answer": a, "is_published": True})

        SupportTicket.objects.get_or_create(
            user=customer,
            subject="Delivery slot inquiry for bulk produce",
            defaults={
                "assigned_to": support,
                "description": "Can I schedule morning delivery for my weekly organic tomato order?",
                "status": SupportTicket.STATUS_OPEN,
            },
        )

        Notification.objects.get_or_create(
            user=customer,
            message="Welcome to AgriMarket! Your account is verified and ready for shopping.",
        )

        self.stdout.write(self.style.SUCCESS("Seeded roles, permissions, users, catalog, FAQs, and support data."))
