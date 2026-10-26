import { prisma } from "@/lib/prisma";
import { EnrollmentStatus, Role } from "@prisma/client";

export interface CreateAnnouncementInput {
  instructorId: string;
  courseId: string;
  title: string;
  content: string;
}

export interface AnnouncementResult {
  success: boolean;
  announcementId?: string;
  recipientCount?: number;
  error?: string;
}

/**
 * Creates a course announcement authored by an authorized instructor or admin.
 * Fans out notifications to all actively enrolled students.
 */
export async function createCourseAnnouncement(
  input: CreateAnnouncementInput
): Promise<AnnouncementResult> {
  const { instructorId, courseId } = input;
  const title = input.title?.trim();
  const content = input.content?.trim();

  if (!instructorId || !courseId || !title || !content) {
    return { success: false, error: "All announcement fields are required." };
  }

  if (title.length < 3 || title.length > 200) {
    return { success: false, error: "Announcement title must be between 3 and 200 characters." };
  }

  try {
    // 1. Verify user authorization (must be course instructor or platform admin)
    const [user, course] = await Promise.all([
      prisma.user.findUnique({
        where: { id: instructorId },
        select: { id: true, role: true, isActive: true },
      }),
      prisma.course.findUnique({
        where: { id: courseId },
        select: { id: true, title: true, instructorId: true },
      }),
    ]);

    if (!user || !user.isActive) {
      return { success: false, error: "User is inactive or not found." };
    }

    if (!course) {
      return { success: false, error: "Course not found." };
    }

    const isAuthorized = user.role === Role.ADMIN || course.instructorId === instructorId;
    if (!isAuthorized) {
      return { success: false, error: "Forbidden: You are not authorized to post announcements for this course." };
    }

    // 2. Insert Announcement record
    const announcement = await prisma.announcement.create({
      data: {
        courseId,
        instructorId,
        title,
        content,
      },
    });

    // 3. Find all actively enrolled students for this course
    const activeEnrollments = await prisma.enrollment.findMany({
      where: {
        courseId,
        status: EnrollmentStatus.ACTIVE,
      },
      select: { userId: true },
    });

    // 4. Fan out Notification records to enrolled students
    if (activeEnrollments.length > 0) {
      const notificationsData = activeEnrollments.map((enr) => ({
        userId: enr.userId,
        title: `Announcement: ${title}`,
        message: content.length > 200 ? `${content.slice(0, 197)}...` : content,
        link: `/student#announcements`,
        isRead: false,
      }));

      await prisma.notification.createMany({
        data: notificationsData,
      });
    }

    return {
      success: true,
      announcementId: announcement.id,
      recipientCount: activeEnrollments.length,
    };
  } catch (err: unknown) {
    console.error("Failed to create course announcement:", err);
    return { success: false, error: "An unexpected error occurred while posting the announcement." };
  }
}

/**
 * Retrieves all announcements for courses where the student has an ACTIVE enrollment.
 */
export async function getAnnouncementsForStudent(userId: string) {
  if (!userId) return [];

  try {
    const activeEnrollments = await prisma.enrollment.findMany({
      where: {
        userId,
        status: EnrollmentStatus.ACTIVE,
      },
      select: { courseId: true },
    });

    const courseIds = activeEnrollments.map((e) => e.courseId);
    if (courseIds.length === 0) return [];

    return await prisma.announcement.findMany({
      where: {
        courseId: { in: courseIds },
      },
      include: {
        course: { select: { id: true, title: true, slug: true } },
        instructor: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
  } catch (err: unknown) {
    console.error("Failed to fetch student announcements:", err);
    return [];
  }
}

/**
 * Retrieves all announcements for a specific course.
 */
export async function getCourseAnnouncements(courseId: string) {
  if (!courseId) return [];

  try {
    return await prisma.announcement.findMany({
      where: { courseId },
      include: {
        instructor: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (err: unknown) {
    console.error("Failed to fetch course announcements:", err);
    return [];
  }
}

/**
 * Retrieves student notifications list.
 */
export async function getStudentNotifications(userId: string, limit = 20) {
  if (!userId) return [];

  try {
    return await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  } catch (err: unknown) {
    console.error("Failed to fetch student notifications:", err);
    return [];
  }
}

/**
 * Gets unread notification count for a user.
 */
export async function getUnreadNotificationCount(userId: string): Promise<number> {
  if (!userId) return 0;

  try {
    return await prisma.notification.count({
      where: { userId, isRead: false },
    });
  } catch (err: unknown) {
    console.error("Failed to count unread notifications:", err);
    return 0;
  }
}

/**
 * Marks a notification as read.
 */
export async function markNotificationAsRead(userId: string, notificationId: string): Promise<boolean> {
  if (!userId || !notificationId) return false;

  try {
    const updated = await prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true },
    });
    return updated.count > 0;
  } catch (err: unknown) {
    console.error("Failed to mark notification as read:", err);
    return false;
  }
}
