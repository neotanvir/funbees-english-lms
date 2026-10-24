"use server";

import { redirect } from "next/navigation";
import { PaymentProvider, Role } from "@prisma/client";
import { getCurrentUser, setSessionCookie } from "@/lib/auth/server";
import { createPaymentOrder } from "@/lib/payments";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";

export async function initiateCheckoutAction(formData: FormData): Promise<void> {
  const courseId = formData.get("courseId") as string;
  if (!courseId) {
    throw new Error("Missing courseId in checkout request.");
  }

  const rawProvider = formData.get("provider");
  const allowedProviders = Object.values(PaymentProvider);
  if (!rawProvider || typeof rawProvider !== "string" || !allowedProviders.includes(rawProvider as PaymentProvider)) {
    throw new Error("Invalid payment provider specified.");
  }
  const provider = rawProvider as PaymentProvider;

  let user = await getCurrentUser();

  if (!user) {
    const name = (formData.get("name") as string)?.trim();
    const email = (formData.get("email") as string)?.trim().toLowerCase();
    const password = formData.get("password") as string;

    if (!name || name.length < 2) {
      throw new Error("Please enter your full name (minimum 2 characters).");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      throw new Error("Please enter a valid email address.");
    }

    if (!password || password.length < 8) {
      throw new Error("Password must be at least 8 characters long.");
    }

    if (password.length > 128) {
      throw new Error("Password must not exceed 128 characters.");
    }

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        role: true,
        isActive: true,
        tokenVersion: true,
      },
    });

    if (existing) {
      if (!existing.passwordHash) {
        throw new Error("An account with this email exists without a password. Please sign in via the login page.");
      }
      if (!existing.isActive) {
        throw new Error("This account has been disabled. Please contact support.");
      }
      const isValid = await verifyPassword(password, existing.passwordHash);
      if (!isValid) {
        throw new Error("An account with this email already exists and the password entered is incorrect. Please sign in or check your credentials.");
      }

      await setSessionCookie({
        userId: existing.id,
        email: existing.email,
        role: existing.role,
        tokenVersion: existing.tokenVersion,
      });

      user = {
        id: existing.id,
        name: existing.name,
        email: existing.email,
        role: existing.role,
        tokenVersion: existing.tokenVersion,
        isActive: existing.isActive,
      };
    } else {
      const passwordHash = await hashPassword(password);
      const created = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: Role.STUDENT,
          profile: {
            create: {
              headline: "English Learner",
            },
          },
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          tokenVersion: true,
          isActive: true,
        },
      });

      await setSessionCookie({
        userId: created.id,
        email: created.email,
        role: created.role,
        tokenVersion: created.tokenVersion,
      });

      user = {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
        tokenVersion: created.tokenVersion,
        isActive: created.isActive,
      };
    }
  }

  const { result } = await createPaymentOrder(user.id, courseId, provider);

  if (result.success && result.gatewayRedirectUrl) {
    redirect(result.gatewayRedirectUrl);
  } else {
    throw new Error(result.errorMessage || "Failed to initiate payment gateway order.");
  }
}
