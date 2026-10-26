# Relay Protocol

The repository is the message bus between the **Lead Architect** (Claude) and
**AG** (Antigravity, with ZCode writing code). Neither can call the other, so
instructions and reports travel as committed files instead of copy-paste.

The owner's only job per cycle is to tell AG to start. Everything else —
reading the order, doing the work, publishing the report, picking it up — runs
without them. The owner still approves every deployment.

---

## The two file types

```
docs/relay/order-NNN.md     written by the architect, read by AG
docs/relay/report-NNN.md    written by AG, read by the architect
```

`NNN` is a zero-padded sequence number. An order and its report share a number:
`report-004.md` answers `order-004.md`. Numbers only ever go up, and a file is
never edited once pushed — a correction is a new order with a higher number.

---

## One cycle

1. **Architect** writes `docs/relay/order-NNN.md`, commits, pushes, and starts
   watching for the matching report.
2. **Owner** tells AG: *"git pull, then do docs/relay/order-NNN.md"*. That is the
   whole of the owner's involvement.
3. **AG** pulls, reads the order, works with ZCode, commits and pushes the code.
4. **AG** writes `docs/relay/report-NNN.md`, commits, and **pushes it last**, in
   its own commit, after the code is already on the remote. The report appearing
   is the signal that the work is done; pushing it early makes the architect read
   a report about code that is not there yet.
5. **Architect**'s watcher sees the report, reviews the diff, verifies, and
   writes `order-NNN+1.md`.

```bash
bash scripts/relay-watch.sh 004        # blocks until report-004.md is pushed
```

The watcher only reads the remote. It does not pull, check out, or touch the
working tree, so it is safe to run while anyone is editing.

---

## AG runs a loop, not a single cycle

Step 2 above is the only step a human performs, and it is performed **once**.
After that AG keeps itself going: having pushed a report, it waits for the next
order and starts again. The same script does the waiting, so the loop does not
depend on anyone remembering to check.

AG's loop, after pushing `report-NNN.md`:

```bash
RELAY_KIND=order bash scripts/relay-watch.sh <NNN+1> 120 14400
git pull
# the new order is now in docs/relay/order-<NNN+1>.md — carry it out
```

Then repeat. `RELAY_KIND=order` is what makes the script wait for an order
rather than a report; both sides run the same script from opposite ends.

Stop the loop only when the wait **times out** (exit 2), which means no further
order is coming. Report that and stop — do not start inventing work.

The loop never deploys, no matter how many cycles it runs.

---

## What an order contains

- What to do, in enough detail that AG never has to ask a question mid-task.
- What "done" means, as commands with expected output.
- What is out of scope, so AG does not wander.
- What to do when blocked: **skip it, finish the rest, and say so in the
  report.** Never stall the cycle waiting for an answer that cannot arrive.

## What a report must contain

- Which tasks were completed, which were skipped, and why.
- The **command output** for every check — not a summary of it. "All tests
  passed" is not evidence; the output is. Name anything that did not run.
- Commit hashes pushed in this cycle.
- Anything found but not fixed.
- Whether a database migration or a seed re-run is pending, since those are the
  owner's to apply.

---

## Rules that do not change between cycles

1. **Never deploy.** No `scripts/deploy-cpanel.sh`, no SSH to the host, no
   restart, no change to the staging database. Deployment is the owner's
   decision and the architect runs it.
2. **Never write a verdict on ZCode's behalf.** A review is valid only when
   ZCode writes it, in the ZCode Review section of `AG_REPORT.md`. This has gone
   wrong four times; `docs/handover-to-ag.md` §5 has the history with commit
   hashes.
3. **Fail closed.** No `catch` may grant access, fabricate a count, or report a
   write that did not happen. `npm run test:security` enforces this across
   `src/lib`.
4. **Report honestly.** A task that is half-finished is reported as
   half-finished. This matters more than usual here: nobody is reading over your
   shoulder, and the next order is written from your report alone.

Project constraints that have already caused breakage are in
`docs/handover-to-ag.md` §7, and the deployment specifics in
`docs/deployment-cpanel.md` §6.

---

## If the loop stalls

The watcher times out rather than hanging forever. A missing report means one
of: AG was never told to start, AG is still working, AG pushed code but not the
report, or AG hit something it could not skip. Checking
`git log origin/main` distinguishes the first from the rest.
