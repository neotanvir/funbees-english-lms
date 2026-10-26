# FunBees English LMS — cPanel Demo / Staging Deployment Plan

## 1. Architectural Strategy: Two-Tier Environment

To maintain high development velocity and prevent hosting constraints from slowing local work:
1. **Primary Development Environment:** Local developer machine (Hot Reloading, Fast Iteration, Local MySQL, Prisma Migrate dev, Full tooling).
2. **Source of Truth:** GitHub private repository (`main` branch holds verified commits; milestone tags mark demo releases).
3. **Demo / Staging Environment (cPanel):** Used exclusively for client walkthroughs, stakeholder demos, and verification of completed milestones. Deployment is periodic and on-demand, not on every local commit.

---

## 2. Environment Isolation & Security

- **Databases:**
  - **Local Dev:** Local MySQL instance (`funbees_lms_dev`).
  - **cPanel Demo:** Separate remote cPanel MySQL database (`cpaneluser_funbees_demo`) with dedicated credentials.
  - Under no circumstances will local development connect to the demo database, nor will the demo connect to any production or Priyo-Shop/Bitoron database.
- **Environment Secrets:**
  - Local secrets reside in local uncommitted `.env`.
  - Demo secrets reside in cPanel's Node.js App environment variables or a server-side `.env` file kept outside git.
  - Git repository contains only `.env.example` with safe placeholder keys.

---

## 3. Required cPanel Host Settings (Pre-Deployment Checklist)

Before deploying a verified milestone build to cPanel, confirm the following in cPanel:
1. **cPanel Node.js Selector ("Setup Node.js App"):**
   - **Node.js Version:** Select LTS version matching local development (Node 18.x, 20.x, or 22.x).
   - **Application Mode:** `Production`.
   - **Application Root:** `/home/USERNAME/funbees-lms` (must be placed outside `public_html`).
   - **Application URL:** Dedicated staging domain or subdomain (e.g. `demo.funbeesenglish.com`).
   - **Application Startup File:** `server.js`.
2. **Environment Variables Configuration (in cPanel Node.js App):**
   - `NODE_ENV=production`
   - `DATABASE_URL=mysql://DEMO_DB_USER:DEMO_DB_PASS@localhost:3306/DEMO_DB_NAME`
   - `BETTER_AUTH_SECRET=long-random-demo-secret`
   - `NEXT_PUBLIC_SITE_URL=https://demo.funbeesenglish.com`
3. **MySQL Database Setup:**
   - Create new database in cPanel MySQL Database Wizard.
   - Assign user with full privileges to this database only.
   - Record credentials in password manager (do not commit to repo).

---

## 4. Milestone Demo Deployment Workflow

When a milestone is completed, tested, and ready for client presentation:

1. **Local Pre-flight Check:**
   ```bash
   npm run lint        # Must pass with 0 errors
   npm run build       # Must compile successfully
   npm run smoke:test  # Must return 200 OK
   ```
2. **Git Tagging:**
   ```bash
   git tag -a v0.X-demo -m "Milestone demo build for client walkthrough"
   git push origin main --tags
   ```
3. **Deployment Options to cPanel (Choose based on host RAM):**
   - **Option A (If cPanel has sufficient RAM ≥ 1.5GB):**
     Pull git tag on cPanel Terminal, run `npm install --omit=dev`, `npx prisma migrate deploy`, `npm run build`, and restart app via cPanel button.
   - **Option B (Zero-Risk Host Build — Recommended for shared cPanel with tight memory):**
     Build locally (`npm run build`), package with `npm run package:cpanel`, upload
     `funbees-lms-cpanel-staging.zip` to the cPanel home directory, then run
     `bash scripts/deploy-cpanel.sh` on the host. That script extracts the bundle,
     installs production dependencies, generates the Prisma client, touches
     `tmp/restart.txt` and polls `/api/health` until Passenger answers.
4. **Smoke Verification:**
   - Open `https://demo-domain/api/health` and verify status `ok`.
   - Smoke test user journeys (Catalog, Login, Demo payment flow).

