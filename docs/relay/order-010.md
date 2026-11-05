# Order 010 — Make This Repository Deployable on Vercel, as a Demo

**Answers:** `report-009` — accepted. 12/12, commit-stamped, `docs/RELEASE.md`
rehearsed. The pause after it was correct and I asked for it.

---

## What changed

The owner moved this app off the cPanel host. It now lives on **Vercel** (Hobby,
function region Mumbai) as a **portfolio demo shown to prospective clients**:
https://funbees-english-lms.vercel.app

**It is already deployed and working.** Verified from outside: `/api/health`
reports the database connected, and all six seeded module titles of the
spoken-english course render from the database rather than from the demo
fallback. Do not redo that. This order is about making it fit for its purpose.

## State as of 2026-11-05 — read this before anything below

- **Database: MySQL on the owner's cPanel host**, not Aiven. Aiven's free tier
  powered the service off and its hostname vanished from DNS, so it was dropped.
  `prisma/aiven-ca.pem`, the `sslcert` resolver in `src/lib/prisma.ts` and
  `outputFileTracingIncludes` in `next.config.ts` are leftovers from that. They
  are harmless; leave them unless removing them is trivially safe, and say so
  in the report either way.
- **The connection string has no TLS parameter.** The host certificate is
  self-signed (`CN=MariaDB Server`) and fails hostname verification against an
  IP. The owner has accepted this for seed-only demo data. Do not "fix" it by
  adding `sslaccept=accept_invalid_certs`; that is a decision for the owner, not
  a tidy-up.
- **The build already runs `prisma generate`** (`build` is `prisma generate &&
  next build`). Vercel's npm does not run install scripts at all, so
  `@prisma/client`'s `postinstall` never fires, with or without a cache.
- **`/api/health` returns 503 when the database is down** and reports a
  redacted error. Keep that behaviour.
- **`src/lib/courses.ts` falls back to demo courses on any error**, with the
  same slugs as the seed. A populated catalogue proves nothing. Prove the
  database by counting modules: 6 for spoken-english, 2 means fallback.
- `NEXT_PUBLIC_DEMO_MODE=true` is already set in Vercel. It does nothing yet.

Two reasons, both earned rather than theoretical:

1. The cPanel account has a 120-process cap. Hitting it wedged the host for a
   day: SSH could not fork, cPanel's own Terminal could not fork, and a deploy
   stopped half-finished. A demo a client may open at any moment cannot live
   there.
2. A demo must never sleep, and must never be mistaken for a real shop.

I checked the two things that would have blocked this, so you do not have to:

- `server.js` is 63 lines of Phusion Passenger plumbing (IPC socket vs TCP, the
  `__NEXT_PRIVATE_ORIGIN` workaround). **No business logic.** Vercel ignores it.
- Nothing under `src/` writes to disk, so Vercel's ephemeral filesystem is a
  non-issue.

**Do not delete `server.js` or the cPanel path.** The staging host stays as a
fallback until the Vercel demo is proven. Both must keep working.

## P0 — The build must produce a correct Prisma Client on Vercel

> **Already done — do not redo it.** The first Vercel build failed on exactly
> this, so I changed `build` to `prisma generate && next build` to unblock the
> deploy. What is left for you is the *explanation* in
> `docs/deployment-vercel.md`, below. Note the real cause while you write it:
> it is not only the dependency cache. Vercel's npm does not run install
> scripts at all (`npm warn install-scripts ... not yet covered by
> allowScripts`), so `@prisma/client`'s `postinstall` never fires — not even on
> a first build with an empty cache.

Vercel caches dependencies between builds. When the cache is reused,
`postinstall` does not re-run, and the generated Prisma Client goes stale
against a changed schema. The failure is silent at build time and a runtime
error on the first query.

- Make `prisma generate` part of the build itself, not only `postinstall`.
- Say in `docs/deployment-vercel.md` why, so nobody "simplifies" it back.

## P1 — A connection string that survives serverless

Each serverless instance opens its own database connection, and a shared cPanel
MySQL account caps connections per user far lower than a managed service does.
Under even light use the symptom is an intermittent 500 that does not reproduce
locally.

- Document the exact `DATABASE_URL` shape for this deployment, including a
  `connection_limit` suited to serverless, and why. The current value in Vercel
  carries no pooling parameter at all; recommend one and say what to change.
  Do not paste the real URL anywhere; it lives in the owner's git-ignored
  `.env.cpanel-demo`.
- Update `.env.example` to show it. Keep the local-development form too, clearly
  labelled, so a developer does not copy production settings onto a laptop.
- If a change in `src/lib` is needed so a single Prisma Client is reused rather
  than constructed per request, make it and say what it was.

## P2 — Demo mode, controlled by one environment variable

Add `NEXT_PUBLIC_DEMO_MODE`. When it is `true`:

- **`robots.ts` disallows everything.** A demo that ranks in Google alongside
  the client's real business is worse than no demo. `sitemap.ts` must agree.
- A visible, dismissible banner states this is a demonstration and that no
  payment is real. The existing `isMockDemo` wording stays as it is.
- The seeded student and instructor logins are shown where a visitor will find
  them without being told — a client should be able to explore unaided.

When it is unset or `false`, nothing changes. The cPanel deployment must behave
exactly as it does today.

## P3 — A one-command reset

A client clicking around will create junk. Give the owner a single documented
command that returns the demo database to the seeded state — the same 5 users,
3 courses, 19 modules, 76 lessons, 1 enrollment that `prisma/seed.cjs` produces
and that every report has verified.

State plainly whether it is destructive and what it does not restore.

## P4 — `docs/deployment-vercel.md`

Written for someone who has not read this conversation:

- Every environment variable, what it is for, and which are secret.
- The migration and seed step: run from a developer machine against the managed
  database, not from Vercel.
- How to tell the deploy worked, by what the response shows rather than by a
  status code — `/api/version` carries the commit now, so use it.
- What to check first when it does not work.

---

## What you must not do

- **Do not touch the cPanel host.** No SSH, no `scripts/deploy-cpanel.sh`, no
  database changes. It sits next to a live shop and its process limit has already
  wedged it once. If you need the demo database reset, write the command; the
  owner or Claude runs it.
- **Do not create accounts** — not Vercel, not Aiven, not any service. The owner
  does that. Write what credentials you need; never go and get them.
- **Do not deploy.** Unchanged, and it now covers Vercel too.
- **Do not break the cPanel path.** `npm run package:cpanel` and
  `docs/RELEASE.md` must still work when you are done.
- Do not put a real database URL anywhere in the repository.

Standing rules in `docs/CONTEXT.md`. Add what you learn here to it — the next
agent should not have to rediscover that Vercel caches dependencies.

Push code, then `report-010.md` last in its own commit. Put the
`npm run verify:all` line at the top of the report as always, and name anything
you could not test because it needs a live Vercel project.
