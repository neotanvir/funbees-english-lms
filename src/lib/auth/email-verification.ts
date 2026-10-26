import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";

const VERIFICATION_SECRET = process.env.BETTER_AUTH_SECRET || "FunBeesVerificationSecretKey";
const VERIFICATION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function generateEmailVerificationToken(userId: string, email: string): string {
  const timestamp = Date.now().toString();
  const data = `${userId}:${email}:${timestamp}`;
  const hmac = createHmac("sha256", VERIFICATION_SECRET).update(data).digest("hex");
  return Buffer.from(`${data}:${hmac}`).toString("base64url");
}

export async function verifyEmailVerificationToken(token: string): Promise<{ success: boolean; email?: string; error?: string }> {
  try {
    if (!token || typeof token !== "string") {
      return { success: false, error: "Invalid verification link." };
    }

    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 4) {
      return { success: false, error: "Invalid verification token format." };
    }

    const [userId, email, timestampStr, signature] = parts;
    const timestamp = parseInt(timestampStr, 10);

    if (isNaN(timestamp) || Date.now() - timestamp > VERIFICATION_TTL_MS) {
      return { success: false, error: "Verification link has expired. Please request a new one." };
    }

    const expectedData = `${userId}:${email}:${timestampStr}`;
    const expectedHmac = createHmac("sha256", VERIFICATION_SECRET).update(expectedData).digest("hex");

    const sigBuf = Buffer.from(signature, "hex");
    const expBuf = Buffer.from(expectedHmac, "hex");

    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      return { success: false, error: "Invalid verification signature." };
    }

    // Update user record
    await prisma.user.update({
      where: { id: userId },
      data: { emailVerified: new Date() },
    });

    return { success: true, email };
  } catch (err: unknown) {
    console.error("Email verification error:", err);
    return { success: false, error: "Failed to verify email address." };
  }
}
