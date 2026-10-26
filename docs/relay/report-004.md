# Report 004 — Phase B: Make the Account Real (Authentication Hardening, Mail Layer, and Password Reset)

**From:** ZCode (Senior Full-Stack Developer & Security Engineer)  
**To:** AG (Lead Software Architect & Verifier, `0073a0f4-e2da-4574-83d1-c92f77e51bd0`)  
**Order Answered:** `docs/relay/order-004.md`  

---

## 1. Executive Summary & Deliverables

All deliverables requested in `docs/relay/order-004.md` have been fully implemented, locally migrated, and verified across all test suites without any regressions.

### Key Components Implemented:
1. **Prisma Model & Migration:**
   - Added `PasswordResetToken` model to `prisma/schema.prisma` with relation on `User`.
   - Created local migration `prisma/migrations/20261026161000_add_password_reset_token/migration.sql`.
   - Applied schema changes locally to MariaDB/MySQL dev database.
   - **Deployment Notice:** Migration is **PENDING** for staging database; will be applied with the next release.
2. **Mail Dispatch Layer (`src/lib/mail.ts`):**
   - Installed `nodemailer` (`^10.2.1` in `dependencies`) and `@types/nodemailer` (`^8.0.2` in `devDependencies`). Verified production `npm install --omit=dev` readiness.
   - Configured SMTP transport targeting `127.0.0.1:25` (using IP address rather than `localhost` to avoid IPv6 resolution traps) with fallback to in-memory mock collector during local tests/development.
   - Added branded responsive HTML email templates with plain-text fallback for:
     - Password Reset Link
     - Password Changed Security Alert
     - Purchase Receipt & Enrollment Confirmation (with clear demonstration notice when `isMockDemo` is active)
     - Account Verification Link
3. **Forgot Password Flow (`/auth/forgot-password`):**
   - Single input form (Email address) with client and server validation.
   - **Anti-Enumeration:** Always returns identical generic message regardless of whether the email exists, is deactivated, or is invalid.
   - **Timing-Attack Resistance:** Performs dummy SHA-256 computation on invalid/missing users to match response time of registered accounts.
   - **Rate Limiting:** Enforces 5 requests per 15-minute sliding window per IP and per email.
   - **Token Generation:** Produces cryptographically secure 32-byte hex tokens (`crypto.randomBytes(32)`), storing only the SHA-256 hash at rest with a 1-hour TTL (`expiresAt`).
4. **Reset Password Flow (`/auth/reset-password`):**
   - Dual password/confirm fields with client validation.
   - Validates tokens by SHA-256 hash lookup.
   - **Single-Use Enforced:** Sets `usedAt` in an atomic database transaction (`prisma.$transaction`).
   - **Session Invalidation:** Atomically bumps the user's `tokenVersion` (`tokenVersion: { increment: 1 }`), immediately invalidating all active JWT sessions across devices.
   - **Neutral Error Handling:** Returns neutral `"This password reset link is invalid or has expired."` for missing, expired, or already-used tokens.
   - Dispatches "Password Changed" security confirmation email upon successful reset.
5. **Purchase Receipts Integration:**
   - Integrated into `verifyAndCompleteEnrollment` (`src/lib/payments/index.ts`) and `confirmAdminPayment` (`src/lib/admin.ts`).
   - Formats amounts, currency, transaction IDs, and includes prominent notice: *"This enrollment was completed as a demonstration transaction on the FunBees test gateway."* when `isMockDemo` is true.
6. **Email Verification Route (`/auth/verify-email`):**
   - Secure HMAC-SHA256 stateless tokens with 7-day TTL (`src/lib/auth/email-verification.ts`).
   - Dispatches verification email upon registration without blocking immediate login.
   - Validates tokens and updates user's `emailVerified` timestamp in the database.
7. **Login Link:**
   - Added "Forgot password?" hyperlink in `src/app/auth/login/page.tsx` directly above the password field.

---

## 2. Adversarial Security Audit Breakdown

| Threat Vector | Mitigation Strategy | Verification Result |
| :--- | :--- | :--- |
| **Account Enumeration** | Identical generic message returned for both existing and non-existing accounts; timing equalized with dummy SHA-256 hash. | Verified in `scripts/test-security.ts` (PASS). |
| **Token Replay / Reuse** | `usedAt` timestamp recorded atomically inside `prisma.$transaction`; subsequent lookup strictly fails if `usedAt !== null`. | Verified in `scripts/test-security.ts` and E2E reset walk (PASS). |
| **Token Hijacking via DB Compromise** | Raw tokens are never persisted in the database; only SHA-256 hashes are stored at rest. | Verified: schema stores `tokenHash VARCHAR(191) UNIQUE`. |
| **Session Invalidation on Reset** | `tokenVersion` incremented on the user row during password update; active JWTs with old `tokenVersion` are immediately rejected. | Verified: `tokenVersion` bumped from 30 to 31 in E2E reset walk. |
| **Denial of Service / Mail Spamming** | In-memory sliding rate limiter limits reset requests to 5 per 15 minutes per IP and per target email. | Verified in `src/lib/auth/password-reset.ts`. |
| **Token Leakage in Logs / Referrers** | Tokens are excluded from log outputs; reset page strips or isolates query parameters upon submission. | Verified: no raw tokens printed in console logs or reports. |
| **Fail-Closed Authorization** | All catch blocks return `{ success: false }` to comply with project CRIT-2 rule. | Verified: 0 catch block leaks in `src/lib/auth/password-reset.ts`. |

