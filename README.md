# DRIFT Fullstack Storefront

DRIFT is a React/Vite storefront backed by Django. Django serves the production React build, exposes the commerce API, and defaults to `DEBUG=False`.

## Local Setup

```bash
npm install
npm run backend:install
npm run backend:migrate
npm run backend:seed
npm run fullstack:build
npm run backend:dev
```

Open `http://127.0.0.1:8000`.

## Store Owner

Customer accounts are created from the storefront. To create the store owner account for frontend order management and `/admin/`, set these variables and run:

```bash
$env:DRIFT_OWNER_EMAIL="owner@example.com"
$env:DRIFT_OWNER_PASSWORD="use-a-strong-password"
$env:DRIFT_OWNER_NAME="Store Owner"
npm run backend:create-owner
```

## Order Flow

- Customers register or sign in.
- Checkout sends shipping, contact, cart, coupon, and payment method data to Django.
- Django creates the order, reduces stock, and stores buyer details.
- Django sends an order confirmation email with item, total, payment, and shipping details.
- Customers see their own order history and tracking.
- Store owners see received orders in the admin dashboard and Django admin.

## Django Environment

Copy `backend/.env.example` to `backend/.env` when you want local overrides.

```env
DJANGO_DEBUG=False
DJANGO_SECRET_KEY=replace-this-with-a-long-random-secret
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,[::1],your-domain.com
DJANGO_CSRF_TRUSTED_ORIGINS=https://your-domain.com
DATABASE_URL=
```

For HTTPS production deploys, set the secure cookie, SSL redirect, and HSTS variables shown in `backend/.env.example`.

## Hosting

This project is ready for Render hosting with PostgreSQL. The `render.yaml` blueprint creates the Django web service and a managed PostgreSQL database, then passes the database connection to Django as `DATABASE_URL`.

For a custom domain, set these Render environment variables:

```env
DJANGO_ALLOWED_HOSTS=trydrift.online,www.trydrift.online
DJANGO_CSRF_TRUSTED_ORIGINS=https://trydrift.online,https://www.trydrift.online
```

Keep these values private in the Render dashboard:

```env
DRIFT_OWNER_EMAIL=owner@your-domain.com
DRIFT_OWNER_PASSWORD=use-a-strong-password
DRIFT_OWNER_NAME=Store Owner
DJANGO_EMAIL_HOST=smtp.gmail.com
DJANGO_EMAIL_HOST_USER=driftstore21@gmail.com
DJANGO_EMAIL_HOST_PASSWORD=your-google-app-password
DJANGO_DEFAULT_FROM_EMAIL=DRIFT <driftstore21@gmail.com>
DRIFT_SUPPORT_EMAIL=driftstore21@gmail.com
```

## Railway Hosting

Railway deployment is configured with `railway.json`. Railway uses the committed React `dist/` build, collects Django static files, then starts Django with Gunicorn on Railway's `$PORT`.

Create a Railway project from GitHub repo `Rifat21c/drift`, add a PostgreSQL service, then set these variables on the Django service:

```env
DJANGO_DEBUG=False
DJANGO_SECRET_KEY=generate-a-long-random-secret
DJANGO_ALLOWED_HOSTS=*
DJANGO_CSRF_TRUSTED_ORIGINS=https://trydrift.online,https://www.trydrift.online
DATABASE_URL=${{Postgres.DATABASE_URL}}
PGDATABASE=${{Postgres.PGDATABASE}}
PGUSER=${{Postgres.PGUSER}}
PGPASSWORD=${{Postgres.PGPASSWORD}}
PGHOST=${{Postgres.PGHOST}}
PGPORT=${{Postgres.PGPORT}}
DRIFT_OWNER_EMAIL=owner@trydrift.online
DRIFT_OWNER_PASSWORD=use-a-strong-password
DRIFT_OWNER_NAME=Store Owner
DJANGO_EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
DJANGO_EMAIL_HOST=smtp.gmail.com
DJANGO_EMAIL_PORT=587
DJANGO_EMAIL_HOST_USER=driftstore21@gmail.com
DJANGO_EMAIL_HOST_PASSWORD=your-google-app-password
DJANGO_EMAIL_USE_TLS=True
DJANGO_EMAIL_USE_SSL=False
DJANGO_DEFAULT_FROM_EMAIL=DRIFT <driftstore21@gmail.com>
DRIFT_SUPPORT_EMAIL=driftstore21@gmail.com
```