---

## 5. Rollback Procedure
If any unexpected issue occurs on the demo environment:
1. Revert to previous working git tag or previous release zip.
2. If schema changes were deployed, apply migration rollback or restore demo DB backup.
3. Touch `tmp/restart.txt` to reload Passenger.

---

## 6. Staging Host Facts & Known Constraints

**Staging target:** `https://radiant-charcoal-camel.103-161-46-28.cpanel.site/`
(cPanel temporary URL, LiteSpeed, server `103.161.46.28`, SSH port `1004`)

As of the Phase 3 packaging milestone the host serves the cPanel placeholder page at
`/` and returns `404` for `/api/health`, i.e. **the Node application is not yet
registered in "Setup Node.js App"**. Deploying files alone will not bring the site
up; the Node app entry must exist and point at `server.js`.

### 6.1 Packaging must produce POSIX paths

Windows PowerShell 5.1's `Compress-Archive` writes zip entries with `\` separators.
Linux `unzip` treats those as literal characters, producing one flat directory of
files named `.next\server\app\page.js` and similar — the app can never boot from it.
`scripts/package-cpanel.ps1` therefore writes entries through
`System.IO.Compression.ZipArchive` with explicit forward slashes and **fails the
build** if any backslash entry survives. `scripts/deploy-cpanel.sh` re-checks this
after extraction. Do not replace either guard with `Compress-Archive`.

The packager also excludes `.next/cache` (~150 MB of webpack dev/prod cache) and
`.next/trace`, neither of which Passenger reads. Expected artifact size is ~5–6 MB.

### 6.2 The Prisma client must be generated on the host

`src/lib/prisma.ts` instantiates `PrismaClient` at module load, so any request
fails if the client is missing. The query-engine binary is platform-specific, so a
client generated on Windows is unusable on the host and is never shipped.

`prisma` (the CLI) sits in `devDependencies`, which `npm install --omit=dev` skips.
`deploy-cpanel.sh` installs it transiently with `--no-save` and then runs
`prisma generate`. If this becomes a recurring cost, promote `prisma` to
`dependencies` instead.

### 6.3 Process limits are the binding constraint, not RAM

On shared cPanel/CloudLinux accounts the Entry Processes / Number of Processes cap
is the usual cause of a deploy dying silently part-way through `npm install`, since
npm fans out worker processes. Before deploying, run:

```bash
bash scripts/deploy-cpanel.sh --preflight-only
```

It reports `ulimit -u` (max user processes), `ulimit -n`, `ulimit -v`, the current
process count, `/proc/self/limits`, and any non-zero `failcnt` in
`/proc/user_beancounters` — a non-zero failcnt means the account has already been
throttled. The authoritative caps are in **cPanel → Resource Usage**; the LVE
limits themselves can only be raised by the host.

The install steps pass `--maxsockets=3` to hold the process fan-out down. If
`npm install` is still killed, raise the Entry Processes limit with the host or run
the install in smaller batches.

### 6.4 Database is optional for first bring-up

`/api/health` performs no database work, so the health check passes before MySQL
exists. Provision the staging database only when exercising auth, catalog or
payment journeys.

### 6.5 Use the account subdomain, not the `*.cpanel.site` temporary URL

cPanel serves a **"428 Technical Domain"** interstitial to browsers that request a
`*.cpanel.site` temporary domain. The page states such domains are "never used for
original and live websites" and hides the site behind a Continue button. It is not
a deployment fault and it does not appear for `curl`, which is why a command-line
health check can return 200 while the site looks dead in a browser.

Use the account subdomain instead, which serves the same application with no
interstitial and is covered by the same Let's Encrypt certificate:

| URL | Browser result |
| --- | --- |
| `https://radiant-charcoal-camel.103-161-46-28.cpanel.site/` | 428 Technical Domain interstitial |
| `https://radiant-charcoal-camel.bytemartbd.com/` | **The application** |

