"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/server";
import { submitQuizAttempt, QuizSubmissionResult } from "@/lib/quizzes";

export async function submitQuizAction(
  quizId: string,
  answers: Record<string, string>
): Promise<{ success: boolean; result?: QuizSubmissionResult; error?: string }> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Please sign in to submit your quiz attempt." };
  }

  if (!answers || Object.keys(answers).length === 0) {
    return { success: false, error: "Please answer at least one question before submitting." };
  }

  try {
    const result = await submitQuizAttempt(quizId, user.id, answers);
    revalidatePath(`/quizzes/${quizId}`);
    return { success: true, result };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to evaluate quiz submission";
    return { success: false, error: msg };
  }
}
