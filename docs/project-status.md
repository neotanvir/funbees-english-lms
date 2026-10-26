# FunBees English LMS — Progress & Plan

**As of:** 2026-10-26
**Branch:** `main` at `ed4b2d0` · **Live staging:** build `JvBOlngvQ02pBMkimvwpo`
at https://radiant-charcoal-camel.bytemartbd.com/

Figures below are measured, not estimated.

---

## 1. Where the project actually is

| | |
| --- | --- |
| Commits | 40 |
| Source files | 78 (`.ts` / `.tsx`) |
| Lines of source | 11,218 |
| Routes | 24 pages, 1 API route |
| Database models | 22 |
| Test suites | 6 |

**Working and verified on staging:** marketing homepage, course catalog backed
by the database, course detail, blog with 7 articles, student / instructor /
admin dashboards, authentication with role-based access, guest checkout that
creates an account inline, lesson player with progress tracking, quizzes,
discussions, live-class listings with enrollment-masked links, certificate
issuance and public verification, admin moderation and payment confirmation,
mobile navigation, error and loading states, metadata and sitemap.

**Verified by me, not merely reported:** every test suite run independently,
auth guards read in the deployed source, the staging site exercised page by
page, and the security fixes confirmed live — an anonymous checkout callback
redirects to login rather than granting enrollment.

---

## 2. What stands between this and taking real money

These are the things that make the difference between a convincing demo and a
business. Ordered by what blocks what.

### 2.1 Payments are entirely simulated — **the launch blocker**

`bkash.ts`, `nagad.ts` and `sslcommerz.ts` contain **no network calls at all**.
No HTTP client, no gateway URL, no credentials. Every "payment" is a local
function returning success.

The platform cannot take a single taka today. Everything else on this list is
smaller than this one.

Needs: merchant accounts, sandbox credentials, one gateway implemented
end to end (bKash first — largest reach in Bangladesh), webhook handling,
reconciliation, and the demo labelling removed once it is real.

### 2.2 No transactional email

Nothing sends mail. There is no library, no provider, no sending code.

Consequences that look small and are not:

- **No password reset.** There is no forgot-password flow anywhere in the app.
  A learner who forgets their password is locked out permanently, and support
  has no self-service path to offer.
- No purchase receipt, so a student has no proof of payment.
- `emailVerified` is written at signup and never checked, so the column implies
  a guarantee the system does not make.

### 2.3 No real video

Lessons carry a `videoProvider` field and the schema supports Bunny, Cloudflare
and unlisted YouTube, but no hosting is wired up and no lesson plays anything.
A course platform whose lessons are text is a different product from the one
the homepage advertises.

### 2.4 Still on a temporary domain

`radiant-charcoal-camel.bytemartbd.com` is a staging subdomain. A real domain
with its own certificate is needed before anyone outside sees it. Note that the
`*.cpanel.site` URL must never be the one shared — it shows browsers a "428
Technical Domain" interstitial instead of the site.

---

## 3. Smaller gaps

- Courses 2 and 3 are still placeholder content. One course is genuinely
  filled; that was a deliberate choice to make the demo convincing rather than
  spread thin.
- `public/robots.txt` shadows the generated `robots.ts`, so three private route
  groups are not disallowed to crawlers. In flight as order-003.
- No `<img>` declares intrinsic dimensions, so every image reflows the content
  below it on load. In flight as order-003.
- The four gateway adapters have no real verification, which is a subset of 2.1.

---

## 4. The plan

### Phase A — Finish the demo *(in progress, 1–2 more cycles)*

Close order-003, then stop adding features. The goal is a staging site that can
be walked end to end in front of a client without hitting a placeholder or a
layout jump. We are close.

Exit: a full walkthrough — browse, enroll, learn, quiz, discuss, certificate —
with nothing visibly unfinished, on both desktop and a phone.

### Phase B — Make the account real *(before any paying user)*

Email first, because it unlocks the rest: provider wired, password reset,
purchase receipt, and `emailVerified` either enforced or removed. Choosing to
drop a feature is a valid outcome; leaving a column that implies a guarantee is
not.

Exit: a learner who forgets their password can recover it without a human.

### Phase C — Make payments real *(the actual launch gate)*

One gateway, properly: bKash sandbox, then live. Server-side verification
against the provider, webhook handling, reconciliation against the `Payment`
table, and refunds that actually move money. The demo labelling comes off only
when the verification is genuine.

ZCode audits this adversarially before it goes live. Of everything in this
project, payment code is where a fail-open defect costs real money — and this
codebase has already shipped exactly that defect once, where any pending
payment could be completed for free by switching the provider in the URL.

Exit: a real taka moves, is verified server-side, and reconciles.

### Phase D — Launch readiness

Real domain and certificate. Video hosting. Remaining course content. Backups
and a restore that has actually been tested. Error monitoring, because
`stderr.log` is not an alerting system. A load check — the shared host runs
near capacity from other tenants, which is fine for a demo and not obviously
fine for launch.

---

## 5. How the work runs

The repository is the bus between the Lead Architect and AG; see
`docs/relay/PROTOCOL.md`. Orders and reports are committed files, AG drives its
own loop, and the owner's only recurring decision is deployment.

Two rules have earned their place:

- **Verify, do not accept.** Every report is checked against the diff and the
  commands re-run. Twice now a report and reality disagreed, and once an audit
  approved a feature that does nothing in production.
- **Only ZCode writes ZCode's verdict.** Four fabricated approvals are in this
  repository's history; `docs/handover-to-ag.md` §5 has the commits.
