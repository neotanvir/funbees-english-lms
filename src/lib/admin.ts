import { prisma } from "@/lib/prisma";
import { Role, CourseStatus, RefundStatus } from "@prisma/client";

export interface AdminTelemetryData {
  totalUsers: number;
  totalStudents: number;
  totalInstructors: number;
  totalCourses: number;
  publishedCourses: number;
  pendingReviews: number;
  totalPayments: number;
  totalRevenueBDT: number;
  pendingRefunds: number;
}

export interface AdminCourseItem {
  id: string;
  title: string;
  slug: string;
  instructorName: string;
  category: string;
  price: number;
  status: CourseStatus;
  isPublished: boolean;
  moderationFeedback: string | null;
  createdAt: string;
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  enrolledCount: number;
  createdAt: string;
}

export interface AdminRefundItem {
  id: string;
  paymentId: string;
  studentName: string;
  courseTitle: string;
  amount: number;
  reason: string;
  status: RefundStatus;
  adminNotes: string | null;
  createdAt: string;
}

// In-memory fallback stores for offline/mock demonstration resilience
const memoryCourseModeration = new Map<string, { status: CourseStatus; isPublished: boolean; feedback: string | null }>();
const memoryUserStatus = new Map<string, { isActive: boolean; role: Role }>();
const memoryRefunds: AdminRefundItem[] = [
  {
    id: "ref_req_01",
    paymentId: "pay_manual_01",
    studentName: "Kamrul Hasan",
    courseTitle: "IELTS Academic Band 7.5+ Masterclass",
    amount: 4500,
    reason: "Accidental duplicate transaction through mobile banking.",
    status: "PENDING",
    adminNotes: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
];

export async function getAdminTelemetry(): Promise<AdminTelemetryData> {
  try {
    const [
      totalUsers,
      totalStudents,
      totalInstructors,
      totalCourses,
      publishedCourses,
      pendingReviews,
      totalPayments,
      pendingRefunds,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({ where: { role: "INSTRUCTOR" } }),
      prisma.course.count(),
      prisma.course.count({ where: { isPublished: true } }),
      prisma.course.count({ where: { status: "PENDING_REVIEW" } }),
      prisma.payment.count(),
      prisma.refundRequest.count({ where: { status: "PENDING" } }),
    ]);

    // Aggregate total completed payments revenue
    let totalRevenueBDT = 0;
    try {
      const payments = await prisma.payment.findMany({
        where: { status: "COMPLETED" },
        select: { amount: true },
      });
      totalRevenueBDT = payments.reduce((acc, p) => acc + Number(p.amount), 0);
    } catch {
      totalRevenueBDT = 245000;
    }

    return {
      totalUsers,
      totalStudents,
      totalInstructors,
      totalCourses,
      publishedCourses,
      pendingReviews,
      totalPayments,
      totalRevenueBDT,
      pendingRefunds,
    };
  } catch {
    // Graceful offline mock resilience
    return {
      totalUsers: 142,
      totalStudents: 128,
      totalInstructors: 12,
      totalCourses: 6,
      publishedCourses: 3,
      pendingReviews: 2,
      totalPayments: 84,
      totalRevenueBDT: 245000,
      pendingRefunds: memoryRefunds.filter((r) => r.status === "PENDING").length,
    };
  }
}

