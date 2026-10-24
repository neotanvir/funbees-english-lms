import { prisma } from "@/lib/prisma";

export interface InstructorTelemetry {
  authoredCoursesCount: number;
  totalStudentsCount: number;
  liveClassesCount: number;
  pendingQuestionsCount: number;
  totalRevenueBDT: number;
}

export interface InstructorPendingQuestion {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  courseTitle: string;
  courseSlug: string;
  lessonId: string | null;
  studentName: string;
}

/**
 * Aggregates financial revenue strictly for courses owned by this instructor.
 * Never leaks platform-wide admin revenue or other instructors' earnings.
 */
export async function getInstructorRevenue(instructorId: string): Promise<number> {
  try {
    const completedPayments = await prisma.payment.findMany({
      where: {
        status: "COMPLETED",
        course: { instructorId },
      },
      select: { amount: true },
    });

    return completedPayments.reduce((acc, p) => acc + Number(p.amount), 0);
  } catch (err: unknown) {
    console.error("Failed to calculate instructor revenue:", err);
    return 0;
  }
}

/**
 * Counts unanswered questions on courses taught by this instructor.
 */
export async function getInstructorPendingQuestionsCount(instructorId: string): Promise<number> {
  try {
    return await prisma.discussionQuestion.count({
      where: {
        isAnswered: false,
        course: { instructorId },
      },
    });
  } catch (err: unknown) {
    console.error("Failed to count instructor pending questions:", err);
    return 0;
  }
}

/**
 * Fetches recent unanswered questions from students on this instructor's courses.
 */
export async function getInstructorPendingQuestions(
  instructorId: string,
  limit = 5
): Promise<InstructorPendingQuestion[]> {
  try {
    const questions = await prisma.discussionQuestion.findMany({
      where: {
        isAnswered: false,
        course: { instructorId },
      },
      include: {
        course: { select: { title: true, slug: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return questions.map((q) => ({
      id: q.id,
      title: q.title,
      body: q.body,
      createdAt: q.createdAt.toISOString(),
      courseTitle: q.course.title,
      courseSlug: q.course.slug,
      lessonId: q.lessonId,
      studentName: q.user.name,
    }));
  } catch (err: unknown) {
    console.error("Failed to fetch instructor pending questions:", err);
    return [];
  }
}

/**
 * Counts scheduled and active live classes for this instructor.
 */
export async function getInstructorLiveClassesCount(instructorId: string): Promise<number> {
  try {
    return await prisma.liveClass.count({
      where: { instructorId },
    });
  } catch (err: unknown) {
    console.error("Failed to count instructor live classes:", err);
    return 0;
  }
}