Both resolve to `103.161.46.28` and share one certificate (the cpanel.site name,
the bytemartbd.com name and their `www` forms are all in its SANs), so no
certificate work is needed to switch. `NEXT_PUBLIC_SITE_URL` is set to the
bytemartbd.com subdomain.

For client walkthroughs, point a real subdomain such as `demo.funbeesenglish.com`
at this application root and issue a certificate for it; the Apache `servername`
for this vhost is already `radiant-charcoal-camel.bytemartbd.com`.

### 6.6 Use `127.0.0.1` in `DATABASE_URL`, never `localhost`

`prisma migrate status` and `prisma migrate deploy` fail on this host with:

```
Error: P1001: Can't reach database server at `localhost:3306`
```

while the application itself serves database-backed pages perfectly well. The
cause is name resolution, not the database:

```
getent hosts localhost   ->  ::1          (IPv6 answered first)
[::1]:3306               ->  REFUSED      (MySQL does not listen on IPv6)
127.0.0.1:3306           ->  OPEN
```

Prisma's **schema engine** is a separate binary that resolves `localhost`
itself, gets `::1`, and cannot connect. Prisma's **query engine** runs inside
Node, whose resolver reaches the IPv4 address, which is why the running app is
unaffected and the failure only shows up in migration commands. The `mysql` CLI
also works, because for `localhost` it uses the unix socket rather than TCP.

So a green site is not evidence that migrations will run. Keep `DATABASE_URL`
pointing at `127.0.0.1` in both places:

- the cPanel Node.js application environment variables, and
- `/home/bytemart/funbees-lms/.env.migrate`, which the Prisma CLI is sourced from.

Verify with `prisma migrate status`; it must print `Database schema is up to
date!` rather than P1001.

A related trap while debugging this: CloudLinux restores the application's
configured environment for processes started from the app's Node virtualenv, so
`DATABASE_URL=... prisma migrate status` is silently ignored and the command
keeps using the configured value. Change the value through
`cloudlinux-selector set --env-vars` instead of trying to override it inline.

### 6.7 Protected Route Streaming & HTTP 200 Status Codes

With the introduction of route-level skeleton loaders (`src/app/student/loading.tsx`, `src/app/instructor/loading.tsx`, `src/app/admin/loading.tsx`), Next.js 15 App Router utilizes React Suspense to immediately stream the initial HTML layout and loading shell to the client. As a result, unauthenticated (anonymous) HTTP requests to protected routes (`/student`, `/instructor`, `/admin`) return an initial **HTTP 200 OK** status code rather than an immediate **HTTP 307 Temporary Redirect**.

#### 1. Security & Data Isolation Assurance
This streaming behavior does **NOT** constitute an authorization bypass and does **NOT** leak any private or protected data:
- The streamed loading skeleton contains only generic animated Tailwind CSS pulse placeholders and neutral layout chrome.
- Zero private data (no user names, emails, phone numbers, enrollment records, financial revenue amounts, or instructor details) is present in the initial payload.
- Server-side access control guards (`requireUser([Role.STUDENT])`, `requireUser([Role.INSTRUCTOR])`, `requireUser([Role.ADMIN])`) execute strictly on the server during component rendering.
- When no valid session cookie is present, the server issues a Next.js redirect instruction navigating the client to `/auth/login`.

#### 2. Verification & Testing Requirements
Automated test suites, security scanners, and verifiers must **not** rely solely on an HTTP 307 status code to assert route protection. Verification must assert on:
1. **Zero Data Leakage in Payload:** Confirm that the response body contains zero sensitive data (no database records, user identifiers, or financial numbers).
2. **Redirect Navigation:** Confirm that the client navigates to `/auth/login` (by asserting on Next.js redirect metadata or evaluating client navigation in headless browser tests).


### 6.8 Database Backup & Recovery Drill Procedure

To safeguard user progress, course content, and financial audit logs against accidental loss, automated backup and rehearsed recovery tooling is provided in `scripts/backup-db.sh` and `scripts/restore-db.sh`.

