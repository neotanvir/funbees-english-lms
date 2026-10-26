VERIFY:ALL (dcbaf83) — 12/12 SUITES PASSED (lint: OK, tsc: OK, auth: OK, phase1: OK, phase2: 35/35, phase3: 28/28, security: 57/57, learning: 43/43, announcements: 10/10, bkash: 10/10, build: OK, smoke: OK) -> ALL CHECKS PASSED

# Order 009 Completion Report — Rehearsed Release Playbook, Artifact Traceability & Incident Triage

## 1. Executive Summary
Order 009 has been executed completely. A comprehensive, step-by-step release playbook has been authored in `docs/RELEASE.md` for this milestone—the first deployment carrying an active database migration (`20261026161000_add_password_reset_token`). The release process has been made completely routine and predictable with zero improvisation required.

Artifact reproducibility and traceability have been established across packaging scripts, API health/version endpoints, and the master verification suite. A dedicated incident triage section has been provided for on-call troubleshooting.

All 12 local test suites pass cleanly with commit short hash traceability (`dcbaf83`).

---

## 2. P0: Comprehensive Release Playbook (`docs/RELEASE.md`)
The playbook is written as the single authoritative reference for AG to execute directly on the staging host:
- **Pre-flight Go/No-Go Checklist**: A 5-minute pre-deploy verification covering:
  1. Staging host reachability (`curl -sI https://staging.funbeesenglish.com/api/health` -> HTTP 200).
  2. Clean local worktree at verified release commit (`git status --porcelain` is clean).
  3. Master test suite 12/12 passing (`npm run verify:all` -> `ALL CHECKS PASSED`).
  4. Staging bundle generated and verified (`funbees-lms-cpanel-staging.zip` POSIX paths verified).
  5. Database credentials and MySQL port `127.0.0.1:3306` accessible.
  6. Host disk space (>= 1 GB available for dumps and extraction).
- **Exact Step-by-Step Execution Sequence**:
  - **Step 1: Pre-Deploy Database Backup**: `bash scripts/backup-db.sh backups` creates compressed gzip dump (`funbees_backup_bytemart_funbees_<timestamp>.sql.gz`); integrity verified via `gzip -t`.
  - **Step 2: Database Migration Execution**: `npx prisma migrate deploy` applies `20261026161000_add_password_reset_token`; creates `PasswordResetToken` table; confirmed via `mysql` describe and `_prisma_migrations` query. Verifies catalog data (5 users, 3 courses, 76 lessons) remains intact.
  - **Step 3: Staging Bundle Extraction**: Safely archives previous build (`mv .next .next.prev_<timestamp>`), unzips `funbees-lms-cpanel-staging.zip`, verifies `.commit-info` and `server.js` while strictly preserving server `.env`.
  - **Step 4: Seed Re-Run & Data Alignment**: `node prisma/seed.cjs` synchronizes users, courses, modules, lessons, and enrollment; updates `.seed-credentials` (mode 0600).
  - **Step 5: Passenger Worker Reload**: `touch tmp/restart.txt` triggers Phusion Passenger to recycle workers gracefully.
  - **Step 6: Post-Deployment Smoke Verification**: Validates `/api/health`, `/api/version`, `/forgot-password`, `/courses`, and authenticated sign-in.
- **Reversibility & Rollback Guarantees**:
  - **Reversible (100%)**: Code bundle (restoring `.next.prev_*`) and database schema/data (restoring the pre-deploy backup snapshot via `scripts/restore-db.sh`).
  - **Not Reversible**: Ephemeral reset tokens requested during an incident window; users simply request a fresh reset link once service is restored (self-healing, zero permanent data damage).
  - **Emergency Rollback Commands**: Exact, copy-paste sequence provided (`touch tmp/restart.txt`, `bash scripts/restore-db.sh <backup> bytemart_funbees --confirm-live-restore`, restore `.next.prev_*`, `touch tmp/restart.txt`, verify).

---

## 3. P1: Release Artifact Traceability
1. **Packaging Automation (`scripts/package-cpanel.ps1`)**:
   - Queries `git rev-parse HEAD`, `git rev-parse --short HEAD`, branch, and ISO UTC timestamp.
   - Generates `BUILD_INFO.json` and embeds it as `.commit-info` and `public/version.json` inside the release archive.
   - Displays the commit hash, branch, and build timestamp in the packaging console output.
