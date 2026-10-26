# FunBees English LMS — Architecture

## Initial decisions

- **Brand:** FunBees English
- **Product:** Multi-instructor LMS
- **Framework:** Next.js App Router + TypeScript
- **Database:** MySQL
- **ORM/migrations:** Prisma ORM + Prisma Migrate
- **Hosting target:** cPanel Node.js Application with Passenger
- **Repository:** Private GitHub repository, separate from Priyo-Shop and Bitoron

## Application areas

- Public: home, catalogue, course detail, search and SEO pages
- Identity: student, instructor and administrator roles
- Learning: courses, modules, lessons, protected learning assets and progress
- Commerce: orders, payment attempts, provider verification, refunds and enrollments
- Live learning: scheduled classes and protected meeting details
- Assessment: quizzes, questions, attempts, grading and results
- Communication: Q&A, announcements and notifications
- Operations: audit trail, admin tools, configuration and health checks

## Security boundaries

- Authorization is enforced on the server for every protected route, server action and data-access operation.
- Paid enrollment is granted only after server-side verification of a payment notification or an independently verified provider transaction.
- Webhook handling must be idempotent and payment references must be unique.
- Meeting URLs and learning assets are returned only after enrollment/role checks.
- Secrets stay in environment configuration; never commit real environment files or database dumps.
- Keep the LMS database and credentials separate from all other projects.

## Database approach

Prisma schema is the source of truth for models. Every schema change is reviewed and committed as a migration. Test migrations and seeds against a disposable MySQL database before production. Production migrations use `npx prisma migrate deploy` only after backup and deployment checks.

Planned core entities include users, sessions, courses, course sections, lessons, course assets, enrollments, orders, payments, payment events, live classes, lesson progress, quizzes, questions, assessment attempts, student questions, announcements and notifications. Exact relations and constraints are to be designed before initial schema migration.

## cPanel / Passenger constraints

Deployment must account for the hosting provider's Node.js version, Passenger startup configuration, process/thread limits, available memory and whether SSH/Terminal and Prisma commands are available. A host-specific deployment document will be written and tested before launch.

## Status

Built and deployed to staging. 22 Prisma models, 24 routes, ~11,200 lines of
application code, 7 verification suites. All application areas above exist and
are exercised; live at the staging URL in `docs/deployment-cpanel.md`.

Two of the security boundaries above are **not yet met**, and both are on the
plan in `docs/project-status.md`:

- *"Paid enrollment is granted only after server-side verification"* — the three
  gateway adapters contain no network calls. Every payment is simulated, so
  nothing is verified against a provider. This is the launch blocker.
- *"Webhook handling must be idempotent"* — there are no webhooks yet.

The remaining boundaries — server-side authorization on every protected route,
enrollment-gated meeting URLs and assets, secrets in environment configuration,
and an LMS database isolated from other projects — are implemented and were
audited. That audit found and closed two Critical defects, so treat this section
as load-bearing rather than aspirational.

Current progress and the plan to launch: `docs/project-status.md`.
