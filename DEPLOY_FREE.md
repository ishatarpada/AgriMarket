# Free Live Deployment Guide (Option 2: Aiven MySQL + Render + Vercel)

This guide deploys your full-stack **AgriMarket** website 100% free using:
1. **Aiven (Free MySQL)** — Managed MySQL 8 database
2. **Render (Free Web Service)** — Python / Django / Gunicorn REST API
3. **Vercel (Free Hosting)** — React + Vite frontend with same-origin `/api/*` & `/media/*` proxy (so `HttpOnly` session cookies and CSRF tokens work seamlessly)

---

## Step 1: Push Your Code to GitHub
Make sure your `.gitignore` is in place (it excludes `backend/.env`, `.venv/`, `node_modules/`, and `logs/`).
```bash
cd /Users/ishaaa/Developer/Website
git init
git add .
git commit -m "Initial AgriMarket full-stack release"
```
Create a new GitHub repository and push your code (`git remote add origin ... && git push -u origin main`).

---

## Step 2: Create Free MySQL Database on Aiven
1. Sign up free at **https://aiven.io** (no credit card required for the Free plan).
2. Click **Create service** &rarr; select **MySQL** &rarr; choose the **Free** plan &rarr; select a region close to you (e.g., Singapore or Frankfurt) &rarr; click **Create service**.
3. Once running, open the service **Overview** tab and copy:
   - `Host` (e.g. `mysql-xxxx.aivencloud.com`)
   - `Port` (e.g. `12345`)
   - `User` (`avnadmin`)
   - `Password`
   - `Database name` (`defaultdb`)
   - **CA Certificate**: click **Download CA certificate** (or copy its PEM text).

---

## Step 3: Deploy Django Backend on Render (Free)
1. Sign up free at **https://render.com** with your GitHub account.
2. Click **New +** &rarr; **Blueprint** (to use [render.yaml](file:///Users/ishaaa/Developer/Website/render.yaml)), or **New Web Service** with:
   - **Root Directory**: `backend`
   - **Build Command**: `./build.sh`
   - **Start Command**: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 60`
3. Add these **Environment Variables** in Render:
   - `DJANGO_DEBUG` = `False`
   - `DJANGO_SECRET_KEY` = *(any long random string)*
   - `DJANGO_ALLOWED_HOSTS` = `.onrender.com,.vercel.app`
   - `DB_ENGINE` = `django.db.backends.mysql`
   - `DB_HOST` = *(Aiven Host)*
   - `DB_PORT` = *(Aiven Port)*
   - `DB_NAME` = `defaultdb` *(or your Aiven DB name)*
   - `DB_USER` = `avnadmin`
   - `DB_PASSWORD` = *(Aiven Password)*
   - `DB_SSL_CA_CONTENT` = *(paste the full contents of Aiven's `ca.pem`)*
   - `DB_SSL_REQUIRED` = `True`
   - `SESSION_COOKIE_SECURE` = `True`
   - `CSRF_COOKIE_SECURE` = `True`
   - `SEED_ON_BUILD` = `true` *(set back to `false` after first deploy if desired)*
   - `FRONTEND_URL` = `https://YOUR-PROJECT.vercel.app` *(update after Step 4)*
   - `CORS_ALLOWED_ORIGINS` = `https://YOUR-PROJECT.vercel.app`
   - `CSRF_TRUSTED_ORIGINS` = `https://YOUR-PROJECT.vercel.app,https://YOUR-BACKEND.onrender.com`
4. Deploy and verify `https://YOUR-BACKEND.onrender.com/api/v1/health/` returns `{"status": "ok", "database": "connected"}`.

---

## Step 4: Deploy React Frontend on Vercel (Free)
1. Open [frontend/vercel.json](file:///Users/ishaaa/Developer/Website/frontend/vercel.json) and replace `https://agrimarket-backend.onrender.com` with your actual Render backend URL from Step 3 (if different), then commit and push.
2. Sign up free at **https://vercel.com** with GitHub.
3. Click **Add New...** &rarr; **Project** &rarr; import your repo:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Click **Deploy**.
5. Copy your live Vercel URL (`https://your-project.vercel.app`), paste it into Render's `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS`, and save to trigger a quick Render restart.

---

### Free Tier Notes
- **Render Free Sleep:** Free web services spin down after 15 minutes of inactivity and take ~30–50 seconds on the very first wake-up request.
- **Media Uploads:** Render's free disk resets on redeploy; existing external product URLs stay intact, and for permanent user-uploaded photos in production you can later attach S3/Cloudflare R2.
