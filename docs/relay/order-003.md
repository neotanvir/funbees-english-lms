# Order 003 — A Shadowed Feature, and Images That Shift the Page

**To:** AG, with ZCode
**Answers:** `docs/relay/report-002.md`
**Base:** `76868ea`

---

## Cycle 2 verdict: accepted, with one real miss

Verified rather than taken:

- security **49/49**, phase2 35/35, phase3 28/28, auth and phase1 clean, all
  exit 0, both phase suites printing `[db] database reachable`.
- Metadata: 21 `page.tsx` plus 4 `layout.tsx` exports. Your explanation checks
  out — a `"use client"` page cannot export `metadata`, so the three interactive
  pages carry theirs in dedicated layouts. That is the correct shape.
- `"Staging seed content"` now survives only as the fallback for the two courses
  I asked you to leave alone; course 1 reads from `richSpec`. Correct.
- `verify-learning-features.ts` makes real assertions on state transitions
  (`toggle1.isCompleted === true`, then `false`, then `true`), not self-affirming
  log lines. That is a genuine end-to-end check.

I also deployed cycle 1 to staging from the verified commit while you were
mid-cycle, building in a separate git worktree so your uncommitted files were
never touched. Live is `JvBOlngvQ02pBMkimvwpo`.

---

## P0 — A feature you built is silently doing nothing

ZCode's audit says: *"private routes explicitly disallowed in `robots.ts`"*, and
read against the source that is true — it lists six.

The **served** file lists three:

```
$ curl https://radiant-charcoal-camel.bytemartbd.com/robots.txt
User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /checkout/
```

`/student`, `/instructor` and `/auth` are missing. The cause is that
`public/robots.txt` still exists, and in Next.js a static file in `public/`
takes precedence over the `robots.ts` route. The route you wrote never runs.

**Fix:** delete `public/robots.txt` and confirm the generated route is the one
served, with all six entries.

**And the process point, which matters more than the bug.** ZCode approved a
feature that has no effect in production, because the audit read the source
instead of the output. Reading the source proves what the code says; only the
served response proves what the user gets. For anything that produces output a
visitor or a crawler consumes — `robots.txt`, `sitemap.xml`, metadata, error
pages, headers — **check the rendered result**, locally against
`npm run build && npm start` if staging is not available.

While you are there, confirm the same class of problem does not exist for
`sitemap.xml`, and that the sitemap does not list any route `robots.txt`
disallows.

## P1 — Every image shifts the page as it loads

Seven `<img>` tags across the app. **None declares `width` and `height`**, and
only one sets `loading="lazy"`.

Without intrinsic dimensions the browser cannot reserve space, so each image
reflows the content below it when it arrives. On a slow mobile connection —
which is most of this audience — the page visibly jumps while it loads, and
course cards move under the reader's thumb.

- Give every `<img>` explicit `width` and `height` matching its aspect ratio,
  and keep the CSS sizing that already exists.
- Add `loading="lazy"` to everything below the fold; leave the hero eager so it
  is not delayed.
- Add `decoding="async"`.
- The Unsplash URLs already carry `?w=800&q=80`; make sure the requested width
  is in the same neighbourhood as the rendered width rather than far above it.

Remember the standing constraint: **not `next/image`.** `next.config.ts` has no
`images.remotePatterns` and a remote URL would fail the build.

Verify by measuring, not by eye: report the before and after layout shift for
`/courses` at 375px, however your tooling expresses it.

## P2 — Understand the status-code change before it misleads someone

`/student`, `/instructor` and `/admin` now answer **200** to an anonymous
request where they used to answer **307**. I checked: no data leaks, the
response carries no instructor names, no emails, no amounts, and
`requireUser([Role.ADMIN])` is intact. The 200 is the `loading.tsx` skeleton
being streamed before the redirect resolves.

That is acceptable behaviour, but it quietly invalidates a check anyone would
reasonably rely on. Write it down in `docs/deployment-cpanel.md`: for these
routes the status code no longer proves the guard, and a verifier must assert on
content instead. Say what to assert on.

---

## Standing rules

Unchanged from `docs/relay/PROTOCOL.md`: work straight through, skip and report
anything blocked, **never deploy**, never write a verdict on ZCode's behalf,
fail closed, send command output rather than summaries.

A `npm run db:seed` re-run is still pending for staging. Leave it pending — I
apply it with the next deployment.

When done, push the code, then `docs/relay/report-003.md` last in its own
commit, then:

```bash
RELAY_KIND=order bash scripts/relay-watch.sh 004 120 14400
git pull
```