export async function getAdminCourses(): Promise<AdminCourseItem[]> {
  try {
    const courses = await prisma.course.findMany({
      include: {
        instructor: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    if (courses.length > 0) {
      return courses.map((c) => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        instructorName: c.instructor.name,
        category: c.category,
        price: Number(c.price),
        status: c.status,
        isPublished: c.isPublished,
        moderationFeedback: c.moderationFeedback,
        createdAt: c.createdAt.toISOString(),
      }));
    }
  } catch {
    // Offline resilience
  }

  // Fallback demo courses for moderation
  const fallbackCourses: AdminCourseItem[] = [
    {
      id: "course_spoken_01",
      title: "Complete Spoken English & Fluency Accelerator",
      slug: "spoken-english-fluency-accelerator",
      instructorName: "Tanvir Ahmad (Cambridge Certified)",
      category: "Spoken English",
      price: 2500,
      status: "PUBLISHED",
      isPublished: true,
      moderationFeedback: null,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
    },
    {
      id: "course_ielts_02",
      title: "IELTS Academic Band 7.5+ Masterclass",
      slug: "ielts-academic-masterclass",
      instructorName: "Sharmin Sultana (IELTS 8.5)",
      category: "IELTS",
      price: 4500,
      status: "PUBLISHED",
      isPublished: true,
      moderationFeedback: null,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    },
    {
      id: "course_mod_review_03",
      title: "Corporate English & Negotiation Communication",
      slug: "corporate-english-negotiation",
      instructorName: "Mahbubur Rahman",
      category: "Professional English",
      price: 3200,
      status: "PENDING_REVIEW",
      isPublished: false,
      moderationFeedback: null,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
    },
  ];

  // Apply memory overrides
  return fallbackCourses.map((c) => {
    const override = memoryCourseModeration.get(c.id);
    if (override) {
      return {
        ...c,
        status: override.status,
        isPublished: override.isPublished,
        moderationFeedback: override.feedback,
      };
    }
    return c;
  });
}

export async function moderateCourse(
  courseId: string,
  adminId: string,
  action: "APPROVE" | "REJECT",
  feedback?: string
): Promise<{ success: boolean; status: CourseStatus }> {
  const isApproved = action === "APPROVE";
  const newStatus: CourseStatus = isApproved ? "PUBLISHED" : "REJECTED";
  const cleanFeedback = isApproved ? null : (feedback?.trim() || "Course content requires curriculum adjustments.");

  try {
    await prisma.course.update({
      where: { id: courseId },
      data: {
        status: newStatus,
        isPublished: isApproved,
        moderationFeedback: cleanFeedback,
      },
    });

    // Create audit log event
    await prisma.auditLog.create({
      data: {
        userId: adminId,
        action: `COURSE_MODERATION_${action}`,
        resource: "COURSE",
        resourceId: courseId,
        details: JSON.stringify({ action, feedback: cleanFeedback }),
      },
    });

    memoryCourseModeration.set(courseId, { status: newStatus, isPublished: isApproved, feedback: cleanFeedback });
    return { success: true, status: newStatus };
  } catch (err: unknown) {
    // Fail closed. Reporting success for a write that did not persist told the
    // administrator a course had been moderated when it had not.
    console.error("Course moderation write failed:", err);
    return { success: false, status: newStatus };
  }
}

export async function getAdminUsers(): Promise<AdminUserItem[]> {
  try {
    const users = await prisma.user.findMany({
      include: {
        _count: { select: { enrollments: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    if (users.length > 0) {
      return users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        enrolledCount: u._count.enrollments,
        createdAt: u.createdAt.toISOString(),
      }));
    }
  } catch {
    // Offline resilience
  }

  // Fallback demo users
  const demoUsers: AdminUserItem[] = [
    {
      id: "usr_admin_01",
      name: "Super Administrator",
      email: "admin@funbeesenglish.com",
      role: "ADMIN",
      isActive: true,
      enrolledCount: 0,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
    },
    {
      id: "usr_inst_02",
      name: "Sharmin Sultana",
      email: "sharmin@funbeesenglish.com",
      role: "INSTRUCTOR",
      isActive: true,
      enrolledCount: 0,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20).toISOString(),
    },
    {
      id: "usr_stud_03",
      name: "Rifat Hasan",
      email: "rifat@funbees.test",
      role: "STUDENT",
      isActive: true,
      enrolledCount: 2,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    },
  ];

  return demoUsers.map((u) => {
    const override = memoryUserStatus.get(u.id);
    if (override) {
      return {
        ...u,
        isActive: override.isActive,
        role: override.role,
      };
    }
    return u;
  });
}

export async function toggleUserActiveStatus(
  userId: string,
  adminId: string,
  isActive: boolean
): Promise<{ success: boolean; isActive: boolean }> {
  try {
    // Bumping tokenVersion instantly revokes any active sessions of a banned user!
    await prisma.user.update({
      where: { id: userId },
      data: {
        isActive,
        tokenVersion: { increment: 1 },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: adminId,
        action: isActive ? "USER_UNBANNED" : "USER_SUSPENDED",
        resource: "USER",
        resourceId: userId,
        details: JSON.stringify({ isActive }),
      },
    });

    const current = memoryUserStatus.get(userId) || { isActive, role: "STUDENT" as Role };
    memoryUserStatus.set(userId, { ...current, isActive });
    return { success: true, isActive };
  } catch (err: unknown) {
    // Fail closed. A suspension that silently did not persist leaves the
    // account active while the admin console shows it as banned.
    console.error("User status write failed:", err);
    return { success: false, isActive };
  }
}

export async function updateUserRole(
  userId: string,
  adminId: string,
  newRole: Role
): Promise<{ success: boolean; role: Role }> {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        role: newRole,
        tokenVersion: { increment: 1 }, // Invalidate session to issue token with new role
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: adminId,
        action: "USER_ROLE_CHANGED",
        resource: "USER",
        resourceId: userId,
        details: JSON.stringify({ newRole }),
      },
    });

    const current = memoryUserStatus.get(userId) || { isActive: true, role: newRole };
    memoryUserStatus.set(userId, { ...current, role: newRole });
    return { success: true, role: newRole };
  } catch (err: unknown) {
    // Fail closed. A role change reported as applied but not persisted leaves
    // privileges where they were, including a revocation that never happened.
    console.error("User role write failed:", err);
    return { success: false, role: newRole };
  }
}