#### 1. Configuration & Security Constraints
- Scripts source connection parameters from `DATABASE_URL` or individual `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` environment variables.
- Strictly binds to `127.0.0.1` (never `localhost` to avoid TCP/Unix-socket and IPv6 resolution traps documented in §6.6).
- Primary database overwrite protection: `scripts/restore-db.sh` refuses to execute against the active live database unless the explicit `--confirm-live-restore` flag is passed.

#### 2. Taking an On-Demand or Scheduled Backup
Run the backup script directly from the project root:
```bash
bash scripts/backup-db.sh
```
This performs a transactional `mysqldump`, compresses it to `backups/funbees_backup_${DB_NAME}_YYYYMMDD_HHMMSS.sql.gz`, checks archive integrity with `gzip -t`, and prunes backups older than 7 days.

#### 3. Performing the Rehearsal Restore Drill on the Host
To verify recovery readiness without disrupting the live application, perform a drill restore into a separate test/drill database:

1. In cPanel MySQL Management, create an empty test database (e.g. `bytemart_funbees_drill`) and assign the existing database user privileges.
2. Execute the full drill command string:
```bash
LATEST_BACKUP=$(ls -t backups/funbees_backup_*.sql.gz | head -n1) && bash scripts/restore-db.sh "$LATEST_BACKUP" bytemart_funbees_drill
```
3. The script will decompress the dump, restore the schema and data, and print a verified count of all core tables:
```
=======================================================
  RESTORE RECOVERY VERIFICATION SUMMARY
=======================================================
  Users:       5
  Courses:     3
  Lessons:     76
  Enrollments: 1
=======================================================
```
4. Once verified, the drill database `bytemart_funbees_drill` can be safely dropped or retained for the next scheduled rehearsal.

### 6.9 Rollback Rehearsal & Emergency Rollback Procedures

A rollback procedure that has never been executed in practice is only a hypothesis. This section defines the exact, rehearsed procedures for both database and application recovery.

#### 1. Database Rollback Drill (Non-Destructive Rehearsal)
To verify database recovery end-to-end without touching live data, run the automated drill script:
```bash
bash scripts/rehearse-rollback.sh
```
This automated rehearsal:
1. Generates a fresh transactional database dump into `backups/`.
2. Creates an ephemeral scratch database (`${DB_NAME}_drill`).
3. Restores the dump into the scratch database via `scripts/restore-db.sh`.
4. Asserts non-zero row counts for `User`, `Course`, `Module`, `Lesson`, and `Enrollment`.
5. Verifies known core records (`admin@funbees.test` / `admin@funbeesenglish.com` and `spoken-english-fluency-accelerator`).
6. Cleans up by dropping the scratch database upon successful verification.
7. Refuses to execute if the target database name matches the live database.

#### 2. Emergency Application Rollback on cPanel Host
During each deployment, the release script uploads a timestamped deployment archive (e.g. `cpanel-deploy-YYYYMMDD_HHMMSS.zip`) to `/home/bytemart/` or `/home/bytemart/funbees-lms/`. Additionally, previous standalone build outputs remain in the rollback history.

To roll the application back to the previous known-good deployment:

```bash
# 1. Navigate to application root
cd /home/bytemart/funbees-lms

# 2. Identify and restore previous standalone bundle or unpack previous zip
# If using backup directory:
if [ -d ".next.prev" ]; then
  rm -rf .next
  mv .next.prev .next
fi

# Alternatively, restore from previous deployment archive:
PREV_ARCHIVE=$(ls -t ../cpanel-deploy-*.zip 2>/dev/null | sed -n '2p')
if [ -n "$PREV_ARCHIVE" ]; then
  unzip -qo "$PREV_ARCHIVE" -d /home/bytemart/funbees-lms/
fi

# 3. Touch restart file to trigger Phusion Passenger reload
mkdir -p tmp && touch tmp/restart.txt

# 4. Confirm application recovery
curl -sI http://127.0.0.1:3000/api/health | grep -E "HTTP/|status"
```
The health endpoint should return `HTTP/1.1 200 OK` with JSON `{"status":"ok", ...}` within 5 seconds of restart.