In Railway, generate a public domain first to test the app. For the Namecheap custom domain, Railway will show the required DNS records in the service's Networking tab.

After the Railway-generated domain is known, you can tighten `DJANGO_ALLOWED_HOSTS` to:

```env
DJANGO_ALLOWED_HOSTS=trydrift.online,www.trydrift.online,your-app.up.railway.app
```

## Namecheap cPanel Hosting

Namecheap shared hosting can run Django through cPanel's **Setup Python App** feature. Use `trydrift.online` as the application URL and set the application root to the uploaded project folder.

Recommended cPanel setup:

```text
Python version: 3.12 or 3.13
Application root: drift
Application URL: trydrift.online
Application startup file: passenger_wsgi.py
Application Entry point: application
```

After uploading the project files, open cPanel Terminal, activate the virtual environment command shown by Setup Python App, then run:

```bash
pip install -r requirements.txt
npm ci
npm run build
python backend/manage.py migrate
python backend/manage.py collectstatic --noinput
python backend/manage.py seed_catalog
python backend/manage.py create_owner
```

Add these environment variables in Setup Python App:

```env
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=trydrift.online,www.trydrift.online
DJANGO_CSRF_TRUSTED_ORIGINS=https://trydrift.online,https://www.trydrift.online
DRIFT_OWNER_EMAIL=owner@trydrift.online
DRIFT_OWNER_PASSWORD=use-a-strong-password
DRIFT_OWNER_NAME=Store Owner
DJANGO_EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
DJANGO_EMAIL_HOST=smtp.gmail.com
DJANGO_EMAIL_PORT=587
DJANGO_EMAIL_HOST_USER=driftstore21@gmail.com
DJANGO_EMAIL_HOST_PASSWORD=your-google-app-password
DJANGO_EMAIL_USE_TLS=True
DJANGO_EMAIL_USE_SSL=False
DJANGO_DEFAULT_FROM_EMAIL=DRIFT <driftstore21@gmail.com>
DRIFT_SUPPORT_EMAIL=driftstore21@gmail.com
```

Restart the Python app from cPanel after changing files or environment variables.

## Email Sending

Django refuses to mark order email as sent unless a real SMTP sender is configured. For Gmail, use the Gmail address that will send store email and a Google App Password. Do not use the customer's Gmail password.

```env
DJANGO_EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
DJANGO_EMAIL_HOST=smtp.gmail.com
DJANGO_EMAIL_PORT=587
DJANGO_EMAIL_HOST_USER=your-sender-gmail@gmail.com
DJANGO_EMAIL_HOST_PASSWORD=your-16-character-google-app-password
DJANGO_EMAIL_USE_TLS=True
DJANGO_EMAIL_USE_SSL=False
DJANGO_DEFAULT_FROM_EMAIL=DRIFT <your-sender-gmail@gmail.com>
DRIFT_SUPPORT_EMAIL=your-sender-gmail@gmail.com
```

Test real inbox delivery after setting SMTP:

```bash
npm run backend:test-email -- ra269432@gmail.com
```

After SMTP is working, resend confirmations for older orders that were created before email was configured:

```bash
npm run backend:resend-emails -- DM-24004
# or
npm run backend:resend-emails -- --all-unsent
```

## Verification

```bash
npm run fullstack:build
.venv\Scripts\python backend\manage.py test shop
```
