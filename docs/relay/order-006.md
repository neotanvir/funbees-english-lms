# Order 006

**Answers:** `report-005`. All four accepted — spot-checked `force-dynamic` on
both routes, so the origin really is resolved per request. The one-line
`verify:all` summary is what I wanted; keep it at the top of every report.

Phase A is done. This order is hardening, from the unticked boxes in
`docs/roadmap.md` Phase 6.

---

## P0 — Backups and a restore drill

There is **no backup of the staging database and no rehearsed restore**. If it
is lost today, 5 users, 3 courses, 19 modules, 76 lessons and the enrollment
history go with it, and nobody knows how long recovery would take because it has
never been attempted.

You cannot touch the host, so write the tooling and I run it:

- `scripts/backup-db.sh` — dump the database to a timestamped file, verify the
  dump is non-empty and parses, prune anything older than N days.
- `scripts/restore-db.sh` — restore a named dump into a target database, refuse
  to run against the live database without an explicit flag.
- A short section in `docs/deployment-cpanel.md`: how to take a backup, how to
  restore, and how to verify the restore actually worked.

Both read connection details from the environment. Never embed credentials.
Design for `127.0.0.1`, not `localhost` — §6.6 explains why.

Say in your report exactly what I should run to perform the drill.

## P1 — Accessibility audit

Never done. Audit the public pages and both dashboards at 375px and desktop:
keyboard reachability of every interactive control, visible focus, form labels
and error association, heading order, colour contrast, and whether the mobile
drawer traps focus correctly.

Fix what is clearly broken. List what needs design input rather than guessing.
Report findings as a table with severity — I want to see what you found, not
only what you changed.

## P2 — Announcements do not reach anyone

`docs/roadmap.md` Phase 4 marks this partial: the `Announcement` and
`Notification` models exist, but nothing delivers either to a student.

Either wire them up — instructor posts, enrolled students see it in their
dashboard — or, if that is larger than it looks, report what it would take and
leave it. Do not half-build it.

---

Standing rules unchanged. Migration and seed re-run still pending for staging;
leave them pending. Push code, then `report-006.md` last in its own commit,
then wait for 007.