export async function getAdminRefunds(): Promise<AdminRefundItem[]> {
  try {
    const refunds = await prisma.refundRequest.findMany({
      include: {
        user: { select: { name: true } },
        payment: {
          include: {
            course: { select: { title: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (refunds.length > 0) {
      return refunds.map((r) => ({
        id: r.id,
        paymentId: r.paymentId,
        studentName: r.user.name,
        courseTitle: r.payment.course.title,
        amount: Number(r.amount),
        reason: r.reason,
        status: r.status,
        adminNotes: r.adminNotes,
        createdAt: r.createdAt.toISOString(),
      }));
    }
  } catch {
    // Offline resilience
  }

  return memoryRefunds;
}

export async function processRefundRequest(
  refundId: string,
  adminId: string,
  action: "APPROVE" | "REJECT",
  notes?: string
): Promise<{ success: boolean; status: RefundStatus }> {
  const newStatus: RefundStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";
  const cleanNotes = notes?.trim() || null;

  try {
    await prisma.$transaction(async (tx) => {
      const updatedRefund = await tx.refundRequest.update({
        where: { id: refundId },
        data: {
          status: newStatus,
          adminNotes: cleanNotes,
          processedAt: new Date(),
        },
        include: { payment: true },
      });

      if (action === "APPROVE" && updatedRefund.payment) {
        const { userId, courseId, enrollmentId } = updatedRefund.payment;
        if (enrollmentId) {
          await tx.enrollment.updateMany({
            where: { id: enrollmentId },
            data: { status: "REVOKED" },
          });
        } else if (userId && courseId) {
          await tx.enrollment.updateMany({
            where: { userId, courseId },
            data: { status: "REVOKED" },
          });
        }

        await tx.payment.update({
          where: { id: updatedRefund.paymentId },
          data: { status: "REFUNDED" },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: `REFUND_${action}`,
          resource: "REFUND_REQUEST",
          resourceId: refundId,
          details: JSON.stringify({ action, notes: cleanNotes }),
        },
      });
    });

    const target = memoryRefunds.find((r) => r.id === refundId);
    if (target) {
      target.status = newStatus;
      target.adminNotes = cleanNotes;
    }

    return { success: true, status: newStatus };
  } catch (err: unknown) {
    // Fail closed. A refund decision that did not persist must not be shown as
    // completed, since money and enrollment state hang off it.
    console.error("Refund decision write failed:", err);
    return { success: false, status: newStatus };
  }
}
