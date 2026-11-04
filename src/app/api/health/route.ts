import { NextResponse } from "next/server";
import { getVersionInfo } from "@/lib/version";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// A health check that never touches the database is close to useless here:
// src/lib/courses.ts falls back to demo courses when a query throws, so a
// disconnected deployment still serves a complete-looking site. Report the
// database separately, with the provider's error code only — never the
// message, which can carry host and credential detail.
async function checkDatabase(): Promise<{ connected: boolean; errorCode?: string }> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { connected: true };
  } catch (error) {
    const code =
      error && typeof error === "object" && "errorCode" in error
        ? String((error as { errorCode?: unknown }).errorCode)
        : error && typeof error === "object" && "code" in error
          ? String((error as { code?: unknown }).code)
          : "unknown";
    return { connected: false, errorCode: code };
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
  });
}
