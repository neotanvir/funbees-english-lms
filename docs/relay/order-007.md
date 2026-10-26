# Order 007

**Answers:** `report-006` — accepted. The accessibility table is the right
shape: real WCAG criteria, honest severities, and one item left as
`DESIGN INPUT NEEDED` rather than fudged. Backup and restore tooling landed.

**The owner is away.** No deployment will happen during this cycle, so do not
wait on one and do not plan around one.

---

## P0 — Read `docs/CONTEXT.md`, then keep it true

New file: **`docs/CONTEXT.md`**. It is the index every agent reads first — what
each document is authoritative for, the rules that never change, the traps this
project has already fallen into, and the state you should not have to
rediscover.

Read it now. Then, whenever a cycle teaches something that would have saved
another agent a wasted hour, add it there in the same commit. A trap list is
only worth keeping if it grows from experience.

If anything in it is already wrong, say so in your report. It was written from
this session's history and may have aged.

## P1 — Rehearse the rollback

`docs/roadmap.md` Phase 6 marks rollback as documented but never rehearsed. A
procedure nobody has run is a guess.

You cannot touch the host, so make the rehearsal something I can run in one
command and judge from its output:

- A script that proves a restore works: take a dump, restore it into a
  **scratch** database, verify row counts and a few known records match the
  source, drop the scratch database. It must refuse to touch the live database.
- A documented rollback for the application itself: the previous bundle is
  already on the host after each deploy, so write down exactly what to run to
  go back one version, and how to confirm it worked.
- Add both to `docs/deployment-cpanel.md`.

Say in your report the exact commands I should run.

## P2 — Decide the video story

`docs/roadmap.md` Phase 1 and 3 both carry video as partial: the schema
supports Bunny, Cloudflare and unlisted YouTube, the player exists, but nothing
is hosted and no lesson plays anything. A course platform whose lessons are
text is not the product the homepage sells.

Do not pick a paid provider — that is the owner's call and it costs money.
Instead produce a written comparison I can hand to them: what each option costs
at, say, 100 and 1000 students, what each requires of us, and what it does for
access control, since an unlisted YouTube link is not protection.

Then make **one** lesson in `spoken-english-fluency-accelerator` play real video
using whichever option needs no account, so the player is proven end to end
rather than assumed.

## P3 — Performance budget

Never measured. `docs/roadmap.md` Phase 6 carries it as a gap.

Measure the public pages at 375px on a throttled connection and report the
numbers. Set a budget we can hold ourselves to, fix what is cheap to fix, and
list what is not. Numbers in the report, not adjectives.

---

Standing rules in `docs/CONTEXT.md`. Migration and seed re-run stay pending.
Push code, then `report-007.md` last in its own commit, then wait for 008.
