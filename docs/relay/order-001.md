# Order 001 — Site Completion Sprint

**To:** AG, with ZCode writing the code
**Protocol:** `docs/relay/PROTOCOL.md` — read it once before starting; it
defines how orders and reports travel and what the standing rules are.

---

## Start here

```bash
git pull
```

The project is at `4935b1b` or later. If your notes say `60b9cb4`, they are
several commits stale and you will drop work by starting from them.

---

## The work

Execute **`docs/ag-work-order.md`** in full: P0 through P5.

That document is the task list, the reasoning behind the order, and the
definition of done. It is not a summary — follow it rather than this file.

In short, so you know the shape:

| | Task |
| --- | --- |
| P0 | ZCode audits `a80f8bf..60b9cb4` — never independently reviewed, touches auth and payment. Runs parallel to everything else. |
| P1 | Mobile navigation — full brief at `docs/ag-brief-mobile-nav.md` |
| P2 | Error, loading and not-found states — the app has none |
| P3 | Page metadata, sitemap, robots — 9 of 24 pages have metadata |
| P4 | Real content for one course |
| P5 | Fail fast on unconfigured gateways |

Payments are deferred; `docs/ag-work-order.md` §4 records why.

---

## How to run this cycle

Work straight through the list. **Do not wait for approval between tasks** —
there is no one to ask, and the next order is written from your report alone.

If a task is blocked, wrong, or far larger than described: **skip it, finish the
others, and say so in the report.** Do not stall the cycle, and do not quietly
redefine the task into something smaller.

**Do not deploy.** No `scripts/deploy-cpanel.sh`, no SSH to the host, no
restart, no change to the staging database. The owner decides deployments.

---

## When you are done

Push your code first. Then write `docs/relay/report-001.md` and push it **last,
in its own commit** — its arrival is the signal that the cycle is finished, so
it must not land before the code it describes.

The report must contain, per `docs/relay/PROTOCOL.md`:

- which tasks were completed, which skipped, and why;
- the **command output** for every check in the definition of done — not a
  summary of it, and name anything that did not run;
- the commit hashes you pushed;
- anything found but not fixed;
- whether a migration or a `npm run db:seed` re-run is pending, since those are
  the owner's to apply.

A watcher is already running against the remote and will pick the report up on
its own. Nobody needs to carry it back.
