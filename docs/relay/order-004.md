# Order 004 — Phase B: Make the Account Real

**To:** AG, with ZCode
**Follows:** order-003 (finish and report that first)
**Plan context:** `docs/project-status.md` §4, Phase B

---

## Why this comes before payments

Nothing in this application sends email. The consequence that matters is not the
missing receipt — it is that **there is no password reset anywhere in the app**.
A learner who forgets their password is locked out permanently, and support has
no self-service path to offer them.

Turning on payments before this would mean taking money from people we cannot
email and cannot let back into their own account. So email first.

---

## Decisions already made — do not re-litigate these

**Transport: cPanel's local SMTP.** The host has 10 mailboxes,
`/usr/sbin/sendmail`, and port 25 open on localhost. That is enough and needs no
external account. Use `nodemailer` against `127.0.0.1:25`.

Put every mail setting behind environment variables — host, port, from-address,
and a `MAIL_TRANSPORT` switch. Deliverability from shared hosting is mediocre,
and we will likely move to a real provider before launch; that move must be a
config change, not a rewrite. **Never use `localhost`** in any host value: it
resolves to `::1` here and nothing listens there. `docs/deployment-cpanel.md`
§6.6 has the story.

**Reset tokens go in the database.** A signed stateless token cannot be revoked
once used, and a password reset link must be single use. Add a Prisma model
storing a **hash** of the token — never the token itself — with the user id, an
expiry, and a used-at timestamp.

**On a successful reset, increment `tokenVersion`.** The field already exists
for exactly this. Resetting a password must sign out every existing session,
because the common reason for a reset is that someone else has the old one.

**Email verification: send it, record it, but do not gate on it yet.** Blocking
unverified users would lock out the seeded demo accounts and break the
walkthrough. Either make `emailVerified` mean something real, or remove it — but
a column that implies a guarantee the system never checks is worse than either.

---

## The work

### 1. Mail layer

`src/lib/mail.ts` or similar: one place that sends, with templates kept apart
from transport. Plain-text alongside HTML. Failures log and surface to the
caller — a send that silently swallows its error is a fail-open by another name,
and this codebase has shipped enough of those.

### 2. Forgot password

- `/auth/forgot-password`: an email field and nothing else.
- **The response must be identical whether or not the account exists.** Same
  wording, same status, same timing as far as you reasonably can. Revealing
  which addresses are registered is the classic leak in this flow, and the
  checkout path already had an enumeration issue that ZCode caught.
- Rate limit per address and per IP. Without it this endpoint is a free way to
  mail-bomb anyone, from our domain, which is also how a sending reputation dies.
- Token: cryptographically random, hashed at rest, expiring in about an hour.

### 3. Reset password

- `/auth/reset-password?token=…`: validate, enforce single use, apply the
  existing password rules from `src/lib/auth/password.ts`, bump `tokenVersion`,
  invalidate the token, and send a confirmation email saying the password
  changed and what to do if it was not them.
- An invalid, expired or already-used token gets the same neutral message. Do
  not explain which of the three it was.

### 4. Purchase receipt

Send on **verified** enrollment, from the same place the enrollment is
activated, so a receipt can never be sent for a payment that did not complete.
Include course, amount, currency, transaction reference and date.

The payment path is still mock, so say plainly in the receipt that this is a
demonstration transaction while `isMockDemo` is true. A realistic-looking
receipt for money that never moved is the kind of document that causes real
trouble later.

### 5. Signup verification mail

Send on registration, mark `emailVerified` when the link is followed. Do not
block login on it in this cycle.

---

## Constraints

- The migration **must not be applied to the staging database.** Create it,
  commit it, and report that it is pending. A `npm run db:seed` re-run is also
  still pending. I apply both with the next deployment.
- Add `nodemailer` and its types as real dependencies, and check that
  `npm install --omit=dev` on the host still gets what it needs — the deploy
  installs production dependencies only.
- Never log a token, a password, or a full reset URL.
- Standing rules unchanged: fail closed, never deploy, never write a verdict on
  ZCode's behalf, command output rather than summaries.

## Definition of done

The eight checks from `docs/ag-work-order.md` §3, plus a regression test in
`scripts/test-security.ts` covering, at minimum:

- a used token cannot be reused;
- an expired token is rejected;
- `tokenVersion` increments on reset;
- forgot-password returns the same response for a known and an unknown address.

Then walk it end to end against the seeded database: request a reset for
`student@funbees.test`, follow the link, set a new password, confirm the old
session is dead and the new password works. Report what actually happened,
without putting the token or the password in the report.

## ZCode

Audit this one adversarially. It is an unauthenticated endpoint that sends mail
and can change a password — the highest-value target in the application after
payments. Pay particular attention to enumeration, token reuse, timing, rate
limiting, and whether a failed send can leave a token valid.

---

When done: push the code, then `docs/relay/report-004.md` last in its own
commit, then wait for order 005 the usual way.