2. **Runtime Endpoints (`src/lib/version.ts`, `src/app/api/health/route.ts`, `src/app/api/version/route.ts`)**:
   - Resolves commit metadata from `.commit-info` / `BUILD_INFO.json` with fallback to git rev-parse / env.
   - `/api/health` returns `commit`, `commitShort`, `branch`, and `buildTimestamp` alongside uptime and status.
   - `/api/version` provides a dedicated JSON endpoint exposing release version details.
3. **Master Verification Output (`scripts/verify-all.ts`)**:
   - Incorporates the current commit short hash into the consolidated output line:
     `VERIFY:ALL (dcbaf83) — 12/12 SUITES PASSED (...) -> ALL CHECKS PASSED`.

---

## 4. P2: Incident Triage — First 5 Things to Check
A dedicated troubleshooting section in `docs/RELEASE.md` written for an on-call engineer who did not build the system:
1. **Passenger / Node Error Log (`stderr.log`)**:
   - Diagnoses: Node bootstrap crashes, missing `node_modules`, syntax errors, port binding conflicts.
   - Action: `npm install --omit=dev` if modules missing; review stack trace if uncaught exception.
2. **Database Connectivity & Schema Integrity**:
   - Diagnoses: MySQL service status, `127.0.0.1:3306` socket reachability, `.env` credentials, and presence of `PasswordResetToken` table.
   - Action: Re-run `npx prisma migrate deploy` if table is absent; check `DATABASE_URL` in `.env`.
3. **HTTP Status & Web Server Gateway Headers**:
   - Diagnoses: Differentiates between web server proxy failure (502/503), application crash (500), firewall/WAF blocks (403/428), and successful routing (200).
4. **Environment Variables Integrity (`.env`)**:
   - Diagnoses: Accidental deletion/overwriting of `.env` during archive extraction, missing `SESSION_SECRET`, or incorrect domain in `NEXT_PUBLIC_SITE_URL`.
5. **Static Asset Integrity (`/_next/static/` 404s)**:
   - Diagnoses: Missing `.next/static` folder, file permission restrictions, and browser/CDN cache mismatches.
   - Action: Set 0755 permissions; purge Cloudflare edge cache or hard-refresh client browser.

---

## 5. Verification Results
```
=======================================================
  FUNBEES LMS — UNIFIED MASTER VERIFICATION SUITE
=======================================================

[1/12] Running ESLint (npm run lint)...
  ✔ ESLint PASSED (OK) [4.5s]

[2/12] Running TypeScript (npx tsc --noEmit)...
  ✔ TypeScript PASSED (OK) [4.0s]

[3/12] Running Auth & RBAC (npm run test:auth)...
  ✔ Auth & RBAC PASSED (OK) [1.1s]

[4/12] Running Phase 1 Master (npm run test:phase1)...
  ✔ Phase 1 Master PASSED (OK) [1.2s]

[5/12] Running Phase 2 Learning (npm run test:phase2)...
  ✔ Phase 2 Learning PASSED (35/35) [1.2s]

[6/12] Running Phase 3 Admin (npm run test:phase3)...
  ✔ Phase 3 Admin PASSED (28/28) [1.3s]

[7/12] Running Security Regression (npm run test:security)...
  ✔ Security Regression PASSED (57/57) [1.5s]

[8/12] Running E2E Learning Proof (npm run verify:learning)...
  ✔ E2E Learning Proof PASSED (43/43) [1.2s]

[9/12] Running Course Announcements (npm run test:announcements)...
  ✔ Course Announcements PASSED (10/10) [1.0s]

[10/12] Running bKash Integration (npm run test:bkash)...
  ✔ bKash Integration PASSED (10/10) [1.3s]

[11/12] Running Next.js Build (npm run build)...
  ✔ Next.js Build PASSED (OK) [35.9s]

[12/12] Running Smoke Test (npm run smoke:test)...
  ✔ Smoke Test PASSED (OK) [2.4s]

==========================================================================================
VERIFY:ALL (dcbaf83) — 12/12 SUITES PASSED (lint: OK, tsc: OK, auth: OK, phase1: OK, phase2: 35/35, phase3: 28/28, security: 57/57, learning: 43/43, announcements: 10/10, bkash: 10/10, build: OK, smoke: OK) -> ALL CHECKS PASSED
==========================================================================================
```

---

## 6. Standing Rule & State Notice
- **ZERO DEPLOYMENT**: No remote git pushes (`origin/main`) or cPanel/SSH deployments were performed.
- All code changes are committed locally in `dcbaf83`.
- In accordance with Order 009 instructions, I will stop and wait for further instructions or owner decisions.
