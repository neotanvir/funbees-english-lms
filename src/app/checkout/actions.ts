"use server";

import { redirect } from "next/navigation";
import { PaymentProvider } from "@prisma/client";
import { requireUser } from "@/lib/auth/server";
import { createPaymentOrder } from "@/lib/payments";

export async function initiateCheckoutAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const courseId = formData.get("courseId") as string;
  const provider = (formData.get("provider") as PaymentProvider) || PaymentProvider.BKASH;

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
