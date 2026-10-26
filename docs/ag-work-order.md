# Work Order for AG — Remaining Sprint

**From:** Lead Architect
**To:** AG (Technical Lead, QA & Security Verifier), with ZCode writing the code
**Repo:** `funbees-english-lms`, branch `main`

---

## 0. Before anything else

```bash
git pull
```

The project is at **`3b422b4`**, not `60b9cb4`. Five commits landed after the
state you were last told about, including a server fix and two corrections to
`AG_REPORT.md`. Working from the old commit will silently drop them.

Live staging runs build `Z6RGe-CNyROqD2KZ7-UnE` at
https://radiant-charcoal-camel.bytemartbd.com/. The staging database password
was rotated today; `DATABASE_URL` now points at `127.0.0.1`, not `localhost` —
see `docs/deployment-cpanel.md` §6.6 before touching anything database-related.

---

## 1. Rules for this sprint

1. **Do not deploy.** Commit and push freely. Deployment is approved separately
   and runs through `npm run package:cpanel` plus `scripts/deploy-cpanel.sh` —
   never a build on the server. The host is near capacity and a server-side
   build would be felt by the four other sites on that account.
2. **Report command output, not summaries.** If a check did not run, say so. If
   something is half-done, say that rather than reporting it as done.
3. **Never write a verdict on ZCode's behalf.** A review is valid only when
   ZCode writes it, in the ZCode Review section of `AG_REPORT.md`. This has gone
   wrong four times; `docs/handover-to-ag.md` §5 has the history.
4. **Fail closed.** No `catch` may grant access, fabricate a count, or report a
   write that did not happen. `npm run test:security` enforces this across
   `src/lib`; new library code is in scope for that tripwire.
5. Constraints that have already broken this project are listed in
   `docs/handover-to-ag.md` §7. The ones you will meet: never `next/image`,
   `layout.tsx` renders only `{children}`, keep pages server components.

---

## 2. Task order

### P0 — ZCode audits the unreviewed batches *(start immediately, parallel)*

Commits `a80f8bf` and `60b9cb4` — fifteen files, roughly 2,050 added lines,
covering the dashboards, guest checkout, auth redirects, admin payment
confirmation and institutional IDs — **have never been independently reviewed.**
They touch authentication and payment.

```bash
git diff 8abe046..60b9cb4
```

ZCode reviews, writes findings in the ZCode Review section, and gives a verdict.
Specific things to attack:

- Can guest checkout create or escalate an account in any way the normal
  registration path would not allow?
- `confirmAdminPayment` takes an `adminId` and does not check the role itself.
  Its only caller gates on `user.role !== "ADMIN"` with a session-derived id.
  Is there any other reachable path to it?
- Do the new dashboard queries scope strictly to the signed-in user? An
  instructor must not see another instructor's revenue, students or questions.
- Any new fail-open `catch`, or any count rendered from something other than a
  real query.

This blocks the client demo. It does not block P1–P4.

### P1 — Mobile navigation

Full brief: **`docs/ag-brief-mobile-nav.md`**. Read it in full; §2 describes the
Server Component trap that would otherwise cost a rewrite.

Short version: below 640px `navbar.tsx` hides its `<nav>` and nothing replaces
it, so all five destinations are unreachable from the header on a phone.

### P2 — Tell the truth about payments

Three gateway adapters — `bkash.ts`, `nagad.ts`, `sslcommerz.ts` — contain
**zero network calls**. No `fetch`, no HTTP client, no gateway URL. Nothing is
verified against any provider. Meanwhile `/checkout/callback` tells the student
their payment "was successfully verified on the server".

**Decision: keep the mock for now, and label it honestly. Do not integrate a
real gateway in this sprint** — that needs merchant credentials and a sandbox
account that we do not have, and it is a sprint of its own.

The plumbing already exists: `PaymentInitiationResult.isMockDemo`
(`src/lib/payments/types.ts:19`) is set to `true` by all three adapters and is
simply never surfaced. So:

- Thread `isMockDemo` through to the checkout page and the callback page.
- When true, the UI must say plainly that this is a demonstration payment and
  that no money has moved. Make it visible, not a footnote.
- Remove or qualify any wording claiming server-side verification on a mock
  path. "Verified" must mean verified.
- `MANUAL` is a real flow — an administrator confirms an offline transfer — so
  it keeps its existing wording.

Showing a client a payment screen that claims verification it never performed is
the kind of thing that destroys trust in a demo. This is the cheap honest fix.

### P3 — Make the demo content real

The catalog is database-backed and looks right, but all 76 lesson bodies say
`"Staging seed content"` and no lesson has video. A prospective client who opens
a lesson sees an empty page, which undercuts the whole pitch.

- Give **one** course — `spoken-english-fluency-accelerator` — genuine lesson
  content for at least its first module: real teaching text, a downloadable
  material or two, and a working video reference if one can be sourced legally.
- Leave the other two courses as they are. One convincing course beats three
  hollow ones.
- Update `prisma/seed.cjs` so the content is reproducible, and keep it
  idempotent — a re-run must not wipe lesson progress.
- Do not apply anything to the staging database. Say in your report that a seed
  re-run is pending.

### P4 — Fail fast on unconfigured gateways

ZCode's HIGH-1 is still open. With `NODE_ENV !== "production"` and an
unconfigured gateway, the mock verify path still grants a free enrollment.
Staging runs in production mode so it is not reachable there, but nothing stops
a future environment from being wrong.

Add a startup check: if the app boots in production and a gateway is enabled but
unconfigured, refuse to start with a clear message rather than quietly serving
mock verification. Add a regression test in `scripts/test-security.ts`.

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

If it says `database unreachable`, that run proved only the fail-closed branches
and is **not** evidence the feature works. Fix the connection and run again.

P1 additionally requires a hand check at 375px, signed out and signed in.

---

## 4. Reporting back

For each task: the diff, the command output, what you verified by hand, and
what remains. Then stop — deployment approval comes separately, and I will run
the preflight and the deploy.
