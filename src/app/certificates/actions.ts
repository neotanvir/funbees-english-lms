"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/server";
import { issueCertificate } from "@/lib/certificates";

export async function claimCertificateAction(courseSlug: string) {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Please sign in to claim your official certificate." };
  }

  try {
    const cert = await issueCertificate(user.id, user.name, courseSlug);
    revalidatePath(`/certificates/${cert.id}`);
    revalidatePath(`/student`);
    return { success: true, certificateId: cert.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to generate certificate";
    return { success: false, error: msg };
  }
}
