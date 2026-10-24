# AG Brief — Homepage Redesign, Navigation & Blog Section

**For:** AG (Lead Software Architect & Development Agent)
**Reviewer afterwards:** ZCode (independent security & architecture audit)
**Repo:** `funbees-english-lms`, branch `main` (currently at `9abf843`)
**Live staging:** https://radiant-charcoal-camel.bytemartbd.com/

---

## 1. Goal

The homepage is still the Phase 0 developer scaffold. It reads like internal
engineering notes, not like a course-selling site a prospective student would
land on. Rebuild it as a professional course marketing page, add a Home link to
the menubar, and add a blog section with several placeholder articles.

This is a presentation-layer task. Nothing about auth, payments, the database
schema, or the deployment pipeline changes.

---

## 2. Scope

### 2.1 Add Home to the menubar
`src/components/navbar.tsx` currently lists **Courses, About Us, Contact**. Add
**Home** as the first item (`/`) and **Blog** (`/blog`) after Courses. Final
order: Home, Courses, Blog, About Us, Contact.

Note the nav is `hidden … sm:flex`, so it disappears entirely below the `sm`
breakpoint and there is no mobile menu. Adding a mobile disclosure is welcome
but optional; if you skip it, do not make the desktop nav worse.

### 2.2 Redesign the homepage
`src/app/page.tsx`. It already uses the shared `<Navbar />` and `<Footer />` —
keep that. Replace the body content.

**Remove every one of these** (this is the "remove technical terms" requirement):

| Where | Text to remove |
| --- | --- |
| Hero badge | `Phase 0: Next.js + TypeScript + Prisma MySQL Foundation` |
| Hero paragraph | `…scalable, multi-instructor LMS platform with server-verified Bangladesh payment processing, role-based security, and cPanel Phusion Passenger compatibility.` |
| Feature cards | `Role-Based Security & Payments`, and the card copy naming RBAC, audit logging, bKash / Nagad / SSLCommerz |
| Whole section | `System Architecture & Deployment Notes` — the dark panel with Framework / Database & ORM / cPanel Strategy / Security Boundary tiles |

No visitor-facing string anywhere on the homepage may mention Next.js, Prisma,
MySQL, ORM, Passenger, cPanel, RBAC, API, deployment, or a phase number.

**Suggested sections** for the new homepage (adjust freely, this is direction
not a specification):

1. Hero — headline, one-paragraph subhead, primary CTA to `/courses`, secondary
   CTA to `/auth/register`, supporting image.
2. Featured courses — pull the three real published courses from the database
   via the existing `getPublishedCourses()` in `src/lib/courses.ts`. Do not
   hardcode course cards; the catalog is already database-backed and the
   homepage should stay consistent with it.
3. Why learn with us — three or four benefit cards written for students
   (speaking confidence, exam results, flexible schedule, certificates).
4. How it works — a simple three-step path: choose a course, learn, get certified.
5. Instructor highlights — the three seeded instructors are real rows with
   `Profile.headline` set; use them rather than inventing names.
6. Testimonials — placeholder, clearly generic.
7. Latest from the blog — three most recent posts linking into `/blog`.
8. Closing CTA band.

### 2.3 Blog section
Add `/blog` (listing) and `/blog/[slug]` (article). Populate with **six to eight**
placeholder posts.

**Store the posts as a static module, `src/lib/blog.ts` — do not add a Prisma
model or a migration.** The content is placeholder, nobody edits it from an
admin screen yet, and a schema change would drag in a migration plus a host-side
`prisma migrate deploy` for no benefit. Shape each post roughly as:

```ts
export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  body: string[];      // paragraphs
  category: string;
  author: string;
  publishedAt: string; // ISO date
  readMinutes: number;
  coverImageUrl: string;
}
```

Expose `getAllPosts()` and `getPostBySlug(slug)` so a later move to the database
only swaps the implementation. `/blog/[slug]` must call `notFound()` for an
unknown slug.

Add a **Blog** link to the footer's COMPANY column in `src/components/footer.tsx`
(it currently has About Us, Contact, Teach on FunBees).

### 2.4 Copy and images
- **Lorem ipsum is approved for paragraph body text.** But write **headings,
  nav labels, buttons, card titles and blog post titles in real plain English** —
  a page whose headings read "Lorem ipsum dolor sit amet" looks broken, not
  professional, which defeats the stated goal.
