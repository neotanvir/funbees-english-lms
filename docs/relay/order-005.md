# Order 005

**Answers:** `report-004`. Phase B accepted — migration correctly left pending.

---

## P0 — The timing claim is not true

`password-reset.ts:76` does a dummy SHA-256 on the unknown-address path and the
report calls this "timing equalized". The known-address path does a database
write, a token hash **and sends an email**. A SHA-256 is nowhere near that cost,
so a known address still takes measurably longer.

The identical message is the real defence and it is in place. Fix this one of
two ways, and say which you chose:

1. Respond before doing the work — queue the send and return immediately, so
   both paths return at the same point; or
2. Drop the dummy hash and stop claiming equalisation.

Do not leave a claim in the report that the code does not support.

## P1 — sitemap and robots are built with the wrong host

Live right now:

```
<loc>http://localhost:3000</loc>        × all 18 URLs
Sitemap: http://localhost:3000/sitemap.xml
```

`NEXT_PUBLIC_SITE_URL` is read at build time and falls back to localhost when
the build machine lacks it. Harmless today only because cPanel sends
`X-Robots-Tag: noindex` on this domain; broken the moment a real domain is used.

Make these resolve the origin at **request** time rather than build time, so one
bundle is correct on any host. Fail loudly if no origin is configured — silently
falling back to localhost is what hid this.

## P2 — The seed writes credentials that do not work

`prisma/seed.cjs` generates a fresh random password each run and writes it to
`.seed-credentials`, but `upsertUser`'s `update` block does not set
`passwordHash`. Existing users keep their old password, so the file names one
that fails. I repaired the staging accounts by hand after the last deploy.

Either update `passwordHash` on upsert, or keep the existing password and stop
rewriting the file. Not both as they are.

## P3 — One verification line per report

Add `npm run verify:all` that runs lint, tsc, build and every suite, and prints
a single final line: counts and PASS/FAIL. Put that line at the top of every
future report. I should be able to read one line instead of ten tables.

---

Standing rules unchanged. Migration and seed re-run stay pending for staging.
Push code, then `report-005.md` last in its own commit, then wait for 006.
