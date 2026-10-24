import { createHmac, timingSafeEqual } from "crypto";
import { Role } from "@prisma/client";

export interface SessionPayload {
  userId: string;
  email: string;
  role: Role;
  tokenVersion?: number;
  expiresAt: number; // Unix timestamp in seconds
}

function getSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET || process.env.AUTH_SECRET;
  const isDevOrTest = process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";

  if (!secret) {
    if (!isDevOrTest) {
      throw new Error(
        "FATAL SECURITY ERROR: AUTH_SECRET or BETTER_AUTH_SECRET is not configured in non-development environment."
      );
    }
    return "dev-fallback-secret-minimum-32-characters-funbees";
  }
  return secret;
}

export function createSessionToken(
  payload: Omit<SessionPayload, "expiresAt">,
  expiresInHours = 24
): string {
  const expiresAt = Math.floor(Date.now() / 1000) + expiresInHours * 3600;
  const fullPayload: SessionPayload = { ...payload, expiresAt };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const signature = createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    if (!token || typeof token !== "string") {
      return null;
    }

    const parts = token.split(".");
    if (parts.length !== 2) {
      return null;
    }

    const [data, signature] = parts;
    if (!data || !signature) {
      return null;
    }

    const expectedSig = createHmac("sha256", getSecret()).update(data).digest("base64url");
    const sigBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSig);

    if (sigBuffer.length !== expectedBuffer.length || !timingSafeEqual(sigBuffer, expectedBuffer)) {
      return null;
    }

    const payload: SessionPayload = JSON.parse(Buffer.from(data, "base64url").toString("utf-8"));
    if (payload.expiresAt < Math.floor(Date.now() / 1000)) {
      return null; // Expired
    }

    return payload;
  } catch {
    return null;
  }
}
