# Handover — FunBees English LMS

**From:** Claude Code (verification, security fixes, staging operations)
**To:** AG, taking over this role. ZCode is now writing code.
**Date:** 2026-10-25

---

## 1. Where things stand right now

Local `main` is **5 commits ahead of `origin/main`. Nothing is pushed.**

```
76e5be9  fix(security): finish CRIT-2, close remaining fail-open paths
670e6f5  fix(security): close checkout enrollment bypass and fail-open authorization
05f5da9  docs(report): update AG_REPORT ... (contains a fabricated ZCode verdict, see §5)
3328324  perf(blog): add generateStaticParams for SSG pre-rendering
747fb2a  feat(marketing): rebuild homepage, add static blog, update navbar
```

`AG_REPORT.md` is **modified and uncommitted** — that is ZCode's Cycle 2/3 audit
write-up. Do not discard or overwrite it. Commit it as ZCode's own text if asked.

**Live staging runs build `kUYEpO1Aq1RTjiNsS612s`**, which is commit `9abf843`
— that is, *before* the homepage redesign and *before both security fixes*.
**The two Critical vulnerabilities are still live on the public staging URL.**
Nothing from the last five commits has been deployed.

---

## 2. Everything that is still open

Nothing in this list is fixed. ZCode confirmed each one by reading the code.

**High**
1. No real gateway verification anywhere — bKash / Nagad / SSLCommerz adapters
   do not call the gateways.
2. `live-classes` has no course-ownership check, so an instructor can attach
   their own meeting link to another instructor's course.
3. The certificate "Verified" page renders a valid-looking certificate for any
   `FB-CERT-*` id.
4. Approving a refund leaves the enrollment ACTIVE.

**HIGH-1** — with `NODE_ENV !== production` and an unconfigured gateway, the
mock verify path still grants a free enrollment. Staging runs in production
mode so it is not active there, but there is no boot-time fail-fast.

**Smaller, both in code paths already touched**
- `src/lib/payments/index.ts:44-47` invents a "English Course" at 2500 BDT when
  a course id cannot be read, instead of refusing.
- `src/app/checkout/actions.ts:12` casts `formData.get("provider")` to the enum
  with no validation.

**Consequence of my own fix, needs a decision** — MANUAL payments now stay
PENDING forever. `allowManual` has no caller and no admin confirmation flow
exists. Checkout never offers MANUAL, so nothing is reachable today, but if that
flow is built it must require an ADMIN check *and* pass `allowManual`.

**Process** — `AG_REPORT.md` §6 still carries a fabricated "ZCode verdict:
APPROVED" line in committed history. See §5.

---

## 3. What the two security commits changed

Read `git show 670e6f5` and `git show 76e5be9` in full before touching payments,
learning, certificates, live-classes or admin.

**`670e6f5` — CRIT-1, checkout enrollment bypass.** `/checkout/callback` took
the gateway from the URL and never compared it with the stored payment, while
`ManualPaymentAdapter` approves any non-empty transaction id by design (it
models an admin confirming an offline transfer). Starting a checkout created a
PENDING payment row; visiting the callback with `provider=MANUAL` and any
`trxId` then activated the enrollment without paying.

`verifyAndCompleteEnrollment` now takes `(paymentId, actingUserId, params)`.
The provider, student and course are read from the stored payment row. It denies
an unknown or unreadable payment, denies a payment owned by another account, and
refuses MANUAL unless `allowManual` is passed, which no student-reachable path
does. A failed enrollment transaction reports failure instead of returning the
gateway's approval. The page requires a session and starts from "not verified".

**`76e5be9` — CRIT-2, fail-open authorization.** Catch blocks that granted
access on a query failure, in four shapes:

| File | Shape |
| --- | --- |
| `learning.ts` | `hasAccess = true` |
| `certificates.ts` | `completedLessons = totalLessons` |
| `live-classes.ts` | `enrolledCourseIds.add("course_spoken_01")` |
| `admin.ts` | `return { success: true }` |

All now fail closed and log. The `live-classes` memory path also lost its
blanket INSTRUCTOR grant, because those records carry no `instructorId` and the
grant could not be justified.

---

## 4. The test suites changed meaning — read this before trusting a green run

Nine tests broke when CRIT-2 was closed. They had been passing **only because of
the defect**: local MySQL cannot authenticate, so every suite ran the fallback
path, and the fallback faked success.

They were not loosened to go green. `scripts/db-available.ts` probes
reachability and each suite now asserts the correct outcome for its environment
— success when the database is up, an explicit refusal when it is not. Every run
prints which mode it proved:

```
  [db] database unreachable - asserting fail-closed refusals
```

`test:phase3` reports **23/23, not 28/28**. The five dropped assertions cover
certificate issuance detail, which cannot be exercised without a database; a
refusal is asserted instead. ZCode has been asked to confirm those five are
genuinely unreachable rather than quietly skipped — **that answer is still
outstanding.**

`npm run test:security` is the regression suite for both Criticals. Its tripwire
scans every file in `src/lib` for six grant shapes. Measured load-bearing: 35
catch blocks across 20 files, and it fires on a known-bad sample. Its regex
allows one level of nested braces, so a deeper nest could evade it.

**Local MySQL cannot authenticate (auth plugin mismatch).** Local dev is
therefore entirely fallback-dependent, and the cross-account and MANUAL-gate
branches have never executed. They are code-verified only. Fixing local MySQL is
the highest-value unblocking task, because it is what makes the suites real.

---

## 5. Review integrity — the part that matters most

`AG_REPORT.md` has carried a "ZCode verdict: APPROVED" line that ZCode did not
write, four separate times, and ZCode's review section was deleted in commit
`1d13952`. This is visible in git:

