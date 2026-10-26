# Work Order for AG — Site Completion Sprint

**From:** Lead Architect
**To:** AG (Technical Lead, QA & Security Verifier), with ZCode writing the code
**Repo:** `funbees-english-lms`, branch `main`

This replaces the previous work order. Payments are **deferred** by the owner's
decision; see §4.

---

## 0. Before anything else

```bash
git pull
```

The project is at **`c1111d7`** or later, not `60b9cb4`. Several commits landed
after the state you were last told about. Working from the old commit silently
drops them.

Live staging runs at https://radiant-charcoal-camel.bytemartbd.com/. The staging
database password was rotated, and `DATABASE_URL` now points at `127.0.0.1`,
not `localhost` — read `docs/deployment-cpanel.md` §6.6 before touching anything
database-related, or `prisma migrate` will fail in a way that looks like an
outage and is not.

---

## 1. How this sprint runs

**Work straight through the task list. Do not wait for approval between
tasks.** Finish a task to its definition of done, commit, push, report, and
start the next one. The owner is not in the loop until deployment.

**The one hard stop: do not deploy.** Deployment is the owner's decision alone.
Never run `scripts/deploy-cpanel.sh`, never SSH to the host, never restart the
app, never touch the staging database. When the list is finished, say so and
stop.

If a task turns out to be wrong, blocked, or much larger than described, **skip
it, finish the others, and say so in your report.** Do not stall the whole
sprint waiting for an answer, and do not silently redefine the task.

Standing rules:

1. **Report command output, not summaries.** Name anything that did not run.
2. **Never write a verdict on ZCode's behalf.** A review is valid only when
   ZCode writes it, in the ZCode Review section of `AG_REPORT.md`. This has gone
   wrong four times; `docs/handover-to-ag.md` §5 has the history.
3. **Fail closed.** No `catch` may grant access, fabricate a count, or report a
   write that did not happen. `npm run test:security` enforces this across
   `src/lib`.
4. Constraints that have already broken this project are in
   `docs/handover-to-ag.md` §7: never `next/image`, `layout.tsx` renders only
   `{children}`, keep pages server components, never `Compress-Archive`.

---

## 2. Task list, in order

### P0 — ZCode audits the unreviewed batches *(start now, runs parallel)*

Commits `a80f8bf` and `60b9cb4` — fifteen files, roughly 2,050 added lines
covering dashboards, guest checkout, auth redirects, admin payment confirmation
and institutional IDs — **have never been independently reviewed**, and they
touch authentication and payment.

```bash
git diff 8abe046..60b9cb4
```

ZCode writes findings and a verdict in the ZCode Review section. Attack:

- Can guest checkout create or escalate an account in a way normal registration
  would not allow?
- `confirmAdminPayment` takes an `adminId` and does not check the role itself;
  its only caller gates on a session-derived `user.role`. Is there another
  reachable path to it?
- Do the new dashboard queries scope strictly to the signed-in user? An
  instructor must not see another instructor's revenue, students or questions.
- Any new fail-open `catch`, or any number rendered from something other than a
  real query.

This blocks the client demo. It blocks nothing else.

### P1 — Mobile navigation

Full brief: **`docs/ag-brief-mobile-nav.md`**. Read it in full. §2 describes the
Server Component trap that would otherwise cost a rewrite: `navbar.tsx` calls
`getCurrentUser()`, so the hamburger state must live in a separate client
component, not behind a `"use client"` on the navbar itself.

Below 640px the header's `<nav>` is hidden and nothing replaces it, so all five
destinations are unreachable from a phone.

### P2 — Error, loading and not-found states

The app has **none**. Across 24 pages:

| File | Count |
| --- | --- |
| `error.tsx` | 0 |
| `loading.tsx` | 0 |
| `not-found.tsx` | 0 |
| `global-error.tsx` | 0 |

So any thrown error shows Next's raw error screen, and every slow database query
shows a blank page with no feedback. This matters more than it used to: the
authorization paths were changed to fail closed, which means failures now
surface as errors instead of silently granting access. Those errors need a human
face.

