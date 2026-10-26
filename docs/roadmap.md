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
- [~] Establish test, backup and deployment procedures — test and deployment
      done; **no backups and no restore drill**

## Phase 1 — Courses
- [x] Instructor course management and publishing workflow
- [~] Modules, lessons, recorded video and downloadable resources — modules,
      lessons and resources done; **no video hosting is wired up**
- [x] Public catalogue, course detail, search and SEO

## Phase 2 — Payments and enrollment
- [~] Select Bangladesh-compatible payment gateway(s) — bKash, Nagad and
      SSLCommerz adapters exist but **contain no network calls**
- [ ] Server-side transaction verification and idempotent callbacks/webhooks —
      **the launch blocker**; verification is simulated, there are no webhooks
- [x] Orders, payment history, refund workflow and enrollment access control

## Phase 3 — Student learning
- [x] Student dashboard and enrolled courses
- [x] Lesson progress tracking
- [~] Protected course assets and secure video playback strategy — access
      control is enforced and audited; **no video playback exists to protect**

## Phase 4 — Live learning and communication
- [x] Instructor schedules live classes
- [x] Protected Zoom/Google Meet links — masked unless enrolled
- [x] Student questions and instructor replies
- [~] Announcements and notifications — models exist; **no delivery to students**

## Phase 5 — Assessments
- [x] MCQ bank, quiz builder and timed assessments
- [x] Automatic grading, results and reporting

## Phase 6 — Hardening and launch
- [x] Authorization and payment security review — adversarial audit; found and
      closed 2 Critical and 4 High defects
- [x] Automated regression and production smoke tests
- [ ] Backups and restore drill
- [~] cPanel/Passenger deployment verification and rollback — deployment is
      scripted and verified; **rollback is documented but never rehearsed**
- [~] Accessibility, performance, mobile responsiveness and SEO review — mobile
      navigation, layout shift, metadata, sitemap and robots done;
      **no accessibility audit, no performance budget**

## Not in the original roadmap, added since
- [x] Email: password reset, purchase receipt, signup verification
- [x] Static blog
- [x] Admin moderation, revenue telemetry, payment confirmation
- [x] Certificate issuance and public verification
