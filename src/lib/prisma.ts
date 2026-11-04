import { PrismaClient } from "@prisma/client";
import { existsSync } from "node:fs";
import path from "node:path";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Turn a relative `sslcert=` in DATABASE_URL into an absolute path.
 *
 * Prisma resolves a relative certificate path against the location of
 * schema.prisma. That works from a developer machine, where the schema is on
 * disk. In a serverless bundle the schema path baked in at build time does not
 * exist at runtime, so the certificate is never found, TLS fails, and
 * src/lib/courses.ts quietly serves demo courses instead — a site that looks
 * complete while talking to no database. Resolve the path ourselves against
 * places the file actually is.
 *
 * Exported so /api/health can report which path was used, and say so plainly
 * when none of them exist.
 */
export function resolveDatabaseUrl(rawUrl: string | undefined): {
  url: string | undefined;
  certPath: string | null;
  certFound: boolean;
} {
  if (!rawUrl) return { url: rawUrl, certPath: null, certFound: false };

  const match = rawUrl.match(/[?&]sslcert=([^&]+)/);
  if (!match) return { url: rawUrl, certPath: null, certFound: false };

  const given = decodeURIComponent(match[1]);
  if (path.isAbsolute(given)) {
    return { url: rawUrl, certPath: given, certFound: existsSync(given) };
  }

  const base = given.replace(/^\.?[\\/]/, "");
  const candidates = [
    path.join(process.cwd(), base),
    path.join(process.cwd(), "prisma", base),
    path.join(process.cwd(), ".next", "server", base),
  ];

  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    return { url: rawUrl, certPath: candidates[0], certFound: false };
  }

  const url = rawUrl.replace(
    /([?&]sslcert=)[^&]+/,
    `$1${encodeURIComponent(found)}`,
  );
  return { url, certPath: found, certFound: true };
}

export const databaseConnection = resolveDatabaseUrl(process.env.DATABASE_URL);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: databaseConnection.url
      ? { db: { url: databaseConnection.url } }
      : undefined,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
