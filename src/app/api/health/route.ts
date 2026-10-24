import { NextResponse } from "next/server";

export async function GET() {
  const uptime = process.uptime();
  const timestamp = new Date().toISOString();

  return NextResponse.json({
    status: "ok",
    app: "funbees-english-lms",
    phase: "Phase 0 - Foundation",
    nodeVersion: process.version,
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.floor(uptime),
    timestamp,
  });
}
