import { prisma } from "@/lib/prisma";
import { AuthUser } from "@/lib/auth/server";

export interface LiveClassItem {
  id: string;
  courseId: string;
  courseTitle: string;
  instructorName: string;
  title: string;
  description: string;
  startTime: string; // ISO string
  endTime: string;   // ISO string
  meetingProvider: "ZOOM" | "GOOGLE_MEET" | "CUSTOM_LINK";
  meetingUrl: string | null; // Protected: only revealed to authorized attendees
  status: "SCHEDULED" | "LIVE" | "COMPLETED" | "CANCELLED";
  isEnrolled: boolean;
}

// In-memory store for newly scheduled classes during demo/offline
const memoryLiveClasses: LiveClassItem[] = [
  {
    id: "live_cls_01",
    courseId: "course_spoken_01",
    courseTitle: "Complete Spoken English & Fluency Accelerator",
    instructorName: "Tanvir Ahmad (Cambridge Certified)",
    title: "Weekly Speaking Clinic & Live Accent Q&A",
    description: "Interactive pronunciation drills, real-time feedback on speaking hesitation, and breakout conversation groups.",
    startTime: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(), // Tomorrow
    endTime: new Date(Date.now() + 1000 * 60 * 60 * 25.5).toISOString(),
    meetingProvider: "ZOOM",
    meetingUrl: "https://zoom.us/j/9988776655?pwd=SecureFunBeesMeetingPasscode",
    status: "SCHEDULED",
    isEnrolled: true,
  },
  {
    id: "live_cls_02",
    courseId: "course_ielts_02",
    courseTitle: "IELTS Academic Band 7.5+ Masterclass",
    instructorName: "Sharmin Sultana (IELTS 8.5)",
    title: "IELTS Speaking Part 2 & 3 Mock Live Practice",
    description: "Live cue card analysis, band 8+ vocabulary modeling, and individual simulated examiner rounds.",
    startTime: new Date(Date.now() + 1000 * 60 * 60 * 48).toISOString(), // In 2 days
    endTime: new Date(Date.now() + 1000 * 60 * 60 * 50).toISOString(),
    meetingProvider: "GOOGLE_MEET",
    meetingUrl: "https://meet.google.com/abc-funb-ees",
    status: "SCHEDULED",
    isEnrolled: false,
  },
];

export async function getLiveClassesForUser(user: AuthUser | null): Promise<LiveClassItem[]> {
  const enrolledCourseIds = new Set<string>();

  if (user) {
    if (user.role === "ADMIN") {
      // Admins have access to all
    } else {
      try {
        const enrollments = await prisma.enrollment.findMany({
          where: { userId: user.id, status: "ACTIVE" },
          select: { courseId: true },
        });
        enrollments.forEach((e) => enrolledCourseIds.add(e.courseId));
      } catch (err: unknown) {
        // Fail closed. Seeding a course id here handed every signed-in user the
        // meeting link for that course whenever this lookup failed.
        console.error("Enrollment lookup failed; no course will be unmasked:", err);
      }
    }
  }

  // Try DB retrieval
  try {
    const dbClasses = await prisma.liveClass.findMany({
      include: {
        course: { select: { title: true } },
        instructor: { select: { name: true } },
      },
      orderBy: { startTime: "asc" },
    });

    if (dbClasses.length > 0) {
      return dbClasses.map((c) => {
        const isAuthorized =
          user?.role === "ADMIN" ||
          (user?.role === "INSTRUCTOR" && c.instructorId === user.id) ||
          enrolledCourseIds.has(c.courseId);

        return {
          id: c.id,
          courseId: c.courseId,
          courseTitle: c.course.title,
          instructorName: c.instructor.name,
          title: c.title,
          description: c.description || "",
          startTime: c.startTime.toISOString(),
          endTime: c.endTime.toISOString(),
          meetingProvider: c.meetingProvider as LiveClassItem["meetingProvider"],
          // CRITICAL: Protect meetingUrl against unauthorized access
          meetingUrl: isAuthorized ? c.meetingUrl : null,
          status: c.status as LiveClassItem["status"],
          isEnrolled: isAuthorized,
        };
      });
    }
  } catch {
    // Offline resilience fallback
  }

  // Filter memory store with authorization masking
  return memoryLiveClasses.map((item) => {
    // The memory records carry no instructorId, so course ownership cannot be
    // established on this path. A blanket INSTRUCTOR grant therefore exposed
    // every meeting link to any instructor; only ADMIN and a confirmed
    // enrollment unmask it here.
    const isAuthorized =
      user?.role === "ADMIN" || enrolledCourseIds.has(item.courseId);

    return {
      ...item,
      meetingUrl: isAuthorized ? item.meetingUrl : null,
      isEnrolled: isAuthorized,
    };
  });
}

