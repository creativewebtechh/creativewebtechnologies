# CREATIVEWEB TECHNOLOGIES LIMITED

If You Can Imagine It, We Can Build It.

A premium software engineering website with a real PHP/MySQL backend, Flutterwave payment flow, administration dashboard and academy student portal.

## Stack

- React 18 + TypeScript
- Vite 6
- Tailwind CSS 3
- React Router 7
- PHP 8.2 + MySQL/MariaDB
- Flutterwave
- Lucide React

## Frontend setup

```bash
npm install
npm run dev
```

Useful commands:

```bash
npm run lint
npm run typecheck
npm run build
npm run preview
```

## Backend setup

Copy the example environment file and fill in real values:

```bash
cp backend/.env.example backend/.env
```

Create the database and tables:

```bash
mysql -u root -p < backend/database/schema.sql
```

Install PHP dependencies and seed the administrator:

```bash
cd backend
composer install
composer dump-autoload
php database/seed_admin.php
```

Start the PHP API server from the project root:

```bash
php -S 127.0.0.1:8000 -t backend/public backend/public/router.php
```

The Vite dev server proxies `/api` to `http://127.0.0.1:8000`. For a separate frontend/backend origin, set `VITE_API_BASE_URL` and `FRONTEND_URL` consistently. XAMPP normally uses port `3306`; the separate MySQL 8 service on this machine uses port `3307`, so set `DB_PORT` accordingly.

Local seed scripts create accounts from environment variables. Never reuse local development credentials in a public deployment.

## Railway deployment

This repository is configured as a single Railway service. The Dockerfile builds the Vite frontend, installs PHP dependencies, applies migrations on boot and serves the built site plus `/api` from one PHP server on Railway's injected `PORT`.

Deploy steps:

1. Create a Railway project from this repository. Railway will use `Dockerfile` and `railway.json`.
2. Add a MySQL service and copy its connection values into the app service variables. Either set `DATABASE_URL` from the MySQL service, or set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and `DB_PASS`.
3. Set `APP_ENV=production`, `FRONTEND_URL=https://<your-railway-domain>` and `FLW_REDIRECT_URL=https://<your-railway-domain>/student/enrollments`.
4. Set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` to seed the first administrator. Remove or rotate `ADMIN_PASSWORD` after the account exists if you do not want it stored in Railway variables.
5. Set Flutterwave variables (`FLW_PUBLIC_KEY`, `FLW_SECRET_KEY`, `FLW_SECRET_HASH`, `FLW_CURRENCY`), SMTP variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_ENCRYPTION`, `SMTP_USERNAME`, `SMTP_PASSWORD`) and mail identity variables.
6. Confirm `GET /api/health` returns `database: true` on the deployed domain.

`railway.json` uses `/api/health` as the health check path. Startup runs `php database/migrate.php`; the schema file's `CREATE DATABASE` and `USE` statements are ignored so Railway's provisioned database is used.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `APP_ENV` | `local` or `production` |
| `APP_URL` | Backend origin |
| `FRONTEND_URL` | Allowed browser origin and payment redirect base |
| `DATABASE_URL` | Full Railway MySQL connection string; overrides individual DB variables when set |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` | Manual MySQL connection |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Seeded administrator credentials |
| `FLW_PUBLIC_KEY`, `FLW_SECRET_KEY`, `FLW_SECRET_HASH` | Flutterwave keys and webhook hash |
| `FLW_CURRENCY` | Payment currency, default `NGN` |
| `FLW_REDIRECT_URL` | Flutterwave browser return URL |
| `SMTP_HOST`, `SMTP_PORT` | SMTP server and port; `587` for STARTTLS, `465` for SSL |
| `SMTP_ENCRYPTION` | `tls`, `ssl` or `none` |
| `SMTP_AUTH` | `auto`, `login`, `plain` or `none` |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | SMTP credentials |
| `SMTP_HELO`, `SMTP_TIMEOUT` | EHLO hostname and connection timeout |
| `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME`, `CONTACT_NOTIFICATION_EMAIL` | Notification identity |
| `EMAIL_VERIFICATION_TTL` | Verification link lifetime in seconds, default `86400` |

Do not commit `backend/.env`.

## Email and verification

When `SMTP_HOST` is set, all notification and verification email is delivered directly over SMTP with optional STARTTLS/SSL and authentication. When it is empty, the message is logged in `email_logs` with status `stored_only` and no delivery is attempted.

Student registration creates a verification token, emails a link to `/verify-email?token=...`, and marks the student unverified until the link is opened. Unverified students can browse the dashboard but cannot start a payment. They can request a fresh link from the dashboard.

In local development, the registration and resend API responses include `dev_verification_token` so the flow can be tested without a mail provider. This field is never returned when `APP_ENV=production`.

## Main routes

### Public

- `/` homepage
- `/about`
- `/services`
- `/services/:slug`
- `/technologies`
- `/portfolio`
- `/process`
- `/blog`
- `/contact`
- `/get-a-quote`
- `/academy`
- `/academy/courses/:slug`
- `/login`
- `/register`
- `/verify-email`
- `/privacy`
- `/terms`

### Student

- `/student`
- `/student/enrollments`

### Administration

- `/admin/login`
- `/admin`
- `/admin/requests`
- `/admin/courses`
- `/admin/students`
- `/admin/enrollments`
- `/admin/payments`
- `/admin/admins`

## API overview

The browser first requests `GET /api/session`, then sends the returned `csrf_token` in the `X-CSRF-Token` header on every mutating request.

Public endpoints include contact, quote, course catalogue, academy registration, email verification, login and logout. Student endpoints provide profile and enrolment data, verification resend plus Flutterwave payment initialization and verification. Admin endpoints manage enquiries, courses, students, enrolments, payments and administrators.

`GET /api/health` reports API and database availability.

## Payments

1. A student enrols on a course.
2. The student verifies their email address, then starts payment from the dashboard.
3. The backend creates a Flutterwave checkout session and pending payment record.
4. Flutterwave redirects to the frontend, and the webhook updates the database.
5. The student dashboard shows course duration, skills, payment status and total amount paid.

Course fees are not invented. New courses are seeded with no price; an administrator must configure the fee before online payment is available.

## Images

Current SVG placeholders live in `public/images/`. Replace them with the final supplied images using the same filenames or update `src/data/assets.ts`.

## Validation status

- `npm run lint` passes with warnings.
- `npm run typecheck` passes.
- `npm run build` passes.
- PHP syntax checks pass across `backend/src`, `backend/public`, `backend/database` and `railway-router.php`.
- `php backend/database/migrate.php` applies the schema idempotently.
- Registration, resend, verification, session state and the unverified-payment gate were smoke-tested locally.
- Docker was not available locally, so the Docker image build was not executed locally; `npm ci --dry-run` and `composer validate` pass.
