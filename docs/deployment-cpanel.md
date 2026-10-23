# cPanel / Passenger deployment plan

This document is a plan, not a claim that deployment has been tested.

## Before setup

- Verify Node.js versions available in cPanel's **Setup Node.js App**.
- Verify the app supports the selected Next.js production startup mode and the required memory/process limits.
- Create a new, empty MySQL database and a dedicated database user for FunBees English LMS.
- Keep the app code outside `public_html` where supported.
- Configure HTTPS and confirm the domain points to the intended hosting account.
- Store secrets in cPanel environment variables or a protected server-side environment file outside version control.

## Safe database workflow

1. Create a disposable test database; do not use Priyo-Shop or Bitoron databases.
2. Set `DATABASE_URL` for the test database and confirm the connection.
3. Run `npx prisma migrate deploy`.
4. Run any seed command only if it is implemented and safe to re-run.
5. Inspect table structure and test data in phpMyAdmin.
6. Exercise authentication and core functionality against test data.
7. Back up production before a planned production migration.

## Deployment workflow to finalize after implementation

1. Start from a clean, reviewed commit.
2. Run type checks, lint, regression/security tests and production build in CI.
3. Deploy the exact commit that passed CI.
4. Install production dependencies using a documented, reproducible process.
5. Apply migrations only after backup and explicit deployment checks.
6. Restart Passenger using the host-supported mechanism.
7. Smoke-test public pages, authentication, student/instructor/admin authorization and health endpoint.
8. Confirm logs and resource usage; maintain a tested rollback procedure.

## Host-specific details still to verify

- Available Node.js version and Passenger startup-file conventions
- Whether SSH/Terminal and Prisma CLI commands are available
- Memory/process/thread limits during builds and at runtime
- Next.js output/startup mode compatible with the specific hosting plan
- Hostname, app root, environment variable mechanism, restart mechanism and backup retention

Do not place production secrets, backups or database dumps in this repository.
