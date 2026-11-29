# Remaining tasks

## Required before deployment

1. Replace placeholder SVGs in `public/images/` with the final supplied images, or update `src/data/assets.ts` to the final filenames.
2. Create a Railway MySQL service and set either `DATABASE_URL` or the individual `DB_*` variables on the app service.
3. Set `APP_ENV=production`, `FRONTEND_URL` and `FLW_REDIRECT_URL` to the deployed Railway domain.
4. Set `ADMIN_NAME`, `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD`; startup seeds the first administrator.
5. Add real Flutterwave keys and webhook hash to Railway variables.
6. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_ENCRYPTION`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `MAIL_FROM_EMAIL` and `MAIL_FROM_NAME` to real values; verify that verification and notification emails arrive.
7. Configure course fees in the admin dashboard before enabling online payments.
8. Register the Flutterwave webhook URL as `POST /api/payments/webhook`.
9. Remove or rotate the local test credentials before exposing the app publicly.

## Verification still recommended

- Confirm `GET /api/health` returns `database: true` on the deployed Railway domain.
- Smoke-test contact submission, quote submission, registration, email verification, resend, login, enrolment and admin routes after deployment.
- Confirm `dev_verification_token` is absent from production API responses.
- Test responsive layouts at 360px, 390px, 430px, 768px, 1024px and 1440px.
- Test keyboard navigation, focus states, reduced motion and screen-reader labels.
- Add automated end-to-end tests once real credentials and stable fixtures are available.
- Build the Docker image on a machine with Docker available; Docker was not installed locally.

## Known environment notes

- The local npm cache previously produced an incomplete `lucide-react` install with no bundled declarations; `src/types/lucide-react.d.ts` provides a local type shim so typecheck and build remain reliable.
- The local npm cache also left `.bin` links missing; `npm rebuild --offline --no-audit --no-fund` restored them.
- XAMPP MariaDB is running on port `3306`; the separate MySQL 8 service on this machine listens on port `3307` and rejects root/no-password. The local `backend/.env` uses the XAMPP port.
- `php backend/database/migrate.php` was applied successfully locally and returned 14 statements, including the email verification column and token table.
- SMTP is not configured locally, so mail is logged as `stored_only`; local API responses include `dev_verification_token` for testing.
- Registration, resend, verification, session state and the unverified-payment gate were smoke-tested through `railway-router.php`.
- Local admin and student logins were smoke-tested through `railway-router.php` and both returned `Signed in.`; `GET /api/health` returned `{"status":"ok","database":true}`.
- PHP syntax checks, `npm run lint`, `npm run typecheck`, `npm run build`, `npm ci --dry-run` and `composer validate` pass locally.
