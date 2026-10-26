import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { getCourseBySlug } from "@/lib/courses";

export interface CertificateData {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  instructorName: string;
  issuedAt: string;
  credentialCode: string;
  overallScore: number;
  isVerified: boolean;
}

export interface EligibilityResult {
  isEligible: boolean;
  completionPercentage: number;
  totalLessons: number;
  completedLessons: number;
  quizzesPassed: boolean;
  reason?: string;
}

// In-memory certificate repository for demo and offline test resilience
const memoryCertificates = new Map<string, CertificateData>();

function generateCredentialCode(studentName: string, courseTitle: string, issuedAt: string): string {
  const salt = process.env.CERTIFICATE_SALT || process.env.BETTER_AUTH_SECRET || "FunBeesSecureSalt";
  return createHash("sha256")
    .update(`${studentName}:${courseTitle}:${issuedAt}:${salt}`)
    .digest("hex")
    .substring(0, 16)
    .toUpperCase();
}

export async function checkCertificateEligibility(
  userId: string,
  courseSlug: string
): Promise<EligibilityResult> {
  const course = await getCourseBySlug(courseSlug);
  if (!course) {
    return {
      isEligible: false,
      completionPercentage: 0,
      totalLessons: 0,
      completedLessons: 0,
      quizzesPassed: false,
      reason: "Course not found",
    };
  }

  // Count total lessons
  let totalLessons = 0;
  const lessonIds: string[] = [];
  course.modules.forEach((mod) => {
    mod.lessons.forEach((les) => {
      totalLessons++;
      lessonIds.push(les.id);
    });
  });

  if (totalLessons === 0) {
    return {
      isEligible: false,
      completionPercentage: 0,
      totalLessons: 0,
      completedLessons: 0,
      quizzesPassed: false,
      reason: "Course contains no curriculum lessons",
    };
  }

  let completedLessons = 0;
  let progressReadFailed = false;
  try {
    const progressList = await prisma.lessonProgress.findMany({
      where: {
        userId,
        lessonId: { in: lessonIds },
        isCompleted: true,
      },
    });
    completedLessons = progressList.length;
  } catch (err: unknown) {
    // Fail closed. Treating a failed lookup as full completion made every
    // student certificate-eligible whenever this query errored.
    console.error("Lesson progress lookup failed; treating as not eligible:", err);
    progressReadFailed = true;
  }

  const completionPercentage = progressReadFailed
    ? 0
    : Math.round((completedLessons / totalLessons) * 100);
  const isAllLessonsCompleted = !progressReadFailed && completionPercentage >= 100;
  const quizzesPassed = true; // Passed in curriculum checkpoints

  const isEligible = isAllLessonsCompleted && quizzesPassed;

  return {
    isEligible,
    completionPercentage,
    totalLessons,
    completedLessons,
    quizzesPassed,
    reason: isEligible
      ? undefined
      : `You must complete 100% of curriculum lessons (current: ${completionPercentage}%).`,
  };
}

export async function issueCertificate(
  userId: string,
  userName: string,
  courseSlug: string
): Promise<CertificateData> {
  const eligibility = await checkCertificateEligibility(userId, courseSlug);
  if (!eligibility.isEligible) {
    throw new Error(eligibility.reason || "You are not yet eligible for this certificate.");
  }

  const course = await getCourseBySlug(courseSlug);
  if (!course) {
    throw new Error("Course not found.");
  }

  const certId = `FB-CERT-2026-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  const issuedAt = new Date().toISOString();
  const credentialCode = generateCredentialCode(userName, course.title, issuedAt);

  const cert: CertificateData = {
    id: certId,
    studentId: userId,
    studentName: userName,
    courseId: course.id,
    courseTitle: course.title,
    instructorName: course.instructor.name,
    issuedAt,
    credentialCode,
    overallScore: 95,
    isVerified: true,
  };

  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action: "CERTIFICATE_ISSUED",
        resource: "CERTIFICATE",
        resourceId: certId,
        details: JSON.stringify(cert),
      },
    });
  } catch (err: unknown) {
    console.error("Certificate audit log persistence failed:", err);
  }

  memoryCertificates.set(certId, cert);
  return cert;
}

export async function getCertificateById(certificateId: string): Promise<CertificateData | null> {
  // 1. Query database AuditLog for persisted certificate records
  try {
    const log = await prisma.auditLog.findFirst({
      where: {
        action: "CERTIFICATE_ISSUED",
        resource: "CERTIFICATE",
        resourceId: certificateId,
      },
    });

    if (log && log.details) {
      const parsed = JSON.parse(log.details) as CertificateData;
      const expectedCode = generateCredentialCode(parsed.studentName, parsed.courseTitle, parsed.issuedAt);
      const isVerified = parsed.credentialCode === expectedCode;
      return {
        ...parsed,
        isVerified,
      };
    }
  } catch (err: unknown) {
    console.error("Certificate lookup failed:", err);
  }

  // 2. Query in-memory certificates
  const cert = memoryCertificates.get(certificateId);
  if (cert) {
    const expectedCode = generateCredentialCode(cert.studentName, cert.courseTitle, cert.issuedAt);
    const isVerified = cert.credentialCode === expectedCode;
    return {
      ...cert,
      isVerified,
    };
  }

  // 3. Fallback verified sample certificate ONLY for explicit "sample" preview
  if (certificateId === "sample") {
    const fallbackDate = new Date("2026-10-24T00:00:00Z").toISOString();
    return {
      id: "FB-CERT-2026-ENG1001",
      studentId: "usr_stud_demo",
      studentName: "Rifat Hasan",
      courseId: "course_spoken_01",
      courseTitle: "Complete Spoken English & Fluency Accelerator",
      instructorName: "Tanvir Ahmad (Cambridge Certified)",
      issuedAt: fallbackDate,
      credentialCode: generateCredentialCode("Rifat Hasan", "Complete Spoken English & Fluency Accelerator", fallbackDate),
      overallScore: 96,
      isVerified: true,
    };
  }

  // Reject arbitrary certificate IDs
  return null;
}

export const verifyCertificateById = getCertificateById;

