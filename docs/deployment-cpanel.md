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
     Build locally or via CI, package `.next`, `public`, `server.js`, `package.json`, `prisma` into an artifact zip, upload to cPanel app root, run `npm install --omit=dev` and `npx prisma migrate deploy`, then trigger Passenger restart via `touch tmp/restart.txt`.
4. **Smoke Verification:**
   - Open `https://demo-domain/api/health` and verify status `ok`.
   - Smoke test user journeys (Catalog, Login, Demo payment flow).

---

## 5. Rollback Procedure
If any unexpected issue occurs on the demo environment:
1. Revert to previous working git tag or previous release zip.
2. If schema changes were deployed, apply migration rollback or restore demo DB backup.
3. Touch `tmp/restart.txt` to reload Passenger.
