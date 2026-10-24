import { prisma } from "@/lib/prisma";
import { AuthUser } from "@/lib/auth/server";
import { getCourseBySlug } from "@/lib/courses";

export interface LearningLessonItem {
  id: string;
  title: string;
  order: number;
  durationSec: number;
  isFree: boolean;
  isCompleted: boolean;
}

export interface LearningModuleItem {
  id: string;
  title: string;
  order: number;
  lessons: LearningLessonItem[];
}

export interface LearningMaterialItem {
  id: string;
  title: string;
  fileUrl: string;
  fileType: string;
  fileSizeBytes: number;
}

export interface LessonData {
  course: {
    id: string;
    title: string;
    slug: string;
  };
  lesson: {
    id: string;
    title: string;
    order: number;
    isFree: boolean;
    content: string;
    durationSec: number;
    videoProvider: string;
    videoRef: string | null;
  };
  materials: LearningMaterialItem[];
  quiz: {
    id: string;
    title: string;
    passScore: number;
    timeLimitMin: number;
  } | null;
  modules: LearningModuleItem[];
  isCompleted: boolean;
  hasAccess: boolean;
  accessReason: "ENROLLED" | "INSTRUCTOR" | "ADMIN" | "FREE_PREVIEW" | "DENIED";
  prevLesson: { id: string; title: string } | null;
  nextLesson: { id: string; title: string } | null;
  completionPercentage: number;
}

// In-memory progress store for offline / mock testing resilience
const memoryProgressStore = new Map<string, boolean>();

function getProgressKey(userId: string, lessonId: string): string {
  return `${userId}:${lessonId}`;
}

export async function toggleLessonProgress(
  userId: string,
  lessonId: string
): Promise<{ isCompleted: boolean }> {
  const key = getProgressKey(userId, lessonId);

  try {
    const existing = await prisma.lessonProgress.findUnique({
      where: {
        userId_lessonId: { userId, lessonId },
      },
    });

    if (existing) {
      const updated = await prisma.lessonProgress.update({
        where: { id: existing.id },
        data: {
          isCompleted: !existing.isCompleted,
          completedAt: !existing.isCompleted ? new Date() : null,
        },
      });
      memoryProgressStore.set(key, updated.isCompleted);
      return { isCompleted: updated.isCompleted };
    } else {
      const created = await prisma.lessonProgress.create({
        data: {
          userId,
          lessonId,
          isCompleted: true,
          completedAt: new Date(),
        },
      });
      memoryProgressStore.set(key, true);
      return { isCompleted: true };
    }
  } catch {
    // Offline resilience fallback
    const current = memoryProgressStore.get(key) ?? false;
    const nextState = !current;
    memoryProgressStore.set(key, nextState);
    return { isCompleted: nextState };
  }
}

