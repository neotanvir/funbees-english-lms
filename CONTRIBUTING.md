# Development workflow

- Work on a feature branch for significant changes.
- Review all changes before merging to `main`.
- Run type-checking, lint, automated tests and production build before merging.
- Keep Prisma schema changes paired with migrations.
- Test migrations against a disposable MySQL database before production.
- Never commit secrets, user data, payment credentials, SQL dumps or production backups.
- Never reuse another project's database or payment credentials.
- Do not claim a feature or deployment is complete until it has been tested and the evidence is recorded.