- Blog article bodies are the right place for the bulk of the lorem ipsum.
- Use placeholder photography from Unsplash, matching the URL style already used
  for course thumbnails in `src/lib/courses.ts`:
  `https://images.unsplash.com/photo-<id>?w=800&q=80`. Pick classroom, study,
  conversation and workspace imagery. Every image needs meaningful `alt` text.

---

## 3. Hard constraints

These are things that have already broken this project. Read them before writing code.

1. **Use a plain `<img>` tag, never `next/image`.** `next.config.ts` has no
   `images.remotePatterns`, and no file in `src/` imports `next/image`. The
   existing course thumbnails use a bare `<img>` (`src/app/courses/page.tsx:70`).
   Introducing `next/image` with a remote Unsplash URL **fails the build** with
   "hostname is not configured under images". If you genuinely want
   `next/image`, you must add `remotePatterns` for `images.unsplash.com` to
   `next.config.ts` in the same change — otherwise stay with `<img>`.

2. **`src/app/layout.tsx` renders only `{children}`.** There is no shared chrome.
   Every new page — `/blog` and `/blog/[slug]` included — must render
   `<Navbar />` and `<Footer />` itself. Forgetting this is exactly how the
   homepage ended up with no navigation.

3. **Do not touch `prisma/schema.prisma`.** No new models, no migration.

4. **Keep the homepage a server component.** It is `export default async function
   HomePage()` because `<Navbar />` reads cookies to choose between "Sign In" and
   "Dashboard". Pulling featured courses from the database keeps it async, which
   is fine. Do not add `"use client"` to the page; put any interactivity in a
   small client component underneath it.

5. **`src/lib/courses.ts:80` has a zero-row fallback.** If the course query
   returns an empty array, `FALLBACK_DEMO_COURSES` is served instead. So an empty
   catalog looks populated. Do not mistake that for a working query, and do not
   extend the fallback pattern to the blog.

6. **Never run `next dev` while building or packaging a release.** A dev server
   writes into the same `.next` and leaves unhashed `main.js` and
   `server/vendor-chunks/` behind, producing a bundle Passenger cannot serve.
   `scripts/package-cpanel.ps1` now rejects such a tree, but stop the dev server
   first rather than relying on the guard.

---

## 4. Acceptance criteria

- `npm run lint` passes with zero warnings.
- `npm run build` succeeds, and `/blog` plus `/blog/[slug]` appear in the route table.
- Navbar on **every** page shows Home, Courses, Blog, About Us, Contact, and each
  link resolves to a 200.
- Homepage contains none of the technical strings listed in §2.2. Verify with a
  grep over the rendered HTML, not just by eye.
- Featured courses on the homepage match what `/courses` shows (same three
  seeded courses, same instructor names).
- `/blog` lists every post; each post page renders; an unknown slug returns 404.
- Every image has non-empty `alt` text.
- Page is usable at 375px width — no horizontal scroll.

---

## 5. Build, deploy, verify

```bash
# with no dev server running
npm run lint
npm run build
npm run package:cpanel        # produces funbees-lms-cpanel-staging.zip (~1 MB)
```

Upload the bundle to `/home/bytemart/` on the cPanel host and run
`scripts/deploy-cpanel.sh` there. The script extracts, installs production
dependencies, regenerates the Prisma client, touches `tmp/restart.txt` and polls
the health endpoint.

Details that bite people: the Prisma client **must** be generated on the host
because the query-engine binary is platform-specific; `Compress-Archive` must
never be used to build the zip because Windows PowerShell 5.1 writes backslash
path separators that Linux `unzip` flattens into unusable filenames; and verify
on **`radiant-charcoal-camel.bytemartbd.com`**, not the `*.cpanel.site`
temporary URL, which serves browsers a "428 Technical Domain" interstitial
instead of the app. Full background is in `docs/deployment-cpanel.md` §6.

---

## 6. Out of scope

Auth, payments, checkout, the learning player, quizzes, live classes, admin
moderation, certificates, the database schema, and the deployment scripts. If
something in those areas looks wrong, report it — do not fix it in this change.

---

## 7. Hand-off

Commit to `main` with a message explaining *why*, not just what. Then pass the
diff to **ZCode** for an independent security and architecture audit, as in
Phase 3. ZCode should pay particular attention to the blog route: placeholder
copy rendered through `dangerouslySetInnerHTML` would be an avoidable XSS
surface, so blog bodies must be rendered as plain text nodes.