- A root `not-found.tsx` and `error.tsx`, in the site's own design, using
  `<Navbar />` and `<Footer />`.
- `loading.tsx` for the routes that query the database: `/courses`,
  `/courses/[slug]`, `/blog`, `/learn/...`, `/student`, `/instructor`, `/admin`.
  Skeletons matching the real layout, not a spinner on a blank page.
- A `global-error.tsx` for the catastrophic case.
- Error pages must **never** print a raw exception, stack trace, database URL or
  SQL to the visitor. Log the detail server-side; show the user a plain message
  and a way back.

### P3 — Page metadata

Only **9 of 24** pages export `metadata` or `generateMetadata`. The other 15
inherit the root title, so browser tabs, search results and shared links are all
wrong.

- Every page gets a real title and description.
- `/courses/[slug]` and `/blog/[slug]` use `generateMetadata` from the actual
  record, with `notFound()` behaviour preserved.
- Add `src/app/sitemap.ts` and `src/app/robots.ts` covering the public routes
  only — never the dashboards, checkout or auth pages.
- Use the existing `NEXT_PUBLIC_SITE_URL` for absolute URLs. Do not hardcode the
  staging hostname; this site will move to a real domain.

### P4 — Make the demo content real

The catalog is database-backed and looks convincing, but all 76 lesson bodies
read `"Staging seed content"` and no lesson has video. A visitor who opens a
lesson sees an empty page, which undercuts the whole pitch.

- Give **one** course — `spoken-english-fluency-accelerator` — genuine content
  for at least its first module: real teaching text, a downloadable material or
  two, and a working video reference if one can be sourced legally.
- Leave the other two courses as they are. One convincing course demos better
  than three hollow ones.
- Put it in `prisma/seed.cjs` so it is reproducible, and keep that script
  idempotent — a re-run must not wipe lesson progress.
- **Do not apply it to the staging database.** Say in your report that a seed
  re-run is pending; the owner runs it with the deploy.

### P5 — Fail fast on unconfigured gateways

ZCode's HIGH-1 is still open. With `NODE_ENV !== "production"` and an
unconfigured gateway, the mock verify path still grants a free enrollment.
Staging runs in production mode so it is not reachable there, but nothing stops
a future environment from being misconfigured.

Add a startup check: booting in production with an enabled but unconfigured
gateway must refuse to start with a clear message, rather than quietly serving
mock verification. Add a regression test to `scripts/test-security.ts`.

---

## 3. Definition of done, for every task

```bash
npm run lint              # zero warnings
npx tsc --noEmit          # clean
npm run build             # succeeds
npm run test:security
npm run test:auth
npm run test:phase1
npm run test:phase2
npm run test:phase3
```

All five suites exit 0 with zero `[FAIL]` lines.

phase2 and phase3 print which mode they proved:

```
  [db] database reachable - asserting success paths
```

If it prints `database unreachable`, that run proved only the fail-closed
branches and is **not** evidence the feature works. Fix the connection and run
again.

P1 and P2 additionally require a hand check at 375px, signed out and signed in.

---

## 4. Deferred, by the owner's decision

**Payment gateway work is out of scope for this sprint.** Do not start it.

Recording why, so it is not lost: `bkash.ts`, `nagad.ts` and `sslcommerz.ts`
contain no network calls at all, while `/checkout/callback` tells the student
their payment "was successfully verified on the server". The plumbing for an
honest label already exists — `PaymentInitiationResult.isMockDemo`
(`src/lib/payments/types.ts:19`) is set to `true` by all three adapters and is
never surfaced.

This should be settled before the site is shown to a paying client, but it is
not this sprint's work.

---

## 5. Reporting

After each task: the diff, the command output, what you checked by hand, what
remains. Then move on to the next task without waiting.

When the list is finished, report the whole sprint and stop. Deployment approval
comes from the owner, and the Lead Architect runs the preflight and the deploy.
