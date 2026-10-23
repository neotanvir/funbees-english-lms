# FunBees English LMS

A multi-instructor Learning Management System for FunBees English.

## Planned stack

- Next.js App Router + TypeScript
- MySQL database
- Prisma ORM + Prisma Migrate
- cPanel Node.js Application / Passenger deployment

## Planned capabilities

- Public course catalogue, course detail pages, search and SEO
- Student, instructor and administrator accounts with server-side authorization
- Courses, sections/modules, lessons, recorded video and downloadable materials
- Verified Bangladesh-friendly online payments and enrollment
- Student dashboard, learning progress and order history
- Instructor-managed live-class schedule and protected meeting links
- Quizzes, MCQs, timed assessments, automated grading and results
- Student questions, instructor replies, announcements and notifications

## Development principles

- Keep this repository and its database separate from Priyo-Shop and Bitoron.
- Never commit `.env`, credentials, payment secrets, production data or database dumps.
- Do not grant course access based only on a frontend payment-success message.
- Use Prisma migrations, test against a disposable database first, and back up production before schema changes.
- Validate authentication and authorization on the server for every protected operation.
- Deploy to cPanel/Passenger only after checks pass and with a documented rollback plan.

## Project status

Foundation planning. Features listed above are planned and are not yet implemented.
