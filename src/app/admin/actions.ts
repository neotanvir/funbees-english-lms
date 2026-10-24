"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/server";
import {
  moderateCourse,
  toggleUserActiveStatus,
  updateUserRole,
  processRefundRequest,
  confirmAdminPayment,
} from "@/lib/admin";

export async function moderateCourseAction(
  courseId: string,
  action: "APPROVE" | "REJECT",
  feedback?: string
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return { success: false, error: "Only platform administrators can moderate courses." };
  }

  try {
    const res = await moderateCourse(courseId, user.id, action, feedback);
    revalidatePath("/admin");
    revalidatePath("/courses");
    return { success: true, status: res.status };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Course moderation failed";
    return { success: false, error: msg };
  }
}

export async function toggleUserStatusAction(userId: string, isActive: boolean) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return { success: false, error: "Only platform administrators can modify user access status." };
  }

  if (userId === user.id) {
    return { success: false, error: "Administrators cannot suspend their own active account." };
  }

  try {
    const res = await toggleUserActiveStatus(userId, user.id, isActive);
    revalidatePath("/admin");
    return { success: true, isActive: res.isActive };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to toggle user status";
    return { success: false, error: msg };
  }
}

export async function updateUserRoleAction(userId: string, newRole: Role) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return { success: false, error: "Only platform administrators can reassign user roles." };
  }

  if (userId === user.id) {
    return { success: false, error: "Administrators cannot change their own administrative role." };
  }

  try {
    const res = await updateUserRole(userId, user.id, newRole);
    revalidatePath("/admin");
    return { success: true, role: res.role };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update user role";
    return { success: false, error: msg };
  }
}

export async function processRefundAction(
  refundId: string,
  action: "APPROVE" | "REJECT",
  notes?: string
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return { success: false, error: "Only platform administrators can process refunds." };
  }

  try {
    const res = await processRefundRequest(refundId, user.id, action, notes);
    revalidatePath("/admin");
    return { success: true, status: res.status };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to process refund";
    return { success: false, error: msg };
  }
}

export async function confirmPaymentAction(paymentId: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return { success: false, error: "Only platform administrators can confirm payments." };
  }

  try {
    const res = await confirmAdminPayment(paymentId, user.id);
    if (!res.success) {
      return { success: false, error: res.error || "Failed to confirm payment" };
    }
    revalidatePath("/admin");
    revalidatePath("/student");
    revalidatePath("/courses");
    return { success: true, paymentId: res.paymentId, enrollmentId: res.enrollmentId };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to confirm payment";
    return { success: false, error: msg };
  }
}
