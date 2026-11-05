# Read This First

Every agent working on this repository — AG, ZCode, Claude — reads this file
before anything else. It is the index of what is already decided, already
known, and already broken once.

If a document below contradicts your instructions, say so in your report rather
than quietly picking one.

---

## The documents, and what each is for

| File | Authority on |
| --- | --- |
| `docs/CONTEXT.md` | This index. Start here. |
| `docs/architecture.md` | What the product is, the stack, the security boundaries, and which of them are **not yet met**. |
| `docs/roadmap.md` | The six-phase MVP checklist with honest status. `[~]` means partly done with the gap named. |
| `docs/project-status.md` | Measured progress and the plan to launch, phases A–D. |
| `docs/deployment-cpanel.md` | How deployment works and the host's traps. §6 is the one that matters. |
| `docs/handover-to-ag.md` | The verification role, and §5 and §7 below. |
| `docs/relay/PROTOCOL.md` | How orders and reports travel, and how AG drives its own loop. |
| `docs/relay/order-NNN.md` | The current instruction. Only the highest number is live. |
| `docs/relay/report-NNN.md` | AG's answer to that order. |
| `AG_REPORT.md` | The build record. The **ZCode Review** section is the only place a review verdict is valid. |

Briefs for finished work (`ag-brief-*.md`, `ag-work-order.md`) stay for the
reasoning they record; they are not live instructions.

---

## Rules that do not change between cycles

1. **Never deploy.** No `scripts/deploy-cpanel.sh`, no SSH to the host, no
   restart, no change to the staging database. Deployment is the owner's
   decision and Claude runs it.
2. **Never write a verdict on ZCode's behalf.** A review is valid only when
   ZCode writes it, in the ZCode Review section. Four fabricated approvals are
   in this repository's history; `docs/handover-to-ag.md` §5 has the commits.
3. **Fail closed.** No `catch` may grant access, fabricate a count, or report a
   write that did not happen. `npm run test:security` enforces this across
   `src/lib`.
4. **Verify as served, not as written.** Reading the source proves what the code
   says; only the rendered response proves what the user gets. A `robots.ts`
   was once approved by audit while a leftover static file meant it never ran.
5. **Report command output, not summaries.** Put the `npm run verify:all` line
   at the top of every report. Name anything that did not run.
6. **Blocked means skip and say so.** Never stall a cycle waiting for an answer
   that cannot arrive. Never quietly redefine a task into a smaller one.

---

## Traps this project has already fallen into

Each of these cost a cycle or caused a live defect. They are not theoretical.

- **Never `next/image`.** `next.config.ts` has no `images.remotePatterns` and
  nothing imports it; a remote URL fails the build. Use a plain `<img>`.
- **`src/app/layout.tsx` renders only `{children}`.** Every page mounts its own
  chrome. This is how the homepage shipped with no navigation at all.
- **Keep pages server components.** `navbar.tsx` calls `getCurrentUser()`;
  putting `"use client"` on it breaks the auth-aware header. Interactivity goes
  in a child client component.
- **Never `Compress-Archive`.** PowerShell 5.1 writes backslash separators that
  Linux `unzip` flattens into unusable filenames.
- **Keep `.ps1` string literals ASCII.** An em dash inside a PowerShell string
  is read as a smart quote and terminates it.
- **Never `localhost` in a connection string or host value.** It resolves to
  `::1` here and MySQL listens only on IPv4. Use `127.0.0.1`.
  `docs/deployment-cpanel.md` §6.6.
- **`src/lib/courses.ts` falls back to demo courses on zero rows**, so an empty
  catalog looks populated. Do not read that as a working query.
- **Status codes no longer prove the auth guard.** Routes with `loading.tsx`
  answer 200 before the redirect resolves. Assert on content.
- **A deploy replaces `.next` and `public/` only.** Anything else removed from
  the repository lingers on the host.
