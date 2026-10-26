import { randomBytes, createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { sendPasswordResetEmail, sendPasswordChangedEmail } from "@/lib/mail";

// Rate limiting store: key -> { count, resetAt }
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export const GENERIC_FORGOT_PASSWORD_RESPONSE =
  "If an account exists with that email address, you will receive password reset instructions shortly.";

export const INVALID_OR_EXPIRED_TOKEN_MSG =
  "This password reset link is invalid or has expired.";

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }

  entry.count += 1;
  return true;
}

export function hashResetToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export async function requestPasswordReset(
  emailInput: string,
  clientIp?: string
): Promise<{ success: boolean; message: string; error?: string }> {
  const email = emailInput?.trim().toLowerCase();

  // 1. Rate limiting by IP and by Email
  if (clientIp && !checkRateLimit(`ip:${clientIp}`)) {
    return {
      success: false,
      error: "Too many password reset requests. Please wait 15 minutes before trying again.",
      message: "",
    };
  }

  if (email && !checkRateLimit(`email:${email}`)) {
    return {
      success: false,
      error: "Too many password reset requests for this email. Please wait 15 minutes.",
      message: "",
    };
  }

  // 2. Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    // Return identical response to prevent probing email formats
    return { success: true, message: GENERIC_FORGOT_PASSWORD_RESPONSE };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, isActive: true },
    });

    if (!user || !user.isActive) {
      // Dummy cryptographic computation to equalize response timing
      createHash("sha256").update(randomBytes(32)).digest("hex");
      return { success: true, message: GENERIC_FORGOT_PASSWORD_RESPONSE };
    }

    // 3. Generate cryptographically random 32-byte hex token
    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

    // 4. Invalidate any existing unused reset tokens for this user
    await prisma.passwordResetToken.deleteMany({
      where: {
        userId: user.id,
        usedAt: null,
      },
    });

    // 5. Insert hashed token at rest
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    // 6. Build reset URL and dispatch email
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://funbeesenglish.com";
    const resetUrl = `${siteUrl}/auth/reset-password?token=${rawToken}`;

    await sendPasswordResetEmail(user.email, resetUrl);

    return { success: true, message: GENERIC_FORGOT_PASSWORD_RESPONSE };
  } catch (err: unknown) {
    console.error("Password reset request error:", err);
    return { success: false, error: "Unable to process password reset request at this time.", message: "" };
  }
}

export async function verifyResetToken(
  rawToken: string
): Promise<{ isValid: boolean; error?: string; userId?: string; tokenId?: string }> {
  if (!rawToken || typeof rawToken !== "string" || rawToken.trim().length === 0) {
    return { isValid: false, error: INVALID_OR_EXPIRED_TOKEN_MSG };
  }

  try {
    const tokenHash = hashResetToken(rawToken.trim());
    const tokenRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, email: true, isActive: true } } },
    });

    if (!tokenRecord) {
      return { isValid: false, error: INVALID_OR_EXPIRED_TOKEN_MSG };
    }

    if (tokenRecord.usedAt !== null) {
      return { isValid: false, error: INVALID_OR_EXPIRED_TOKEN_MSG };
    }

    if (tokenRecord.expiresAt < new Date()) {
      return { isValid: false, error: INVALID_OR_EXPIRED_TOKEN_MSG };
    }

    if (!tokenRecord.user.isActive) {
      return { isValid: false, error: INVALID_OR_EXPIRED_TOKEN_MSG };
    }

    return { isValid: true, userId: tokenRecord.userId, tokenId: tokenRecord.id };
  } catch (err: unknown) {
    console.error("verifyResetToken failed:", err);
    return { isValid: false, error: INVALID_OR_EXPIRED_TOKEN_MSG };
  }
}

export async function resetPasswordWithToken(
  rawToken: string,
  newPassword: string
): Promise<{ success: boolean; error?: string; message?: string }> {
  // 1. Validate token
  const tokenCheck = await verifyResetToken(rawToken);
  if (!tokenCheck.isValid || !tokenCheck.userId || !tokenCheck.tokenId) {
    return { success: false, error: tokenCheck.error || INVALID_OR_EXPIRED_TOKEN_MSG };
  }

  // 2. Validate password complexity
  if (!newPassword || newPassword.length < 8) {
    return { success: false, error: "Password must be at least 8 characters long." };
  }

  if (newPassword.length > 128) {
    return { success: false, error: "Password must not exceed 128 characters." };
  }

  try {
    const passwordHash = await hashPassword(newPassword);

    // 3. Atomic transaction: update password, increment tokenVersion (invalidating all sessions), mark token used
    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id: tokenCheck.userId },
        data: {
          passwordHash,
          tokenVersion: { increment: 1 },
        },
        select: { id: true, email: true },
      }),
      prisma.passwordResetToken.update({
        where: { id: tokenCheck.tokenId },
        data: {
          usedAt: new Date(),
        },
      }),
    ]);

    // 4. Send notification email that password was changed
    try {
      await sendPasswordChangedEmail(updatedUser.email);
    } catch (mailErr: unknown) {
      console.error("Failed to send password changed notification email:", mailErr);
    }

    return {
      success: true,
      message: "Your password has been successfully reset. You may now sign in with your new password.",
    };
  } catch (err: unknown) {
    console.error("resetPasswordWithToken transaction failed:", err);
    return {
      success: false,
      error: "An unexpected error occurred while resetting your password. Please try again.",
    };
  }
}
