"use server";

import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { setSessionCookie, clearSessionCookie } from "@/lib/auth/server";
import { requestPasswordReset, resetPasswordWithToken } from "@/lib/auth/password-reset";
import { generateEmailVerificationToken, verifyEmailVerificationToken } from "@/lib/auth/email-verification";
import { sendSignupVerificationEmail } from "@/lib/mail";

export interface ActionResult {
  success: boolean;
  error?: string;
}

export async function registerAction(
  prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const name = (formData.get("name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;
  const requestedRole = (formData.get("role") as string)?.toUpperCase();
  const redirectTarget = (formData.get("redirect") as string) || "";

  // 1. Input Validation
  if (!name || name.length < 2) {
    return { success: false, error: "Please enter your full name (minimum 2 characters)." };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    return { success: false, error: "Please enter a valid email address." };
  }

  if (!password || password.length < 8) {
    return { success: false, error: "Password must be at least 8 characters long." };
  }

  if (password.length > 128) {
    return { success: false, error: "Password must not exceed 128 characters." };
  }

  // 2. Strict Privilege Boundary: Public registration cannot assign ADMIN!
  let assignedRole: Role = Role.STUDENT;
  if (requestedRole === "INSTRUCTOR") {
    assignedRole = Role.INSTRUCTOR;
  }

  try {
    // 3. Check for existing user
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      // Avoid leaking user existence or return safe user-friendly message
      return { success: false, error: "An account with this email already exists." };
    }

    // 4. Hash password and persist user
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: assignedRole,
        profile: {
          create: {
            headline: assignedRole === Role.INSTRUCTOR ? "English Instructor" : "English Learner",
          },
        },
      },
      select: {
        id: true,
        email: true,
        role: true,
        tokenVersion: true,
      },
    });

    // 5. Send signup verification email
    try {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://funbeesenglish.com";
      const verificationToken = generateEmailVerificationToken(user.id, user.email);
      const verifyUrl = `${siteUrl}/auth/verify-email?token=${verificationToken}`;
      await sendSignupVerificationEmail(user.email, verifyUrl);
    } catch (mailErr: unknown) {
      console.error("Signup verification email dispatch failed:", mailErr);
    }

    // 6. Establish authenticated session
    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });
  } catch (err: unknown) {
    console.error("Registration failed:", err);
    return {
      success: false,
      error: "Unable to complete registration. Please verify database connection or try again.",
    };
  }

  const isSafeLocalRedirect =
    Boolean(
      redirectTarget &&
      redirectTarget.startsWith("/") &&
      !redirectTarget.startsWith("//") &&
      !redirectTarget.startsWith("/\\")
    );

  if (isSafeLocalRedirect) {
    redirect(redirectTarget);
  } else if (assignedRole === Role.INSTRUCTOR) {
    redirect("/instructor");
  } else {
    redirect("/student");
  }
}

export async function loginAction(
  prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;
  const redirectTarget = (formData.get("redirect") as string) || "";

  if (!email || !password) {
    return { success: false, error: "Email and password are required." };
  }

  let userRole: Role = Role.STUDENT;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        role: true,
        isActive: true,
        tokenVersion: true,
      },
    });

    // Generic error to prevent email enumeration
    const invalidCredentialsMsg = "Invalid email or password.";

    if (!user || !user.passwordHash) {
      return { success: false, error: invalidCredentialsMsg };
    }

    if (!user.isActive) {
      return {
        success: false,
        error: "This account has been disabled. Please contact the administrator.",
      };
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return { success: false, error: invalidCredentialsMsg };
    }

    userRole = user.role;

    // Set secure session cookie
    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });
  } catch (err: unknown) {
    console.error("Login failed:", err);
    return {
      success: false,
      error: "Unable to log in. Please verify your connection and try again.",
    };
  }

  const isSafeLocalRedirect =
    Boolean(
      redirectTarget &&
      redirectTarget.startsWith("/") &&
      !redirectTarget.startsWith("//") &&
      !redirectTarget.startsWith("/\\")
    );

  if (isSafeLocalRedirect) {
    redirect(redirectTarget);
  } else if (userRole === Role.ADMIN) {
    redirect("/admin");
  } else if (userRole === Role.INSTRUCTOR) {
    redirect("/instructor");
  } else {
    redirect("/student");
  }
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/auth/login");
}

export async function forgotPasswordAction(
  prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  if (!email) {
    return { success: false, error: "Please enter your email address." };
  }

  const result = await requestPasswordReset(email);
  if (!result.success && result.error) {
    return { success: false, error: result.error };
  }

  return { success: true };
}

export async function resetPasswordAction(
  prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const token = (formData.get("token") as string)?.trim();
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!token) {
    return { success: false, error: "This password reset link is invalid or has expired." };
  }

  if (!password || password.length < 8) {
    return { success: false, error: "Password must be at least 8 characters long." };
  }

  if (password.length > 128) {
    return { success: false, error: "Password must not exceed 128 characters." };
  }

  if (password !== confirmPassword) {
    return { success: false, error: "Passwords do not match." };
  }

  const result = await resetPasswordWithToken(token, password);
  if (!result.success) {
    return { success: false, error: result.error || "This password reset link is invalid or has expired." };
  }

  return { success: true };
}

export async function verifyEmailAction(token: string): Promise<ActionResult> {
  if (!token) {
    return { success: false, error: "Missing or invalid verification link." };
  }

  const result = await verifyEmailVerificationToken(token);
  if (!result.success) {
    return { success: false, error: result.error || "Failed to verify email address." };
  }

  return { success: true };
}

