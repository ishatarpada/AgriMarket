# AgriMarket — Full-Stack Web Application

Implemented directly from the 8 architectural and workflow diagrams using **React.js (Vite + Tailwind CSS)**, **Python (Django + Django REST Framework + Gunicorn)**, **MySQL**, and **Nginx**.

## Architecture Highlights

- **Frontend (`frontend/`)**: React.js, Vite, Tailwind CSS, React Router, Axios (with `withCredentials: true` and `X-CSRFToken` protection).
  - Public pages: Home, Shop & Product Details, About Us, Services, Contact Us & FAQs.
  - Auth pages: Login, Register, Email Verification, Forgot Password, Reset Password.
  - Customer Checkout: Cart management, Delivery Address validation, Atomic Stock Verification, Payment Gateway (with retry/cancel flows), Order History.
  - Role-Aware Dashboard: Super Admin, Admin, Farmer, Seller, Customer, Support Staff across 8 modules + Super Admin Role & Policy Administration.
- **Backend (`backend/`)**: Django 6 + DRF + PyMySQL.
  - All 20 MySQL tables from Flowchart 6A (`users`, `user_profiles`, `roles`, `user_roles`, `permissions`, `role_permissions`, `categories`, `products`, `product_images`, `inventory`, `bank_details`, `addresses`, `carts`, `cart_items`, `orders`, `order_items`, `payments`, `notifications`, `faqs`, `support_tickets`).
  - Server-side RBAC enforcement, HttpOnly session cookies, CSRF validation, rate throttling, Pillow image upload validation, and rotating application logs (`backend/logs/app.log`).
- **Deployment (`deploy/`)**: Nginx HTTPS reverse proxy (`deploy/nginx.conf`), Gunicorn WSGI config (`backend/gunicorn.conf.py`), and MySQL backup/restore scripts (`deploy/backup_db.sh`, `deploy/restore_db.sh`).

## Setup & Running Locally

### 1. Provision MySQL Database
Run as MySQL root (or update credentials in `backend/.env`):
```bash
mysql -u root -p < backend/scripts/init_mysql.sql
```

### 2. Run Backend Migrations, Seed Data & Server
```bash
cd backend
./.venv/bin/python manage.py migrate
./.venv/bin/python manage.py seed_data
./.venv/bin/python manage.py runserver 127.0.0.1:8000
```

### 3. Run Frontend Dev Server
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173`.

## Seeded Demo Accounts (All 6 Roles)

| Role | Email | Password |
| :--- | :--- | :--- |
| Super Admin | `superadmin@agrimarket.local` | `SuperAdmin#2026` |
| Admin | `admin@agrimarket.local` | `AdminPass#2026` |
| Farmer | `farmer@agrimarket.local` | `FarmerPass#2026` |
| Seller | `seller@agrimarket.local` | `SellerPass#2026` |
| Customer | `customer@agrimarket.local` | `CustomerPass#2026` |
| Support Staff | `support@agrimarket.local` | `SupportPass#2026` |
