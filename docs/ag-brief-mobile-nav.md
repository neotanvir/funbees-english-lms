# AG Brief — Mobile Navigation (P1)

**For:** AG (Technical Lead / QA) with ZCode writing the code
**Repo:** `funbees-english-lms`, branch `main`
**Start from:** `4dcc75c` — **run `git pull` first.** Three commits landed after
`60b9cb4` and are easy to miss.
**Staging:** https://radiant-charcoal-camel.bytemartbd.com/ (build `Z6RGe-CNyROqD2KZ7-UnE`)

---

## 1. The problem

`src/components/navbar.tsx:30`:

```jsx
<nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 sm:flex">
```

Below the `sm` breakpoint (640px) the entire navigation disappears and **nothing
replaces it**. There is no hamburger, no drawer, no overflow menu. On a phone the
only way off the homepage is the hero call-to-action.

Five destinations are affected: Home, Courses, Blog, About Us, Contact.

This platform is built for learners in Bangladesh, where most traffic arrives on
a phone. As it stands the majority of visitors cannot reach the catalog from the
header, which makes this the highest-impact user-visible defect open right now.

---

## 2. The constraint that will bite you first

**`src/components/navbar.tsx` is an async Server Component.** It imports
`getCurrentUser` from `@/lib/auth/server`, which reads cookies, and it uses the
result to decide between "Sign In / Get Started" and the role-aware Dashboard
button.

A hamburger needs open/closed state, so the obvious move is to add
`"use client"` to the top of `navbar.tsx`. **Do not.** That makes the whole
component client-side, `getCurrentUser()` cannot run there, and the auth-aware
header breaks.

Do this instead:

- `navbar.tsx` stays a Server Component and keeps doing the `getCurrentUser()`
  call exactly as it does now.
- Add a small client component, for example `src/components/mobile-nav.tsx`,
  marked `"use client"`, that owns only the open/closed state and the drawer.
- The server component passes it what it needs as plain props — the link list
  and the already-resolved user (or just the derived `dashboardHref` and display
  name). No auth logic moves into the client.

`src/components/admin-console-client.tsx` is the existing example of this split
in the codebase; follow that shape.

---

## 3. Scope

### 3.1 Public navbar — `src/components/navbar.tsx`

- Below `sm`, show a hamburger button in place of the hidden `<nav>`.
- Opening it reveals all five links plus the auth actions (Sign In / Get Started,
  or Dashboard when signed in). A signed-in user must not lose the Dashboard
  entry on mobile.
- The header is `sticky top-0 z-40`; the drawer and any backdrop must sit above
  it, and the page behind must not scroll while the drawer is open.
- Close on: link tap, backdrop tap, Escape, and route change. A drawer that
  stays open after navigation is the usual bug here.

### 3.2 Dashboard header — `src/components/dashboard-header.tsx`

Two elements are hidden on small screens:

| Line | Hidden |
| --- | --- |
| 21 | the brand name |
| 34 | the signed-in user block |

Decide deliberately rather than by default. The brand name can stay hidden if
space is tight, but a student on a phone currently cannot see which account they
are in or reach a sign-out. Fix that; the brand wordmark is optional.

### 3.3 Audit the rest at 375px

Walk these on a 375px viewport and report anything that overflows, overlaps, or
cannot be tapped: `/`, `/courses`, `/courses/[slug]`, `/blog`, `/blog/[slug]`,
`/auth/login`, `/auth/register`, `/checkout/[courseId]`, `/student`,
`/instructor`, `/admin`.

Fix what is clearly broken. For anything that needs a redesign rather than a
fix, write it down instead of improvising — that is a separate task.

---

## 4. Quality bar

- Tap targets at least 44x44px. The current header links are `text-xs`, which is
  fine to read but too small to tap reliably.
- No horizontal scroll at 375px on any page in §3.3.
- Keyboard: the hamburger is a real `<button>`, reachable by Tab, operable by
  Enter and Space, with `aria-expanded` and `aria-controls`. While the drawer is
  open, focus stays inside it and Escape closes it and returns focus to the
  button.
- The drawer is navigation, so it belongs in a `<nav>` with an accessible name.
- Nothing may shift or flash on first paint. The server component already knows
  whether the user is signed in, so render the correct state directly rather than
  resolving it on the client after mount.
- No new dependency for this. A drawer is a div, a state boolean and a CSS
  transition; do not pull in a UI library.

---

## 5. Constraints that have already broken this project

Full list in `docs/handover-to-ag.md` §7. The ones that apply here:

1. **Never `next/image`.** `next.config.ts` has no `images.remotePatterns` and
   nothing in `src/` imports it; a remote URL fails the build. Use `<img>`.
2. **`src/app/layout.tsx` renders only `{children}`.** Every page mounts its own
   chrome. If you create a shared header wrapper, every page must still get one.
3. **Keep pages server components**; put interactivity in a client component
   underneath, as described in §2.
4. **Never `Compress-Archive`** when packaging, and keep `.ps1` string literals
   ASCII.

---

## 6. Definition of done

```bash
npm run lint              # zero warnings
npx tsc --noEmit          # clean
npm run build             # succeeds
npm run test:security     # 44/44
npm run test:auth
npm run test:phase1
npm run test:phase2       # expect [db] database reachable
npm run test:phase3       # expect [db] database reachable
```

All five suites exit 0 with zero `[FAIL]` lines. If phase2/phase3 print
`database unreachable`, the run proved only the fail-closed branches — fix the
connection and run again before reporting.

Then check by hand at 375px, signed out **and** signed in, that every link in
the drawer works and the Dashboard entry appears for a signed-in user.

---

## 7. Deployment

**Do not deploy.** Commit and push; deployment is approved separately and runs
through `npm run package:cpanel` plus `scripts/deploy-cpanel.sh`, never a build
on the server. The host is currently running near capacity, and a server-side
build would be felt by the other four sites on that account.

---

## 8. Reporting

Send command output, not a summary. Name anything that did not run. If part of
§3.3 is unfixed, say which and why.

**Never record a verdict on ZCode's behalf.** A review is valid only when ZCode
writes it, in the ZCode Review section of `AG_REPORT.md`.
