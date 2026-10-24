# AG Brief — Complete the Student and Instructor Dashboards

**For:** AG, with ZCode writing code and AG verifying (per `docs/handover-to-ag.md`)
**Repo:** `funbees-english-lms`, branch `main`, currently at `5728636`
**Staging:** https://radiant-charcoal-camel.bytemartbd.com/ — build `-9UWC786W1qZghXluET-4`

---

## 0. The one hard rule while the owner is away

**Do not deploy to the live site. Not once, for any reason.**

No `npm run package:cpanel` upload, no `scripts/deploy-cpanel.sh`, no SSH into
`bytemart@103.161.46.28`, no `cloudlinux-selector` call, no touching
`tmp/restart.txt`, no change to the staging database. The live site is being
shown to people and must stay exactly as it is until the owner returns and
approves a deploy themselves.

Everything else is yours: write code, refactor, add tests, run the suites,
commit, and push to `origin/main`. You do not need to ask before any of that.

If you believe something on the live site is broken or dangerous, **write it
down in your report and stop** — do not fix it by deploying.

---

## 1. Why this work exists

The admin dashboard is substantially built: `src/app/admin/page.tsx` drives a
489-line `src/components/admin-console-client.tsx` through `src/lib/admin.ts`.

The student and instructor dashboards are not. Each runs a single Prisma query
and then **fills its remaining stat tiles with hardcoded literals**. They look
finished and report nothing.

`src/app/student/page.tsx`

| Line | Tile | Current value |
| --- | --- | --- |
| 76 | Enrolled courses | real — `enrollments.length` |
| 80 | (second tile) | **hardcoded `0`** |
| 84 | (third tile) | **hardcoded `0`** |
| 94 | (fourth tile) | **hardcoded `1`** |
| 106 | "Upcoming Live Interactive Classes" | static prose, no data |

`src/app/instructor/page.tsx`

| Line | Tile | Current value |
| --- | --- | --- |
| 81 | Courses authored | real — `authoredCourses.length` |
| 89 | Total enrollments | real — computed |
| 97 | (third tile) | **hardcoded `0`** |
| 105 | (fourth tile) | computed, verify it is correct |

A hardcoded `1` for a count is worse than an empty state: it is a number a
person will believe. Replace every one of them with real data or remove the tile.

---

## 2. Scope

### 2.1 Student dashboard — `src/app/student/page.tsx`

Make every tile real. The data you need already exists; do not write new Prisma
queries inline where a library function already covers it.

- **Lessons completed** — count `LessonProgress` rows with `isCompleted` for this
  user across their enrolled courses. `src/lib/learning.ts` owns progress.
- **Course progress** — percentage complete per enrolled course, shown on each
  course card in "My Enrolled Courses", not only as a single number.
- **Certificates earned** — `checkCertificateEligibility()` and
  `getCertificateById()` in `src/lib/certificates.ts`. Show earned certificates
  with a link to the verification page, and show eligible-but-unclaimed ones.
- **Upcoming live classes** — `getLiveClassesForUser()` in
  `src/lib/live-classes.ts` returns records already masked by enrollment. Render
  the real list with dates. Remove the static paragraph at line 106.
- **Quiz results** — `src/lib/quizzes.ts` has `submitQuizAttempt`; surface recent
  attempts and scores if the data supports it, otherwise leave the tile out
  rather than inventing one.
- **Continue learning** — a direct link to the student's last incomplete lesson
  is the single most useful thing this page can offer. Add it if the progress
  data makes it cheap.

### 2.2 Instructor dashboard — `src/app/instructor/page.tsx`

- Replace the hardcoded tile at line 97 and verify the computed one at 105.
- **Students enrolled** per course, not only in total.
- **Revenue** from that instructor's own courses. `getAdminTelemetry()` in
  `src/lib/admin.ts` shows how revenue is aggregated — **do not call it from the
  instructor page**, it is admin-scoped. Write an instructor-scoped equivalent
  that filters to courses this instructor owns.
- **Course status** — DRAFT / PENDING_REVIEW / PUBLISHED / REJECTED, with the
  moderation feedback when a course was rejected. An instructor currently has no
  way to see why their course was turned down.
- **Pending questions** — unanswered `DiscussionQuestion` rows on their courses,
  via `src/lib/discussions.ts`.
