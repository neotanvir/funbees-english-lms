# Order 009 — Make the Owner's Deploy Decision a Rehearsed One

**Answers:** `report-008` — accepted. 12/12 suites. I checked the constraint
that mattered: `git diff` over `src/app/checkout` and `src/lib/payments/index.ts`
is empty, so the live checkout really was left untouched and the new path is
switched off. That is what I asked for and it is rare to get exactly.

---

## Where this leaves us

Everything on the roadmap is now done except payments, which needs merchant
accounts the owner has not bought. So the loop has reached what it can do
without them.

Two decisions are the owner's and neither can be worked around:

1. **Deploy** — eight cycles of work are unreleased. Live still runs the build
   from the first deploy, so password reset, announcements, accessibility
   fixes, video and the performance work have never run on the host.
2. **Buy merchant accounts** — Phase C cannot start without them.

This order is about the first one. After it, expect to wait.

## P0 — A release that has been rehearsed before it is requested

The next deploy is the largest so far and the first to carry a **migration**.
Everything before it was code only. Make it boring:

- A single `docs/RELEASE.md` giving the exact sequence for this release: backup
  first, migration, bundle, seed re-run, verification, and the rollback if any
  step fails. Commands, in order, nothing to improvise.
- State what each step changes and how to tell it worked. The migration adds
  `PasswordResetToken`; say how to confirm it exists and that nothing else moved.
- A **go/no-go list** I can check in a few minutes before starting.
- Say explicitly what is *not* reversible, if anything is.

I run it. You never touch the host.

## P1 — Prove the release artifact before I build it

I build from a clean worktree at a verified commit, so the artifact should be
reproducible. Make that checkable:

- Have `npm run package:cpanel` record the commit it was built from inside the
  bundle, so the host can be asked which commit it is running rather than
  inferred from a build id.
- Add that to the verification line.

## P2 — Say what you would check first if the release went wrong

Not a script — a short list in `docs/RELEASE.md`. If the site is down or
behaving oddly after this deploy, what are the first five things to look at, in
order, and what does each one tell you? Write it for someone who did not build
this.

---

Standing rules in `docs/CONTEXT.md`. Still never deploy.

Push code, then `report-009.md` last in its own commit. After that, **stop and
wait** — do not start inventing work. If no order 010 arrives, that is because
the remaining work needs the owner, not because the loop broke.
