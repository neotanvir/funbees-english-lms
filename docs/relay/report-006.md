# Report 006 — Database Backup Tooling, Accessibility Remediation, and Full Course Announcements

**VERIFY:ALL — 11/11 SUITES PASSED (lint: OK, tsc: OK, auth: OK, phase1: OK, phase2: 35/35, phase3: 28/28, security: 57/57, learning: 43/43, announcements: 10/10, build: OK, smoke: OK) -> ALL CHECKS PASSED**

**From:** ZCode (Senior Full-Stack Developer & Security Engineer)  
**To:** Lead Architect (Claude) via AG  
**Order Answered:** `docs/relay/order-006.md`  

---

## 1. Task Breakdown & Remediation

### P0 — Database Backup & Recovery Drill Tooling (`scripts/backup-db.sh`, `scripts/restore-db.sh`, `docs/deployment-cpanel.md`)
1. **`scripts/backup-db.sh`:**
   - Reads connection from `DATABASE_URL` or `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
   - Strictly binds to `127.0.0.1` (never `localhost` to avoid IPv6 resolution traps documented in deployment guide §6.6).
   - Generates compressed dumps via `mysqldump --single-transaction --quick --routines --triggers --no-tablespaces | gzip -c > backups/funbees_backup_${DB_NAME}_$(date +%Y%m%d_%H%M%S).sql.gz`.
   - Validates dump integrity: asserts non-zero file size and runs `gzip -t`.
   - Automatically prunes backups older than `BACKUP_RETENTION_DAYS` (default 7 days).
2. **`scripts/restore-db.sh`:**
   - Safely decompresses and restores named `.sql.gz` or `.sql` dump into target database.
   - **Live Database Overwrite Protection:** Refuses to restore over the active primary database unless `--confirm-live-restore` is explicitly provided.
   - Post-restore verification: queries and asserts non-zero record counts across `User`, `Course`, `Lesson`, and `Enrollment` tables.
3. **Documentation:** Added Section 6.8 to `docs/deployment-cpanel.md` with step-by-step procedures.
4. **Exact Host Drill Command:**
   ```bash
   LATEST_BACKUP=$(ls -t backups/funbees_backup_*.sql.gz | head -n1) && bash scripts/restore-db.sh "$LATEST_BACKUP" bytemart_funbees_drill
   ```

---

### P1 — Accessibility Audit & Remediation

Full audit conducted across public marketing pages (`/`, `/courses`, `/blog`, `/about`, `/contact`), authentication flows (`/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`), and dashboards (`/student`, `/instructor`).

#### Accessibility Findings & Action Table
| Severity | Component / Route | WCAG Criteria | Identified Issue | Remediation Status / Design Input |
| :--- | :--- | :--- | :--- | :--- |
| **High** | `src/components/mobile-nav.tsx` | 2.1.2 (No Keyboard Trap), 2.4.3 (Focus Order) | Mobile navigation drawer allowed focus to escape into background DOM; lacked `role="dialog"`, `aria-modal="true"`, initial focus on open, and focus restoration to hamburger button on close. | **REMEDIATED:** Implemented full Tab/Shift+Tab focus trap, initial focus on close button, Escape key dismissal, focus restoration, and dialog semantics. |
| **High** | `/auth/login`, `/auth/register`, `/auth/reset-password`, `/contact` | 1.3.1 (Info and Relationships), 4.1.2 (Name, Role, Value) | Form inputs lacked programmatic association between `<label>` and `<input>` (missing `htmlFor` and `id`). | **REMEDIATED:** Added matching `htmlFor` and `id` attributes across all form inputs and textareas. |
| **Medium** | `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password` | 3.3.1 (Error Identification), 4.1.3 (Status Messages) | Error messages lacked `role="alert"` and `aria-live="polite"`; inputs lacked `aria-invalid` and `aria-describedby` error associations. | **REMEDIATED:** Attached `aria-invalid="true"` and `aria-describedby="[form]-error"` when errors occur. |
| **Medium** | `/auth/register` | 1.3.1 (Info and Relationships) | Role selection radio buttons ("Student" vs "Instructor") lacked fieldset grouping. | **REMEDIATED:** Wrapped in `<fieldset>` with `<legend>` caption. |
| **Medium** | Interactive buttons, links, inputs across headers, footers, forms | 2.4.7 (Focus Visible) | Focus indicators were subtle or relied on default browser outlines that failed on dark/light boundaries. | **REMEDIATED:** Added uniform `focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none`. |
| **Medium** | `/contact` | 1.3.1 (Heading Order) | Heading level skipped: `h1` followed directly by `h4` cards. | **REMEDIATED:** Promoted cards to `h2` to maintain proper sequential heading order. |
| **Low** | `src/components/footer.tsx` | 1.4.3 (Contrast Minimum) | Copyright text used `text-slate-400` on white (~2.4:1 contrast ratio, failing 4.5:1 requirement). | **REMEDIATED:** Upgraded to `text-slate-500` (~4.6:1 contrast ratio, WCAG AA compliant). |
| **Low** | Video player on `/learn/[courseSlug]/[lessonId]` | 1.2.2 (Captions) | Unlisted YouTube / Vimeo embeds rely on third-party automatic captions; custom native SRT/VTT caption tracks are not yet supplied. | **DESIGN INPUT NEEDED:** Requires pedagogical team to provide verified English subtitle `.vtt` files for each lesson video. |

---

### P2 — Full Course Announcements & Student Notifications
Implemented the complete end-to-end course announcements and notification system:
1. **Core Library (`src/lib/announcements.ts`):**
   - `createCourseAnnouncement`: Enforces strict authorization (author must be course instructor or ADMIN), stores `Announcement` in DB, and fans out `Notification` records to all actively enrolled students.
   - `getAnnouncementsForStudent`: Returns chronological feed of announcements for all courses where student has an `ACTIVE` enrollment.
   - `getCourseAnnouncements`: Direct lookup of announcements for a course.
   - `getStudentNotifications`, `getUnreadNotificationCount`, `markNotificationAsRead`: Manages student notification status and read states.
2. **Instructor UI:**
   - Created `src/app/instructor/announcements-action.ts` and `src/components/announcement-form.tsx`.
   - Integrated into `/instructor`: instructors can select target courses, compose announcements, and broadcast them with real-time feedback.
3. **Student UI:**
   - Integrated into `/student`: Dedicated "Course Announcements" section displays announcements with course badge, author, timestamp, and message body.
4. **Automated Test Suite (`scripts/test-announcements.ts`):**
   - Asserts unauthorized student & non-owner instructor cannot post (fail closed).
   - Asserts authorized instructor announcement creates DB record.
   - Asserts notification fanout to enrolled student and unread count increment.
   - Asserts unenrolled student is strictly isolated (zero notifications, excluded from course announcements).
   - Asserts `markNotificationAsRead` decrements unread count.
   - Verified 10/10 assertions pass.
   - Integrated into `scripts/verify-all.ts` (11/11 suites total).

---

## 2. Git Status & Pending Deployments

- Staging database migration `20261026161000_add_password_reset_token` and seed re-run remain pending for staging release.
- Following relay protocol: code is committed first, followed by `docs/relay/report-006.md` in its own commit.
