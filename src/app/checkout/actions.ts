"use server";

import { redirect } from "next/navigation";
import { PaymentProvider } from "@prisma/client";
import { requireUser } from "@/lib/auth/server";
import { createPaymentOrder } from "@/lib/payments";

export async function initiateCheckoutAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const courseId = formData.get("courseId") as string;
  const rawProvider = formData.get("provider");
  const allowedProviders = Object.values(PaymentProvider);
  if (!rawProvider || typeof rawProvider !== "string" || !allowedProviders.includes(rawProvider as PaymentProvider)) {
    throw new Error("Invalid payment provider specified.");
  }
  const provider = rawProvider as PaymentProvider;

  if (!courseId) {
    throw new Error("Missing courseId in checkout request.");
  }

  const { result } = await createPaymentOrder(user.id, courseId, provider);

  if (result.success && result.gatewayRedirectUrl) {
    redirect(result.gatewayRedirectUrl);
  } else {
    throw new Error(result.errorMessage || "Failed to initiate payment gateway order.");
  }
}