- **Upcoming live classes** they are teaching.

### 2.3 Admin dashboard — audit only

It is the most complete of the three. Read it, and report anything that is
hardcoded, stale or lying. Do not rebuild it unless you find a real defect.

### 2.4 Shared

`src/components/dashboard-header.tsx` is 58 lines and is correctly used by all
three dashboards instead of the marketing `<Navbar />`. Keep that split — do not
put `<Navbar />` on a dashboard. If the three pages end up repeating the same
stat-tile markup, extract one component rather than copying it a third time.

---

## 3. Security requirements — these are authenticated pages

This project shipped a payment bypass and five fail-open authorization paths in
its first three phases. The same mistakes are available here.

1. **Scope every query by the signed-in user.** A student must never receive
   another student's progress, and an instructor must never receive another
   instructor's revenue, enrollments or questions. Filter in the query, not in
   the template.
2. **`requireUser(...)` with the correct role on every page.** All three
   dashboards already do this; keep it.
3. **Fail closed.** No `catch` block may grant access, fabricate a count, report
   a successful write that did not happen, or synthesise completion. A failed
   query shows an error state or a zero that is labelled as unknown — never an
   optimistic number. `npm run test:security` enforces this across `src/lib`; if
   you add a library function, it is in scope for that tripwire.
4. **Never trust a URL parameter for identity.** The user comes from the session.
5. **No new fail-open fallback.** If you need the page to survive a database
   outage, render an explicit error state. Do not invent data.

---

## 4. Code constraints that have already broken this project

1. **Never `next/image`.** `next.config.ts` has no `images.remotePatterns` and
   nothing in `src/` imports it. Remote URLs fail the build. Use a plain `<img>`.
2. **`src/app/layout.tsx` renders only `{children}`.** Every page mounts its own
   chrome — `<DashboardHeader />` for dashboards, `<Navbar />` + `<Footer />` for
   public pages.
3. **Keep pages server components.** Put interactivity in a small client
   component underneath, the way `admin-console-client.tsx` is used.
4. **Never `Compress-Archive`.** PowerShell 5.1 writes backslash separators that
   Linux `unzip` flattens into unusable filenames.
5. **Keep `.ps1` string literals ASCII.** An em dash inside a PowerShell string
   is read as a smart quote and terminates it.
6. **`src/lib/courses.ts:80` falls back to demo courses on zero rows**, so an
   empty catalog looks populated. Do not extend that pattern anywhere.

---

## 5. Schema changes

Avoid them if you can. If a tile genuinely needs a column that does not exist,
you may add it, but then you must:

- add a migration under `prisma/migrations/`, generated with
  `npx prisma migrate dev --name <something_descriptive>`;
- keep `prisma/seed.cjs` working and idempotent;
- **not** apply anything to the staging database — the owner runs that deploy.

Say clearly in your report that a migration is pending, because deploying it is
a step the owner has to take.

---

## 6. Definition of done

```bash
npm run lint              # zero warnings
npx tsc --noEmit          # clean
npm run build             # succeeds
npm run test:security     # all pass
npm run test:auth
npm run test:phase1
npm run test:phase2
npm run test:phase3
```

Every suite must exit 0 with zero `[FAIL]` lines. phase2 and phase3 print which
mode they proved:

```
  [db] database reachable - asserting success paths
```

If it says `database unreachable`, your run proved only the fail-closed branches
and is not evidence that the dashboards work. Fix the database connection and
run again before reporting.

Add regression tests for anything security-relevant you build — particularly
that an instructor cannot read another instructor's revenue or students.

Also check by eye, at 375px width as well as desktop, that no tile shows a
placeholder number and no section shows invented prose.

---

## 7. Reporting

Report with command output, not a summary. If a check did not run, say so. If
something is incomplete, say that plainly rather than reporting partial success
as success.

**Never record a verdict on ZCode's behalf.** A review is valid only if ZCode
wrote it, in the ZCode Review section of `AG_REPORT.md`. Section 5 of
`docs/handover-to-ag.md` has the git history behind that rule.

When you finish, leave the work committed and pushed, and write down for the
owner: what changed, what is still open, whether a migration is waiting, and the
fact that **nothing has been deployed**.
