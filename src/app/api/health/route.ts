import { NextResponse } from "next/server";
import { getVersionInfo } from "@/lib/version";

export async function GET() {
  const uptime = process.uptime();
  const timestamp = new Date().toISOString();
  const versionInfo = getVersionInfo();

  return NextResponse.json({
    status: "ok",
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
