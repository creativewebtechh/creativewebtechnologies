# Implementation plan

## Phase 1 - Audit and lock requirements

1. Inspect stack, scripts, routes, forms and styling.
2. Confirm exact brand name, colours and homepage section order.
3. Choose PHP/MySQL, Flutterwave, admin dashboard and student academy portal.
4. Decide that images will be supplied later and use branded SVG placeholders.

Status: complete.

## Phase 2 - Design system and homepage

1. Rewrite Tailwind tokens and global CSS utilities.
2. Add centralised content and asset data.
3. Rebuild header, search, hero, About, What We Do, service showcase, detailed services, CTA, training, founder and footer.
4. Preserve exact section order and responsive behaviour.

Status: complete.

## Phase 3 - Backend foundation

1. Add Composer configuration and environment loader.
2. Add PDO database, HTTP, authentication, mailer and Flutterwave services.
3. Add API router covering public, student and admin endpoints.
4. Add schema, admin seeder and PHP front controller/router.

Status: complete.

## Phase 4 - Frontend integration

1. Add API client with CSRF/session handling.
2. Add validation helpers and document metadata hook.
3. Connect contact and quote forms.
4. Add academy catalogue, course detail, registration and login.
5. Add protected student and admin routes.

Status: complete.

## Phase 5 - Dashboards and payments

1. Build student overview with course duration, skills, amount paid and payment status.
2. Add Flutterwave pay-now and manual verification actions.
3. Build admin overview, request management, course management, student list, enrolment management, payment management and administrator management.
4. Keep course fees unset until configured by an administrator.

Status: complete.

## Phase 6 - Verification and documentation

1. Run PHP syntax checks.
2. Run `npm run lint`, `npm run typecheck` and `npm run build`.
3. Create README, audit, implementation plan and remaining-task documents.
4. Smoke-test API and routes where local credentials allow.

Status: complete.

## Phase 7 - Railway deployment preparation

1. Add a multi-stage Dockerfile that builds the Vite frontend and installs PHP dependencies.
2. Serve frontend routes and `/api` from one PHP server on Railway's injected `PORT`.
3. Add `railway.json` with the `/api/health` health check.
4. Add `DATABASE_URL` support and an idempotent startup migration.
5. Seed the administrator from Railway variables when `ADMIN_PASSWORD` is present.

Status: complete.

## Phase 8 - SMTP and email verification

1. Replace log-only mail handling with SMTP delivery supporting STARTTLS, SSL and authentication.
2. Add student verification tokens, expiry handling and verification status to the schema and API.
3. Send verification links on registration and resend, then gate payments until verification succeeds.
4. Add the verification page, dashboard banner and auth-state flags.

Status: complete.
