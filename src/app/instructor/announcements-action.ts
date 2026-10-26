"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/server";
import { Role } from "@prisma/client";
import { createCourseAnnouncement } from "@/lib/announcements";

export interface AnnouncementActionResult {
  success: boolean;
  message?: string;
  error?: string;
}

export async function postAnnouncementAction(
  prevState: AnnouncementActionResult | null,
  formData: FormData
): Promise<AnnouncementActionResult> {
  const user = await requireUser([Role.INSTRUCTOR, Role.ADMIN]);

  const courseId = (formData.get("courseId") as string)?.trim();
  const title = (formData.get("title") as string)?.trim();
  const content = (formData.get("content") as string)?.trim();

  if (!courseId) {
    return { success: false, error: "Please select a target course." };
  }
  if (!title || title.length < 3) {
    return { success: false, error: "Announcement title must be at least 3 characters." };
  }
  if (!content || content.length < 5) {
    return { success: false, error: "Announcement message must be at least 5 characters." };
  }

  const result = await createCourseAnnouncement({
    instructorId: user.id,
    courseId,
    title,
    content,
  });

  if (!result.success) {
    return { success: false, error: result.error || "Failed to post announcement." };
  }

  revalidatePath("/instructor");
  revalidatePath("/student");

  return {
    success: true,
    message: `Announcement published to ${result.recipientCount ?? 0} enrolled student${result.recipientCount === 1 ? "" : "s"}.`,
  };
}