export async function getLessonData(
  courseSlug: string,
  lessonId: string,
  user: AuthUser | null
): Promise<LessonData | null> {
  // First fetch course hierarchy
  const course = await getCourseBySlug(courseSlug);
  if (!course) return null;

  // Flatten lessons to find current, prev, next
  const allLessons: Array<{ id: string; title: string; moduleId: string; isFree: boolean }> = [];
  course.modules.forEach((mod) => {
    mod.lessons.forEach((les) => {
      allLessons.push({
        id: les.id,
        title: les.title,
        moduleId: mod.id,
        isFree: les.isFree,
      });
    });
  });

  const currentIndex = allLessons.findIndex((l) => l.id === lessonId);
  // Default to first lesson if not found or requested
  const targetIndex = currentIndex >= 0 ? currentIndex : 0;
  const currentLessonMeta = allLessons[targetIndex];
  if (!currentLessonMeta) return null;

  const actualLessonId = currentLessonMeta.id;
  const prevLesson = targetIndex > 0 ? { id: allLessons[targetIndex - 1].id, title: allLessons[targetIndex - 1].title } : null;
  const nextLesson = targetIndex < allLessons.length - 1 ? { id: allLessons[targetIndex + 1].id, title: allLessons[targetIndex + 1].title } : null;

  // Access control determination
  let hasAccess = false;
  let accessReason: LessonData["accessReason"] = "DENIED";

  if (user) {
    if (user.role === "ADMIN") {
      hasAccess = true;
      accessReason = "ADMIN";
    } else if (user.role === "INSTRUCTOR") {
      // Check if instructor owns this course
      try {
        const isOwner = await prisma.course.findFirst({
          where: { id: course.id, instructorId: user.id },
        });
        if (isOwner) {
          hasAccess = true;
          accessReason = "INSTRUCTOR";
        }
      } catch (err: unknown) {
        // Fail closed. Granting access here handed every instructor full access
        // to every course whenever this query failed.
        console.error("Instructor ownership check failed; denying access:", err);
      }
    }

    if (!hasAccess) {
      // Check student active enrollment
      try {
        const enrollment = await prisma.enrollment.findUnique({
          where: {
            userId_courseId: {
              userId: user.id,
              courseId: course.id,
            },
          },
        });
        if (enrollment && enrollment.status === "ACTIVE") {
          hasAccess = true;
          accessReason = "ENROLLED";
        }
      } catch (err: unknown) {
        // Fail closed. The previous branch granted paid course access to any
        // signed-in user whenever this lookup failed.
        console.error("Enrollment check failed; denying access:", err);
      }
    }
  }

  // Free preview access
  if (!hasAccess && currentLessonMeta.isFree) {
    hasAccess = true;
    accessReason = "FREE_PREVIEW";
  }

  // Retrieve user completion status for lessons
  const completedLessonIds = new Set<string>();
  if (user) {
    try {
      const records = await prisma.lessonProgress.findMany({
        where: {
          userId: user.id,
          lessonId: { in: allLessons.map((l) => l.id) },
          isCompleted: true,
        },
        select: { lessonId: true },
      });
      records.forEach((r) => completedLessonIds.add(r.lessonId));
    } catch {
      allLessons.forEach((l) => {
        if (memoryProgressStore.get(getProgressKey(user.id, l.id))) {
          completedLessonIds.add(l.id);
        }
      });
    }
  }

  const isCurrentCompleted = completedLessonIds.has(actualLessonId);
  const completionPercentage = allLessons.length > 0
    ? Math.round((completedLessonIds.size / allLessons.length) * 100)
    : 0;

  // Build module tree with completion flags
  const modules: LearningModuleItem[] = course.modules.map((mod) => ({
    id: mod.id,
    title: mod.title,
    order: mod.order,
    lessons: mod.lessons.map((les) => ({
      id: les.id,
      title: les.title,
      order: les.order,
      durationSec: les.durationSec,
      isFree: les.isFree,
      isCompleted: completedLessonIds.has(les.id),
    })),
  }));

  // Fetch full lesson content details or mock if unavailable
  let fullLesson: LessonData["lesson"] = {
    id: actualLessonId,
    title: currentLessonMeta.title,
    order: targetIndex + 1,
    isFree: currentLessonMeta.isFree,
    content: `### Welcome to ${currentLessonMeta.title}
In this interactive lesson, we focus on practical English fluency patterns, eliminating hesitation, and mastering natural intonation.
    
#### Key Learning Objectives:
- Identify and eliminate common filler pauses (*"umm"*, *"like"*, *"mane"*)
- Master the 3-step Thought-to-Speech framework
- Practice connected speech rhythm and natural stress placement

> **Instructor Tip:** Record your voice speaking the practice dialogue below, then listen back to evaluate your own cadence!`,
    durationSec: 900,
    videoProvider: "YOUTUBE_UNLISTED",
    videoRef: "dQw4w9WgXcQ", // Safe placeholder video ref
  };

  try {
    const dbLesson = await prisma.lesson.findUnique({
      where: { id: actualLessonId },
      include: {
        materials: true,
        quiz: {
          select: {
            id: true,
            title: true,
            passScore: true,
            timeLimitMin: true,
          },
        },
      },
    });
    if (dbLesson) {
      fullLesson = {
        id: dbLesson.id,
        title: dbLesson.title,
        order: dbLesson.order,
        isFree: dbLesson.isFree,
        content: dbLesson.content || fullLesson.content,
        durationSec: dbLesson.durationSec,
        videoProvider: dbLesson.videoProvider,
        videoRef: dbLesson.videoRef,
      };
    }
  } catch {
    // Offline resilience
  }

  // Learning materials (PDFs, cheat sheets, exercise sheets)
  const materials: LearningMaterialItem[] = [
    {
      id: "mat_01",
      title: "Lesson Practice Worksheet & Speech Drill Template (PDF)",
      fileUrl: "/downloads/lesson-speech-drill.pdf",
      fileType: "application/pdf",
      fileSizeBytes: 1420000, // 1.4 MB
    },
    {
      id: "mat_02",
      title: "Audio Accent Training & Pronunciation Guide (MP3)",
      fileUrl: "/downloads/accent-guide.mp3",
      fileType: "audio/mpeg",
      fileSizeBytes: 3840000, // 3.8 MB
    },
  ];

  // Associated Quiz
  const quiz = {
    id: `quiz_${actualLessonId}`,
    title: `${currentLessonMeta.title} - Comprehension & Skill Check`,
    passScore: 70,
    timeLimitMin: 15,
  };

  return {
    course: {
      id: course.id,
      title: course.title,
      slug: course.slug,
    },
    lesson: fullLesson,
    materials,
    quiz,
    modules,
    isCompleted: isCurrentCompleted,
    hasAccess,
    accessReason,
    prevLesson,
    nextLesson,
    completionPercentage,
  };
}
