"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/server";
import { toggleLessonProgress } from "@/lib/learning";
import { createDiscussionQuestion, createDiscussionReply } from "@/lib/discussions";

export async function toggleLessonProgressAction(courseSlug: string, lessonId: string) {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Please log in to track your learning progress." };
  }

  try {
    const result = await toggleLessonProgress(user.id, lessonId);
    revalidatePath(`/learn/${courseSlug}/${lessonId}`);
    revalidatePath(`/student`);
    return { success: true, isCompleted: result.isCompleted };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to toggle progress";
    return { success: false, error: msg };
  }
}

export async function postDiscussionQuestionAction(
  courseSlug: string,
  lessonId: string,
  courseId: string,
  formData: FormData
) {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Authentication required to ask questions." };
  }

  const title = (formData.get("title") as string) || "";
  const body = (formData.get("body") as string) || "";

  if (!title.trim() || !body.trim()) {
    return { success: false, error: "Question title and details are required." };
  }

  try {
    await createDiscussionQuestion({
      courseId,
      lessonId,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      title,
      body,
    });
    revalidatePath(`/learn/${courseSlug}/${lessonId}`);
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to post question";
    return { success: false, error: msg };
  }
}

export async function postDiscussionReplyAction(
  courseSlug: string,
  lessonId: string,
  questionId: string,
  formData: FormData
) {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Authentication required to post a reply." };
  }

  const body = (formData.get("body") as string) || "";
  if (!body.trim()) {
    return { success: false, error: "Reply message cannot be empty." };
  }

  try {
    await createDiscussionReply({
      questionId,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      body,
    });
    revalidatePath(`/learn/${courseSlug}/${lessonId}`);
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to post reply";
    return { success: false, error: msg };
  }
}
