import { NextResponse } from "next/server";
import { getVersionInfo } from "@/lib/version";
import { prisma, databaseConnection } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// A health check that never touches the database is close to useless here:
// src/lib/courses.ts falls back to demo courses when a query throws, so a
// disconnected deployment still serves a complete-looking site. Report the
// database separately, with the provider's error code only — never the
// message, which can carry host and credential detail.
// Strip anything that could identify the server or the account before a
// message leaves the process: credentials, hosts, and absolute paths.
function redact(message: string): string {
  return message
    .replace(/mysql:\/\/[^\s"']+/gi, "mysql://[redacted]")
    .replace(/[\w.-]+\.aivencloud\.com(:\d+)?/gi, "[db-host]")
    .replace(/(\/[\w.-]+){2,}/g, "[path]")
    .slice(0, 300);
}

async function checkDatabase(): Promise<{
  connected: boolean;
  error?: string;
  errorCode?: string;
  certFound: boolean;
}> {
  const certFound = databaseConnection.certFound;
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { connected: true, certFound };
  } catch (error) {
    const err = error as { name?: string; errorCode?: string; message?: string };
    return {
      connected: false,
      certFound,
      errorCode: err?.errorCode ?? "none",
      error: redact(`${err?.name ?? "Error"}: ${err?.message ?? "unknown"}`),
    };
  }
}

export async function GET() {
  const uptime = process.uptime();
  const timestamp = new Date().toISOString();
  const versionInfo = getVersionInfo();
  const database = await checkDatabase();

  return NextResponse.json({
    status: database.connected ? "ok" : "degraded",
    database,
    app: "funbees-english-lms",
    phase: "Phase 1 - Production Ready",
    nodeVersion: process.version,
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.floor(uptime),
    timestamp,
    commit: versionInfo.commit,
    commitShort: versionInfo.commitShort,
    branch: versionInfo.branch,
    buildTimestamp: versionInfo.buildTimestamp,
  },
  // 503 when the database is down, so an uptime monitor raises an alert on the
  // status code alone instead of having to parse the body.
  { status: database.connected ? 200 : 503 });
}