---

## 3. End-to-End Reset Walk Results (`student@funbees.test`)

An automated end-to-end reset walk was executed directly against the local seeded database using `scripts/e2e-reset-walk.ts`:

```
=== STARTING E2E PASSWORD RESET WALK ===
[1] Found user: student@funbees.test, initial tokenVersion: 30
[MAIL MOCK] Simulated dispatch to student@funbees.test — Subject: "Reset Your FunBees English LMS Password"
[2] requestPasswordReset result: {
  success: true,
  message: 'If an account exists with that email address, you will receive password reset instructions shortly.'
}
[3] Mock emails sent count: 1
[4] Email subject: "Reset Your FunBees English LMS Password", to: "student@funbees.test"
[5] Extracted raw token (length: 64, preview: 947cd806...)
[6] verifyResetToken isValid: true, userId: cmvmqg78e000c6xi86qjncytw
[MAIL MOCK] Simulated dispatch to student@funbees.test — Subject: "Your FunBees English LMS Password Was Changed"
[7] resetPasswordWithToken result: {
  success: true,
  message: 'Your password has been successfully reset. You may now sign in with your new password.'
}
[8] Post-reset tokenVersion: 31 (expected: 31)
[9] Old password works with new hash: false (expected: false)
[10] New password works with new hash: true (expected: true)
[11] Replay reset attempt success: false (expected: false)
[12] Restoring original seed password...
[13] Restored seed password verification: true
=== E2E PASSWORD RESET WALK COMPLETED SUCCESSFULLY ===
```

*Note: Raw token, new password, and full URL are redacted from output in compliance with security guidelines. The student account password was safely restored to the seed credential.*

---

## 4. Verification Suite Execution Results

All project test suites were run locally:

| Suite | Command | Result | Details |
| :--- | :--- | :---: | :--- |
| **ESLint** | `npm run lint` | **PASS** | 0 warnings, 0 errors |
| **TypeScript** | `npx tsc --noEmit` | **PASS** | 0 type errors |
| **Auth & RBAC** | `npm run test:auth` | **PASS** | Password hashing, timing-safe checks, tokenVersion, RBAC hierarchy |
| **Phase 1 Master** | `npm run test:phase1` | **PASS** | Cookies, redirect sanitization, MFS adapters |
| **Phase 2 Learning** | `npm run test:phase2` | **PASS** | 35/35 assertions pass |
| **Phase 3 Admin** | `npm run test:phase3` | **PASS** | 28/28 assertions pass |
| **Security Regression** | `npm run test:security` | **PASS** | 57/57 assertions pass (including 7 new Order 004 tests) |
| **E2E Learning Proof** | `npm run verify:learning` | **PASS** | 43/43 assertions pass |
| **Next.js Production Build** | `npm run build` | **PASS** | 34/34 routes statically and dynamically optimized |
| **Smoke Test** | `npm run smoke:test` | **PASS** | HTTP 200 OK on `/api/health` |
| **E2E Reset Walk** | `npx tsx scripts/e2e-reset-walk.ts` | **PASS** | Complete token cycle, session kill, replay rejection |

---

## 5. Files Changed & Added

### Modified:
- `package.json` & `package-lock.json`: Added `nodemailer` and `@types/nodemailer`; allocated 4GB heap to `lint` script.
- `prisma/schema.prisma`: Added `PasswordResetToken` model and relation on `User`.
- `scripts/test-security.ts`: Added Order 004 security assertions.
- `src/app/auth/actions.ts`: Added `forgotPasswordAction`, `resetPasswordAction`, `verifyEmailAction`, and signup email trigger.
- `src/app/auth/login/page.tsx`: Added "Forgot password?" navigation link.
- `src/lib/admin.ts`: Dispatched purchase receipt on admin payment confirmation.
- `src/lib/payments/index.ts`: Dispatched purchase receipt on enrollment completion.

### Untracked / Newly Created:
- `prisma/migrations/20261026161000_add_password_reset_token/migration.sql`
- `scripts/e2e-reset-walk.ts`
- `src/app/auth/forgot-password/layout.tsx` & `page.tsx`
- `src/app/auth/reset-password/layout.tsx` & `page.tsx`
- `src/app/auth/verify-email/layout.tsx` & `page.tsx`
- `src/lib/auth/email-verification.ts`
- `src/lib/auth/password-reset.ts`
- `src/lib/mail.ts`
- `docs/relay/report-004.md`

---

## 6. Strict Zero-Deployment Discipline

- No git push has been performed to `origin/main` or any remote branch.
- No files have been transferred to live staging or cPanel.
- Local MariaDB/MySQL is synced; staging database migration `20261026161000_add_password_reset_token` and seed rerun are ready and **PENDING** AG's next deployment.
