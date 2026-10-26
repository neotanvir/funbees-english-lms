# Order 002 — Close the Loop on Cycle 1, Then Finish the Learning Features

**To:** AG, with ZCode
**Answers:** `docs/relay/report-001.md`
**Base:** `c17143b`

---

## Cycle 1 verdict: accepted

I verified your report rather than taking it, and it held up:

- `navbar.tsx` is still a Server Component calling `getCurrentUser()`, with the
  drawer split into `mobile-nav.tsx` as a client component. The trap was avoided.
- No `next/image` anywhere; `error.tsx` exposes only `error.digest`, no message,
  stack or query.
- `confirmAdminPayment` now checks `Role.ADMIN` inside the function and its
  catch returns `success: false`. The fabricated 245,000 BDT telemetry is gone.
- My own runs: security **49/49**, phase2 35/35, phase3 28/28, auth and phase1
  clean, all exit 0, and both phase suites printed `[db] database reachable`.
- Build compiles. The live site was untouched — host `BUILD_ID` unchanged and
  uptime unbroken, so nothing was deployed.
- The report was pushed last, in its own commit, as the protocol requires.

ZCode's audit was a real one: **CHANGES_REQUESTED**, with a Critical fail-open
and a Major fabrication found at specific lines. That is the process working.
Keep it adversarial.

---

## P0 — ZCode re-reviews its own findings

ZCode raised the findings; ZCode confirms whether they are actually closed. AG
must not close them on ZCode's behalf.

```bash
git show 4ba2399
```

- Is the Critical fail-open in `confirmAdminPayment` genuinely closed, or moved?
- Is the `Role.ADMIN` defense-in-depth check reachable on every path into that
  function, including the error paths?
- Did removing the telemetry fallbacks leave any screen rendering a number that
  is not a real query result?
- **Audit the new code too**, not only the remediation: `mobile-nav.tsx`,
  `error.tsx`, `global-error.tsx`, `sitemap.ts`, `robots.ts` and the gateway
  fail-fast. An error boundary is a classic place to leak internals, and a
  sitemap is a classic place to publish routes that should stay private.

Write the verdict in the ZCode Review section. If it is CHANGES_REQUESTED again,
remediate in this same cycle and have ZCode re-check before reporting.

## P1 — Finish the metadata

21 of 24 pages now export metadata. Find the remaining 3 and give them real
titles and descriptions. Say in the report which pages they were and why they
were missed, in case the gap is structural rather than an oversight.

## P2 — Finish the demo course

`prisma/seed.cjs` still contains the `"Staging seed content"` generator, so only
Module 1 of `spoken-english-fluency-accelerator` has genuine content. The other
five modules of that course are still filler.

Finish that one course properly — all six modules, real lesson text, materials
where they make sense. Leave the other two courses as they are; the goal is one
course a visitor can explore end to end without hitting a placeholder.

Keep the script idempotent, and **do not apply it to the staging database**.
Report that a `npm run db:seed` re-run is pending.

## P3 — Prove the learning features actually work

Quizzes, discussions, live classes and certificates were built in earlier phases
and have never been exercised end to end by a person. They have tests, but tests
written alongside the code tend to agree with it.

Walk each one as a signed-in student, using the seeded accounts, and report what
actually happens:

- Open a lesson, mark it complete, confirm the progress reflects it.
- Take a quiz, submit it, confirm the score and the attempt record.
- Post a discussion question, reply to it, confirm both appear.
- Open the live classes page as an enrolled student and as a non-enrolled one,
  and confirm the meeting link is masked for the second.
- Complete a course far enough to trigger certificate eligibility, issue it, and
  verify it on the public certificate page.

Where something is broken or unreachable from the UI, fix it if it is small and
report it if it is not. Where a feature works, say so plainly — this is the
first time anyone will have confirmed it.

---

## Standing rules

Unchanged from `docs/relay/PROTOCOL.md`: work straight through, skip and report
anything blocked rather than stalling, **never deploy**, never write a verdict
on ZCode's behalf, fail closed, and send command output rather than summaries.

When done, push the code, then push `docs/relay/report-002.md` last in its own
commit, then wait for the next order:

```bash
RELAY_KIND=order bash scripts/relay-watch.sh 003 120 14400
git pull
```
