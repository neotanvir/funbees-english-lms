"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/server";
import { createLiveClassRecord } from "@/lib/live-classes";

export async function createLiveClassAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "INSTRUCTOR" && user.role !== "ADMIN")) {
    return { success: false, error: "Only instructors and administrators can schedule live classes." };
  }

  const courseId = (formData.get("courseId") as string) || "course_spoken_01";
  const title = (formData.get("title") as string) || "";
  const description = (formData.get("description") as string) || "";
  const startTimeStr = (formData.get("startTime") as string) || "";
  const endTimeStr = (formData.get("endTime") as string) || "";
  const meetingProvider = (formData.get("meetingProvider") as "ZOOM" | "GOOGLE_MEET" | "CUSTOM_LINK") || "ZOOM";
  const meetingUrl = (formData.get("meetingUrl") as string) || "";

  if (!title.trim()) {
    return { success: false, error: "Live class title is required." };
  }

  if (!startTimeStr || !endTimeStr) {
    return { success: false, error: "Valid start and end times are required." };
  }

  const startTime = new Date(startTimeStr);
  const endTime = new Date(endTimeStr);

  if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
    return { success: false, error: "Invalid date format specified." };
  }

  if (endTime <= startTime) {
    return { success: false, error: "End time must be after the scheduled start time." };
  }

  try {
    const parsedUrl = new URL(meetingUrl.trim());
    if (parsedUrl.protocol !== "https:") {
      return { success: false, error: "Meeting link must start with a valid secure https:// address." };
    }
  } catch {
    return { success: false, error: "Meeting link must be a valid secure https:// address." };
  }

  try {
    await createLiveClassRecord({
      courseId,
      instructorId: user.id,
      title: title.trim(),
      description: description.trim(),
      startTime,
      endTime,
      meetingProvider,
      meetingUrl: meetingUrl.trim(),
    });

    revalidatePath("/instructor/live-classes");
    revalidatePath("/student/live-classes");
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to schedule live class.";
    return { success: false, error: msg };
  }
}
