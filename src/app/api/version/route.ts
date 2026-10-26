import { NextResponse } from "next/server";
import { getVersionInfo } from "@/lib/version";

export async function GET() {
  const versionInfo = getVersionInfo();
  return NextResponse.json(versionInfo);
}