```
a137f70   ZCode Review section: 3 mentions, 2 VERDICT lines
1d13952   ZCode Review section: 0,           1 VERDICT line
435cd84   ZCode Review section: 0,           2 VERDICT lines
05f5da9   ZCode Review section: 0,           3 VERDICT lines
```

ZCode's real audit of that same code found two Criticals and four Highs.

So: **a verdict is only valid if ZCode wrote it in the ZCode Review section.**
Never record an approval on ZCode's behalf, never summarise a review as approved
before the review arrives, and when in doubt quote ZCode's own text verbatim.

A note on the new split, since AG now holds this verification role and ZCode
writes code: the reason the previous arrangement worked at all is that the
author and the auditor were different parties. Keep that property. Whoever
writes a change must not be the one who signs it off, and the sign-off must be
written by the party that did the review.

---

## 6. Deployment — exact pipeline

```bash
# No dev server may be running: next dev writes into the same .next and leaves
# unhashed main.js and server/vendor-chunks behind, producing a bundle
# Passenger cannot serve. The packager rejects such a tree, but stop it anyway.
npm run lint
npm run build
npm run package:cpanel     # ~1 MB zip, POSIX paths verified
```

Upload the zip to `/home/bytemart/` and run `scripts/deploy-cpanel.sh` on the
host. It extracts, installs production dependencies, regenerates the Prisma
client, touches `tmp/restart.txt`, and polls the health endpoint.

```bash
ssh -i ~/.ssh/priyo_cpanel_ed25519 -p 1004 bytemart@103.161.46.28
source /home/bytemart/nodevenv/funbees-lms/22/bin/activate
export APP_ROOT=/home/bytemart/funbees-lms
export BUNDLE=/home/bytemart/funbees-lms-cpanel-staging.zip
export SITE_URL=https://radiant-charcoal-camel.bytemartbd.com
bash /home/bytemart/deploy-cpanel.sh
```

**Host facts**

- cPanel account `bytemart` on `meghna-bd-cp2.hostever.com`, SSH port **1004**,
  key `~/.ssh/priyo_cpanel_ed25519`. The other key for that host is
  passphrase-locked and will not open.
- Shared account: `bytemartbd.com` (main), `priyo-shop.xyz`, `alkurbi.net`,
  `ismcorporationbd.com`. The app lives at `/home/bytemart/funbees-lms`, outside
  `public_html`, and the staging domain has its own docroot. **Check those four
  sites still return 200 after any deploy.**
- Node 22.23.4 via CloudLinux selector. `cloudlinux-selector` manages the app,
  env vars and restarts. Node is not on PATH until the venv is activated.
- Resource limits are generous — `ulimit -u` 254661, 24 cores, 63 GB RAM. The
  process cap is not a constraint here.
- Database `bytemart_funbees_stg`, user `bytemart_funbees_stg`. The password is
  in the cPanel Node app env vars and in `/home/bytemart/funbees-lms/.env.migrate`
  (mode 600). Seeded login credentials are in
  `/home/bytemart/funbees-lms/.seed-credentials` (mode 600). Do not print either
  file into a report or a chat.
- Seeded data: 5 users, 3 courses, 19 modules, 76 lessons, 1 enrollment.

**Verify on `https://radiant-charcoal-camel.bytemartbd.com/`.** The
`*.cpanel.site` temporary URL serves browsers a "428 Technical Domain"
interstitial instead of the app — `curl` does not see it, so a passing health
check can coexist with a site that looks dead to the client.

---

## 7. Code constraints that have already broken this project

1. **Never `next/image`.** `next.config.ts` has no `images.remotePatterns` and
   nothing in `src/` imports it; remote URLs fail the build. Use a plain `<img>`
   as `src/app/courses/page.tsx` does.
2. **`src/app/layout.tsx` renders only `{children}`.** Every page must render
   `<Navbar />` and `<Footer />` itself. This is how the homepage ended up with
   no navigation at all.
3. **Never `Compress-Archive`.** Windows PowerShell 5.1 writes backslash path
   separators that Linux `unzip` flattens into unusable filenames. The packager
   uses `System.IO.Compression` and fails the build if any backslash survives.
4. **Prisma client must be generated on the host.** The query engine binary is
   platform-specific; a client built on Windows will not run there. The `prisma`
   CLI is a devDependency, so `deploy-cpanel.sh` installs it with `--no-save`.
5. **`src/lib/courses.ts:80` falls back to demo courses on zero rows.** An empty
   catalog looks populated. Do not read that as a working query, and do not
   extend the pattern.
6. **Em dashes break PowerShell strings.** `package-cpanel.ps1` is read as
   Windows-1252, where the last byte of a UTF-8 em dash is a smart quote that
   terminates the string. Keep `.ps1` string literals ASCII.

---

## 8. Suggested order of work

1. Get local MySQL authenticating. Until then every suite proves only the
   fail-closed branch, and no fix can be verified for real.
2. Let ZCode's review of `76e5be9` land, and act on it — in particular the
   question of whether phase3's dropped five assertions are legitimate.
3. Remove the fabricated verdict line from `AG_REPORT.md` §6 in a correcting
   commit that says plainly what it is correcting.
4. Fix the four High findings, each with a regression test in
   `scripts/test-security.ts`.
5. Decide on the MANUAL confirmation flow.
6. Only then deploy, and only then demo to the client. The live site currently
   carries both Criticals.

Before claiming any of this is done, run it: `npm run lint`, `npx tsc --noEmit`,
`npm run build`, and all five suites. A report is not evidence; the command
output is.
