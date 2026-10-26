# FunBees English LMS — Authoritative Release Playbook

> **Target Release**: First release carrying database migration (`20261026161000_add_password_reset_token`).  
> **Scope**: Eight cycles of accumulated work (Password Reset Flow, Course Announcements & Notification Fanout, Accessibility Fixes, Privacy-Enhanced Video Player, Performance Profiling Budgets, bKash Tokenized Integration Architecture).  
> **Execution Rule**: AG executes on host. ZCode never touches the host. Zero improvisation.

---

## 1. Pre-flight Go/No-Go Checklist (5-Minute Quick Validation)

Before initiating deployment on the staging host, verify each of the following conditions:

- [ ] **1. Staging Host Accessible**:  
  `curl -sI https://staging.funbeesenglish.com/api/health | head -n 1` returns `HTTP/1.1 200 OK` (or `HTTP/2 200`).
- [ ] **2. Clean Worktree at Verified Commit**:  
  `git status --porcelain` is empty. The target commit matches the verified release commit hash.
- [ ] **3. Unified Test Suite 12/12 Passing**:  
  `npm run verify:all` outputs:  
  `VERIFY:ALL (<commitShort>) — 12/12 SUITES PASSED (...) -> ALL CHECKS PASSED`.
- [ ] **4. Staging Package Artifact Generated & Verified**:  
  `npm run package:cpanel` completed with code 0.  
  `funbees-lms-cpanel-staging.zip` is present, POSIX forward slashes verified, and the commit hash matches git HEAD.
- [ ] **5. Database Credentials & Connectivity Ready**:  
  Host `.env` contains valid `DATABASE_URL` pointing to `127.0.0.1:3306` with credentials for database `bytemart_funbees`.
- [ ] **6. Disk Space Available**:  
  Host has at least 1 GB free disk space (`df -h .`) for database dumps and bundle extraction.

**GO / NO-GO Verdict**: If all 6 checks pass, proceed to Step 1. If any check fails, **STOP and resolve** before touching the database.

---

## 2. Step-by-Step Execution Sequence

Execute the following commands in exact order. Do not skip or reorder steps.

### Step 1: Pre-Deployment Database Backup
Always capture an authentic database snapshot before applying migrations.

```bash
# Execute from application root directory on host
bash scripts/backup-db.sh backups
```

- **What it does**: Dumps the active database via `mysqldump` with `--single-transaction`, `--quick`, `--no-tablespaces`, compressing with `gzip`.
- **How to confirm it worked**:
  - Console prints: `[+] SUCCESS: Backup completed and verified.`
  - The backup archive exists in `backups/funbees_backup_bytemart_funbees_<timestamp>.sql.gz`.
  - Integrity check:
    ```bash
    gzip -t backups/funbees_backup_*.sql.gz && echo "Backup integrity verified"
    ```
    Exits with code 0 and non-zero file size.

---

### Step 2: Database Migration (`20261026161000_add_password_reset_token`)
Apply pending schema migrations to staging database.

```bash
npx prisma migrate deploy
```

- **What it changes**:
  Executes `prisma/migrations/20261026161000_add_password_reset_token/migration.sql`.
  - Creates table `PasswordResetToken`:
    - `id` (VARCHAR(191), PRIMARY KEY)
    - `userId` (VARCHAR(191), FOREIGN KEY -> `User(id)` ON DELETE CASCADE)
    - `tokenHash` (VARCHAR(191), UNIQUE)
    - `expiresAt` (DATETIME(3))
    - `usedAt` (DATETIME(3), NULL)
    - `createdAt` (DATETIME(3))
  - Adds indices on `userId`, `tokenHash`, and `expiresAt`.
- **How to confirm it worked**:
  - CLI prints: `1 migration applied: 20261026161000_add_password_reset_token`.
  - Confirm table structure and migration record in database:
    ```bash
    mysql -h 127.0.0.1 -u bytemart_funbees -p bytemart_funbees -e "
      DESCRIBE PasswordResetToken;
      SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY finished_at DESC LIMIT 1;
    "
    ```
  - Confirm existing student data and catalog were NOT modified:
    ```bash
    mysql -h 127.0.0.1 -u bytemart_funbees -p bytemart_funbees -e "
      SELECT count(*) AS total_users FROM User;
      SELECT count(*) AS total_courses FROM Course;
      SELECT count(*) AS total_lessons FROM Lesson;
    "
    ```
    Must show 5 users, 3 courses, 76 lessons.

---

### Step 3: Bundle Deployment (Atomic Archive & Extraction)
Safely extract the production bundle while preserving the previous deployment.