export async function createLiveClassRecord(params: {
  courseId: string;
  instructorId: string;
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  meetingProvider: "ZOOM" | "GOOGLE_MEET" | "CUSTOM_LINK";
  meetingUrl: string;
}): Promise<LiveClassItem> {
  // Validate basic timing
  if (params.endTime <= params.startTime) {
    throw new Error("End time must be after start time");
  }

  // Validate meeting URL scheme via robust URL parsing
  try {
    const parsedUrl = new URL(params.meetingUrl.trim());
    if (parsedUrl.protocol !== "https:") {
      throw new Error("Meeting URL must use secure HTTPS protocol");
    }
  } catch {
    throw new Error("Meeting URL must be a valid secure HTTPS link");
  }

  // Verify course ownership & actor authorization when database is available
  let isDbOnline = true;
  let course: { id: string; instructorId: string } | null = null;
  let actor: { id: string; role: string } | null = null;

  try {
    course = await prisma.course.findUnique({
      where: { id: params.courseId },
      select: { id: true, instructorId: true },
    });
    if (course) {
      actor = await prisma.user.findUnique({
        where: { id: params.instructorId },
        select: { id: true, role: true },
      });
    }
  } catch {
    isDbOnline = false;
  }

  if (isDbOnline) {
    if (!course) {
      throw new Error("Course not found");
    }
    if (actor?.role !== "ADMIN" && course.instructorId !== params.instructorId) {
      throw new Error("Unauthorized: Instructor does not own this course");
    }

    const created = await prisma.liveClass.create({
      data: {
        courseId: params.courseId,
        instructorId: params.instructorId,
        title: params.title,
        description: params.description,
        startTime: params.startTime,
        endTime: params.endTime,
        meetingProvider: params.meetingProvider,
        meetingUrl: params.meetingUrl,
        status: "SCHEDULED",
      },
      include: {
        course: { select: { title: true } },
        instructor: { select: { name: true } },
      },
    });

    return {
      id: created.id,
      courseId: created.courseId,
      courseTitle: created.course.title,
      instructorName: created.instructor.name,
      title: created.title,
      description: created.description || "",
      startTime: created.startTime.toISOString(),
      endTime: created.endTime.toISOString(),
      meetingProvider: created.meetingProvider as LiveClassItem["meetingProvider"],
      meetingUrl: created.meetingUrl,
      status: created.status as LiveClassItem["status"],
      isEnrolled: true,
    };
  }

  // Offline fallback if database is completely offline
  const fallbackItem: LiveClassItem = {
    id: `live_dyn_${Date.now()}`,
    courseId: params.courseId,
    courseTitle: "Spoken English & Fluency Accelerator",
    instructorName: "Instructor Session",
    title: params.title,
    description: params.description,
    startTime: params.startTime.toISOString(),
    endTime: params.endTime.toISOString(),
    meetingProvider: params.meetingProvider,
    meetingUrl: params.meetingUrl,
    status: "SCHEDULED",
    isEnrolled: true,
  };
  memoryLiveClasses.push(fallbackItem);
  return fallbackItem;
}
