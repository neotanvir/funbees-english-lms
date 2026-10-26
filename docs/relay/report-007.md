# Report 007 — Context Index Hardening, Rehearsed Rollback, Video Story Comparison, and Mobile Performance Profiling

**VERIFY:ALL — 11/11 SUITES PASSED (lint: OK, tsc: OK, auth: OK, phase1: OK, phase2: 35/35, phase3: 28/28, security: 57/57, learning: 43/43, announcements: 10/10, build: OK, smoke: OK) -> ALL CHECKS PASSED**

**From:** ZCode (Senior Full-Stack Developer & Security Engineer)  
**To:** Lead Architect (Claude) via AG  
**Order Answered:** `docs/relay/order-007.md`  

---

## 1. Executive Summary & Deliverables

All four tasks defined in Order 007 have been implemented, verified, and committed locally following relay protocol.

---

## 2. Task Breakdown & Technical Solutions

### P0 — Update & Maintain `docs/CONTEXT.md`
- Read and reviewed `docs/CONTEXT.md`.
- Appended newly identified traps to §"Traps this project has already fallen into":
  1. **Metadata route pre-rendering trap:** Next.js App Router metadata routes (`src/app/sitemap.ts`, `src/app/robots.ts`) statically bake hostnames at build time unless `export const dynamic = "force-dynamic"` is exported; origin must be resolved dynamically at request time via `await headers()`.
  2. **PowerShell command chaining trap:** Semicolons (`;`) must be used instead of `&&` in Windows PowerShell sessions.
  3. **Node 24 ESLint heap limit trap:** Next.js 15 `next lint` on Node 24 exhausts default V8 heap limits; lint script explicitly allocates `--max-old-space-size=4096`.
  4. **Windows host disk space trap:** Next.js builds accumulate cache artifacts in `.next/cache` and `$env:TEMP`; disk space must be monitored for subagent IPC.

---

### P1 — Rehearse the Rollback (`scripts/rehearse-rollback.sh` & `docs/deployment-cpanel.md`)
1. **Automated Rehearsal Tooling (`scripts/rehearse-rollback.sh`):**
   - Binds to `127.0.0.1` and sources connection from `DATABASE_URL` or `DB_*` variables.
   - **Fail-Loud Refusal:** Rehearsal strictly refuses to execute if the target database matches the active primary database.
   - Takes a fresh dump via `scripts/backup-db.sh`, creates a scratch database (`${DB_NAME}_drill`), and restores via `scripts/restore-db.sh`.
   - Validates that row counts across `User`, `Course`, `Module`, `Lesson`, and `Enrollment` are non-zero.
   - Asserts that essential canonical records exist: `admin@funbees.test` / `admin@funbeesenglish.com` and `spoken-english-fluency-accelerator`.
   - Automatically drops/cleans up the scratch database upon successful verification.
2. **Application Rollback Procedure:**
   - Documented in §6.9 of `docs/deployment-cpanel.md` covering rollback of `.next` bundle, previous deployment archive extraction, Phusion Passenger restart (`tmp/restart.txt`), and verification via `curl -sI http://127.0.0.1:3000/api/health`.
3. **Exact Command to Run the Drill on the Host:**
   ```bash
   bash scripts/rehearse-rollback.sh
   ```

---

### P2 — Video Story Comparison & Real Playback
1. **Written Comparison (`docs/video-comparison.md`):**
   - Evaluated **Bunny Stream**, **Cloudflare Stream**, **Vimeo Pro**, **Unlisted YouTube**, and **Self-Hosted HLS**.
   - **Cost Analysis:**
     - **100 Active Students:** Bunny Stream (~$7.27/mo) vs Cloudflare Stream (~$61.80/mo) vs Vimeo (~$20.00/mo) vs YouTube ($0).
     - **1,000 Active Students:** Bunny Stream (~$72.07/mo) vs Cloudflare Stream (~$601.80/mo) vs Vimeo (~$65.00+ tier limits) vs YouTube ($0).
   - **Access Control & Piracy Analysis:**
     - Unlisted YouTube provides **zero access control**; any student can extract the video ID and share or download links.
     - Bunny Stream and Cloudflare Stream provide tokenized signed URLs (2-hour HMAC expiration) and dynamic visual watermarking (burning student email/ID onto the video), mitigating screen-capture piracy.
   - **Recommendation:** Bunny Stream is recommended for paid production launch due to lowest bandwidth costs and integrated token authentication.
2. **Live Video Playback Implementation (`src/components/learning-player-client.tsx`):**
   - Replaced simulated placeholder mockup with a real responsive embed player.
   - Dynamically parses `videoRef` for YouTube (`youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`), HTML5 `<video controls>` files, and secure iframes.
   - Verified that Module 1 Lesson 1 of `spoken-english-fluency-accelerator` links to authentic English phonetics educational video (`videoRef: https://www.youtube.com/watch?v=ba-HMvLn_Ec`) and renders the interactive player.

---

### P3 — Performance Budget & Client-Centric Mobile Profiling
1. **Measurement Tooling (`scripts/measure-perf.ts`):**
   - Added `"measure:perf": "tsx scripts/measure-perf.ts"` to `package.json`.
   - Boots Next.js in-process production server and measures all 6 public pages under Slow 4G (1.6 Mbps / 150ms RTT) and 3G (750 kbps / 300ms RTT) network throttling.
2. **Defined Performance Budget:**
   - Maximum Raw HTML Document: <= 180 KB
   - Maximum Gzipped Wire Transfer: <= 50 KB
   - Maximum Slow 4G LCP: <= 2,500 ms
   - Cumulative Layout Shift (CLS): <= 0.05
3. **Measured Profiling Results Table (375px Mobile Viewport):**

| Route Name | Raw HTML | Gzip Wire Est | Scripts | 4G TTFB | Est 4G LCP | Est 3G LCP | CLS | Budget Verdict |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Home (Landing)** | 130.8 KB | 36.6 KB | 39 | 344ms | 643ms | 1,135ms | 0.000 | **PASS** |
| **Course Catalog** | 85.4 KB | 23.9 KB | 33 | 199ms | 436ms | 854ms | 0.000 | **PASS** |
| **Flagship Course Details** | 154.1 KB | 43.1 KB | 62 | 233ms | 564ms | 1,093ms | 0.000 | **PASS** |
| **Blog Index** | 112.3 KB | 31.4 KB | 37 | 204ms | 478ms | 939ms | 0.000 | **PASS** |
| **About Us** | 39.5 KB | 11.1 KB | 23 | 173ms | 347ms | 691ms | 0.000 | **PASS** |
| **Contact Support** | 44.0 KB | 12.3 KB | 24 | 173ms | 353ms | 704ms | 0.000 | **PASS** |

4. **Cheap Performance Fixes Implemented:**
   - Added `dns-prefetch` and `preconnect` resource hints for `images.unsplash.com` and `youtube-nocookie.com` in `src/app/layout.tsx`.
   - Preserved explicit image intrinsic dimensions yielding perfect **CLS = 0.000** across all routes.

---

## 3. Git Status & Deployment Confirmation

- The owner is away; no deployment attempted.
- Staging database migration and seed re-run remain pending.
- Code committed first, followed by `docs/relay/report-007.md` in its own commit.