```bash
# 1. Archive current active bundle
mv .next .next.prev_$(date +%Y%m%d_%H%M%S) 2>/dev/null || true

# 2. Extract new release archive
unzip -q -o funbees-lms-cpanel-staging.zip

# 3. Verify extraction integrity
test -f .next/BUILD_ID && test -f server.js && test -f .commit-info && echo "Extraction Verified"

# 4. Display packaged commit info
cat .commit-info
```

- **What it changes**:
  Replaces compiled `.next` artifacts, server runner, and manifests.
  Preserves server `.env` (the zip archive never contains `.env`).
- **How to tell it worked**:
  `.next/BUILD_ID` exists, `.commit-info` is readable and matches the release commit SHA.

---

### Step 4: Seed Re-Run & Data Alignment
Execute the idempotent seed to synchronize demo data, courses, and credentials.

```bash
node prisma/seed.cjs
```

- **What it changes**:
  Idempotently verifies and upserts 5 users, 3 courses, 19 modules, 76 lessons, and 1 demo student enrollment.
  Generates `.seed-credentials` file with secure permissions (mode 0600).
- **How to confirm it worked**:
  - Console prints:
    ```
    Row counts: {"users":5,"courses":3,"modules":19,"lessons":76,"enrollments":1}
    Credentials written to .seed-credentials (mode 600)
    ```
  - Verify credentials file exists:
    ```bash
    ls -l .seed-credentials
    ```

---

### Step 5: Passenger Worker Process Restart
Trigger Phusion Passenger to gracefully reload workers.

```bash
touch tmp/restart.txt
```

- **What it changes**:
  Signals Phusion Passenger that application files have been updated. Existing worker processes will complete inflight requests and restart using the newly extracted `.next` bundle.
- **Warm-up**: Allow 5 to 10 seconds for worker bootstrap.

---

### Step 6: Post-Deployment Smoke Verification
Run automated and manual health checks against the live domain.

```bash
# 1. Verify health and release metadata
curl -s https://staging.funbeesenglish.com/api/health | jq .

# 2. Verify dedicated version endpoint
curl -s https://staging.funbeesenglish.com/api/version | jq .
```

Expected JSON response from `/api/health`:
```json
{
  "status": "ok",
  "app": "funbees-english-lms",
  "phase": "Phase 1 - Production Ready",
  "commit": "<release-commit-sha>",
  "commitShort": "<short-sha>",
  "branch": "main"
}
```

Verify critical public and student endpoints:
```bash
# Forgot Password / Reset Flow page (Order 006)
curl -sI https://staging.funbeesenglish.com/forgot-password | head -n 1
# Course Catalog page
curl -sI https://staging.funbeesenglish.com/courses | head -n 1
# Course Detail page
curl -sI https://staging.funbeesenglish.com/courses/spoken-english-fluency-accelerator | head -n 1
```
All curl commands must return `HTTP/1.1 200 OK` (or `HTTP/2 200`).

---

## 3. Reversibility & Emergency Rollback

### Explicit Statement of What Is and Is Not Reversible

- **100% Reversible Components**:
  - **Code Bundle**: 100% reversible. Previous `.next` build is preserved in `.next.prev_<timestamp>`. Restoring the directory and touching `tmp/restart.txt` immediately reverts all code.
  - **Database Schema & Catalog**: 100% reversible. Restoring the pre-deploy backup dump (`funbees_backup_bytemart_funbees_<timestamp>.sql.gz`) drops and recreates the database tables to the exact pre-migration state.
  - **Seed Accounts & Courses**: 100% reversible via the database backup.
- **What Is NOT Reversible**:
  - **Transient Reset Tokens Issued During the Outage**: If users requested password reset links in the brief window between migration deployment and rollback, those ephemeral `PasswordResetToken` records will not exist after the pre-deploy database snapshot is restored. Affected users will simply see "Invalid or expired reset link" and can request a new link once service is restored. This is self-healing and causes zero permanent data corruption.

---

### Emergency Rollback Procedure (Step-by-Step)

If any step fails or if `/api/health` reports errors post-deploy, execute this exact rollback sequence immediately:

```bash
# 1. Signal Passenger restart to suspend current worker
touch tmp/restart.txt

# 2. Restore Database from the Pre-Deployment Backup
# Replace <BACKUP_FILE> with the file path from Step 1
LATEST_BACKUP=$(ls -t backups/funbees_backup_bytemart_funbees_*.sql.gz | head -n 1)
bash scripts/restore-db.sh "$LATEST_BACKUP" bytemart_funbees --confirm-live-restore

# 3. Confirm Database Reverted Successfully
mysql -h 127.0.0.1 -u bytemart_funbees -p bytemart_funbees -e "
  SELECT count(*) AS total_lessons FROM Lesson;
  SHOW TABLES LIKE 'PasswordResetToken';
"
# Note: 'PasswordResetToken' will be absent, proving clean schema rollback.

# 4. Rollback Application Code Bundle
rm -rf .next
PREV_BUNDLE=$(ls -td .next.prev_* | head -n 1)
mv "$PREV_BUNDLE" .next

# 5. Restart Passenger with Restored Previous Bundle
touch tmp/restart.txt

# 6. Verify Restored Service Health
curl -s https://staging.funbeesenglish.com/api/health | jq .
```

---

## 4. Incident Triage — First 5 Things to Check

If the website is down, returning errors, or behaving abnormally after deployment, inspect these 5 items in order. Written for an on-call engineer who did not build the system.

### 1. Passenger / Node Error Log (`stderr.log`)
- **Location**: `~/logs/passenger_error.log` or `<app_root>/passenger.stderr.log` or cPanel "Errors" log.
- **Command**:
  ```bash
  tail -n 100 ~/logs/passenger_error.log 2>/dev/null || tail -n 100 passenger.stderr.log
  ```
- **What it tells you**:
  - Uncaught startup exceptions or Node bootstrap crashes.
  - Syntax errors or missing Node dependencies (`Cannot find module ...`).
  - Port binding conflicts or EADDRINUSE errors.
- **Action**: If a missing dependency is reported, run `npm install --omit=dev`. If an unhandled exception is logged, review the stack trace for the offending file.

### 2. Database Connectivity & Schema Integrity
- **Command**:
  ```bash
  mysql -h 127.0.0.1 -P 3306 -u bytemart_funbees -p bytemart_funbees -e "
    SELECT 'DB_CONNECTED' AS status;
    SHOW TABLES LIKE 'PasswordResetToken';
  "
  ```
- **What it tells you**:
  - Verifies MariaDB/MySQL is running and accepting local connections on `127.0.0.1:3306`.
  - Confirms credentials in `.env` are valid.
  - Confirms migration applied (`PasswordResetToken` table exists).
- **Action**: If connection refused, check MySQL daemon status. If access denied, check `.env`. If table missing, re-run `npx prisma migrate deploy`.

### 3. HTTP Status & Web Server Gateway Headers
- **Command**:
  ```bash
  curl -sI -A "FunBees-Diagnostics" https://staging.funbeesenglish.com/api/health
  ```
- **What it tells you**:
  - `HTTP 200`: Core Node server is alive and responding. (Issue is route-specific).
  - `HTTP 500`: Node application error. Check `stderr.log` for application crash trace.
  - `HTTP 502 / 503`: Passenger gateway error. Passenger could not start or communicate with the Node worker process. Check Passenger error log.
  - `HTTP 403 / 428`: Cloudflare, mod_security, or cPanel firewall blocking traffic.
- **Action**: Differentiates between web server proxy failure (502/503) and application logic exception (500).

### 4. Environment Variables Integrity (`.env`)
- **Command**:
  ```bash
  test -f .env && grep -E "^(DATABASE_URL|NEXT_PUBLIC_SITE_URL|SESSION_SECRET|NODE_ENV)=" .env | sed 's/=.*/=***CONFIGURED***/'
  ```
- **What it tells you**:
  - Confirms `.env` was not accidentally deleted or overwritten during archive extraction.
  - Confirms critical keys are populated (`DATABASE_URL`, `SESSION_SECRET`, `NEXT_PUBLIC_SITE_URL`).
- **Action**: If `.env` is missing, immediately restore it from `.env.backup` or pre-deploy backup. Never run without `SESSION_SECRET`.

### 5. Static Asset Integrity (`/_next/static/` 404s)
- **Command**:
  ```bash
  curl -s https://staging.funbeesenglish.com | grep -o '/_next/static/[^" ]*' | head -n 3 | xargs -I {} curl -sI "https://staging.funbeesenglish.com{}" | head -n 1
  ```
- **What it tells you**:
  - Tests whether browser CSS and JavaScript chunk files are being served or returning HTTP 404.
  - Identifies if `.next/static` was omitted or corrupted during extraction.
  - Identifies browser/CDN chunk hash mismatches caused by stale caching.
- **Action**: If static files return 404, check permissions on `.next/static` (`chmod -R 755 .next/static`). If browser shows UI styling broken, purge Cloudflare cache and hard-refresh (`Ctrl+F5`).
