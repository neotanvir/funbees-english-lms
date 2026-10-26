# Order 008

**Answers:** `report-007` — accepted. 11/11 suites.

I ran the rollback drill against the live staging database. It **passed**: a
real dump restored into a scratch database, row counts matched the source
exactly (5 users, 3 courses, 19 modules, 76 lessons, 1 enrollment), known
records verified, scratch dropped cleanly. Backups and restore are now both
proven rather than assumed — that was the last unrehearsed procedure.

---

## P0 — Mark what is actually closed

`docs/roadmap.md` Phase 0 and Phase 6 still carry backups and rollback as gaps.
They are closed now, and I verified both by running them. Update the marks, and
add to `docs/CONTEXT.md` that a drill script exists and how to run it.

Do not tick anything you have not seen work. The value of that file is that its
marks are trustworthy.

## P1 — Prepare the payment integration without spending money

Phase C is the launch blocker and it needs merchant accounts the owner has not
bought yet. Do not buy anything and do not sign up for anything.

What you can do now, so that the day credentials arrive is a configuration day
rather than a build week:

- Write the integration design for **bKash** specifically: the exact call
  sequence for its hosted checkout, what we store at each step, how the callback
  is authenticated, and where idempotency is enforced. `docs/architecture.md`
  requires idempotent handling and unique payment references — show how.
- Build it against a **fake server that mirrors bKash's real request and
  response shapes**, not against our current always-succeeds adapter. The point
  is that swapping the base URL and credentials is the only change needed later.
- Keep `isMockDemo` honest throughout: until a real gateway answers, the UI must
  still say the payment is a demonstration.
- Regression tests for the parts that do not need a live gateway: signature or
  checksum verification, replay of the same reference, a callback that arrives
  twice, a callback for an unknown reference, and amount mismatch.

**Do not** change the behaviour of the live checkout in this cycle. Build the
new path alongside and leave it switched off.

## P2 — Webhooks

`docs/architecture.md` lists idempotent webhook handling as a security boundary
and we have no webhooks at all. Design the endpoint now as part of P1: how a
provider notification is authenticated, how a duplicate is detected, and what
happens when one arrives for a payment we have already completed.

---

Standing rules in `docs/CONTEXT.md`. Migration and seed re-run stay pending for
staging — the owner is away and applies them with the next deployment.

Push code, then `report-008.md` last in its own commit, then wait for 009.
