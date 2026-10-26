# MVP roadmap

Status as of 2026-10-26, checked against the code rather than from memory.
`[x]` done · `[~]` partly done, gap named · `[ ]` not started.
Forward plan and launch blockers: `docs/project-status.md`.

## Phase 0 — Foundation
- [x] Confirm hosting's Node.js/Passenger capabilities
- [x] Select a codebase approach after license and runtime review
- [x] Establish application skeleton and quality checks
- [x] Define initial MySQL data model and migration strategy
- [x] Implement authentication and server-side roles
- [x] Establish test, backup and deployment procedures — automated backup
      (scripts/backup-db.sh), restore (scripts/restore-db.sh), and rollback
      drill (scripts/rehearse-rollback.sh) tested and verified live on staging

## Phase 1 — Courses
- [x] Instructor course management and publishing workflow
- [x] Modules, lessons, recorded video and downloadable resources — modules,
      lessons, downloadable resources, and responsive privacy-enhanced video
      player wired up; video hosting strategy documented (docs/video-comparison.md)
- [x] Public catalogue, course detail, search and SEO

## Phase 2 — Payments and enrollment
- [~] Select Bangladesh-compatible payment gateway(s) — bKash, Nagad and
      SSLCommerz adapters exist but contain no network calls
- [ ] Server-side transaction verification and idempotent callbacks/webhooks —
      the launch blocker; verification is simulated, there are no webhooks
- [x] Orders, payment history, refund workflow and enrollment access control

## Phase 3 — Student learning
- [x] Student dashboard and enrolled courses
- [x] Lesson progress tracking
- [x] Protected course assets and secure video playback strategy — access
      control is enforced and audited; live responsive video playback wired up
      (youtube-nocookie.com & HTML5) with comprehensive hosting strategy comparison

## Phase 4 — Live learning and communication
- [x] Instructor schedules live classes
- [x] Protected Zoom/Google Meet links — masked unless enrolled
- [x] Student questions and instructor replies
- [x] Announcements and notifications — instructor broadcaster UI on /instructor,
      student announcements feed on /student, and notification fanout verified
      with 10/10 automated tests

## Phase 5 — Assessments
- [x] MCQ bank, quiz builder and timed assessments
- [x] Automatic grading, results and reporting

## Phase 6 — Hardening and launch
- [x] Authorization and payment security review — adversarial audit; found and
      closed 2 Critical and 4 High defects
- [x] Automated regression and production smoke tests
- [x] Backups and restore drill — scripts/backup-db.sh and scripts/restore-db.sh
      tested and verified live against staging database (5 users, 3 courses,
      19 modules, 76 lessons, 1 enrollment)
- [x] cPanel/Passenger deployment verification and rollback — deployment is
      scripted and verified; rollback drill (scripts/rehearse-rollback.sh)
      rehearsed and proven against staging
- [x] Accessibility, performance, mobile responsiveness and SEO review — mobile
      navigation focus trap, form labels/ARIA errors, WCAG AA contrast,
      375px mobile performance profiling (scripts/measure-perf.ts), and
      performance budget verified

## Not in the original roadmap, added since
- [x] Email: password reset, purchase receipt, signup verification
- [x] Static blog
- [x] Admin moderation, revenue telemetry, payment confirmation
- [x] Certificate issuance and public verification