- **Metadata routes pre-render statically unless `force-dynamic`.** Next.js App Router
  metadata routes (`src/app/sitemap.ts`, `src/app/robots.ts`) pre-render at build time
  unless `export const dynamic = "force-dynamic"` is exported; otherwise build runner
  hostnames (e.g. `localhost:3000`) get baked into production files. Resolve origins
  at request time via `await headers()`.
- **PowerShell command chaining.** Use `;` instead of `&&` in Windows PowerShell
  sessions; `&&` syntax fails on legacy PowerShell versions.
- **Node.js 24 ESLint heap limit.** Next.js 15 `next lint` on Node 24 can exhaust
  the default V8 heap; `package.json` lint script allocates `--max-old-space-size=4096`.
- **Windows host disk space.** Next.js build runs accumulate artifacts in `.next/cache`
  and `$env:TEMP`; subagent IPC requires free disk space to write task files.
- **Prisma resolves `sslcert` relative to `schema.prisma`, not the working
  directory.** A CA file sitting in the project root is simply not found, and
  the error is the misleading `Can't reach database server` rather than
  anything about certificates. Keep the CA next to the schema and pass the bare
  filename: `?sslaccept=strict&sslcert=aiven-ca.pem`. Without the right cert
  the failure is `P1011 ... terminated in a root certificate which is not
  trusted`. Never "fix" this by disabling verification.
- **Aiven's free tier powers off an idle service.** No published threshold, and
  a notice arrives first, but a demo nobody has opened for a while can be
  asleep when a client finally clicks the link. Keep real traffic on it.

---

## State you should not have to rediscover

- Staging: https://radiant-charcoal-camel.bytemartbd.com/ — **never** share the
  `*.cpanel.site` URL; browsers get a "428 Technical Domain" interstitial.
- The staging database password was rotated on 2026-10-26 and `DATABASE_URL`
  points at `127.0.0.1`.
- **Pending for the cPanel staging host only:** the `add_password_reset_token`
  migration and a `npm run db:seed` re-run. Until both land there, password
  reset does not work on that host. **Both are already applied on Aiven.**
- **The demo lives on Vercel** (https://funbees-english-lms.vercel.app, Hobby,
  function region Mumbai `bom1`). Its database is **MySQL on the owner's cPanel
  host** — database and user both `bytemart_funbees_stg`, reached at
  `103.161.46.28:3306` through cPanel Remote MySQL (host `%`, because Vercel's IPs
  are not fixed). Both migrations are applied and the seed read back independently:
  24 tables, 5 users, 3 courses, 19 modules, 76 lessons, 1 enrollment. Credentials
  live in `.env.cpanel-demo` (git-ignored). The cPanel *Node app* is gone — only
  that MySQL database remains on the host. See `order-010`.
- **Aiven was tried first and abandoned.** Its free MySQL powered itself off when
  idle and its hostname vanished from DNS. The `prisma/aiven-ca.pem`,
  `sslcert` resolver in `src/lib/prisma.ts` and `outputFileTracingIncludes` in
  `next.config.ts` date from that and are now unused but harmless.
- **The cPanel host's MySQL certificate is self-signed** (`CN=MariaDB Server`), so
  verified TLS from Prisma fails with a hostname mismatch. The demo connects with
  no TLS parameter; accepted by the owner because the data is seed data only.
- **`/api/health` is the truth about the demo**: it returns 503 when the database is
  unreachable. `src/lib/courses.ts` falls back to demo courses on any error, so a
  populated catalogue proves nothing — count modules (6 for spoken-english, not 2).
- Payments are entirely simulated — three adapters with no network calls. This
  is the launch blocker and it is deferred by the owner, not forgotten.
- **Database backup, restore, and rollback rehearsal are proven live on staging.**
  `scripts/backup-db.sh`, `scripts/restore-db.sh`, and `scripts/rehearse-rollback.sh`
  exist and have been executed against live staging (verifying exact row counts:
  5 users, 3 courses, 19 modules, 76 lessons, 1 enrollment). To rehearse recovery
  on the host at any time: `bash scripts/rehearse-rollback.sh`.
