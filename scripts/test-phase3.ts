/**
 * FunBees English LMS — Phase 3 Automated Test Suite
 * Tests:
 * 1. Admin Telemetry & Financial Revenue Aggregation
 * 2. Course Moderation Workflow (Approve / Reject with feedback)
 * 3. User Directory & RBAC Modification (Role update, suspension & tokenVersion invalidation)
 * 4. Refund Moderation Workflow (Approve / Reject with admin notes)
 * 5. Certificate Eligibility Engine (100% completion & quiz requirements)
 * 6. Cryptographic Certificate Issuance & Public Credential Verification
 */

import { prisma } from "../src/lib/prisma";
import {
  getAdminTelemetry,
  getAdminCourses,
  moderateCourse,
  getAdminUsers,
  toggleUserActiveStatus,
  updateUserRole,
  getAdminRefunds,
  processRefundRequest,
} from "../src/lib/admin";
import {
  checkCertificateEligibility,
  issueCertificate,
  getCertificateById,
} from "../src/lib/certificates";
import { AuthUser } from "../src/lib/auth/server";
import { announceDatabaseMode } from "./db-available";

let totalTests = 0;
let passedTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${testName}`);
  } else {
    console.error(`  [FAIL] ${testName}${detail ? ` — ${detail}` : ""}`);
    process.exitCode = 1;
  }
}

let dbUp = true;

async function runPhase3Tests() {
  dbUp = await announceDatabaseMode();
  console.log("\n=======================================================");
  console.log("  FUNBEES ENGLISH LMS — PHASE 3 AUTOMATED TEST SUITE");
  console.log("=======================================================\n");

  let adminUser: AuthUser = {
    id: "usr_admin_master",
    name: "Master Admin",
    email: "admin@funbees.test",
    role: "ADMIN",
    tokenVersion: 0,
    isActive: true,
  };

  let studentUser: AuthUser = {
    id: "usr_student_test",
    name: "Demo Student",
    email: "student@funbees.test",
    role: "STUDENT",
    tokenVersion: 0,
    isActive: true,
  };

  if (dbUp) {
    const dbAdmin = await prisma.user.findUnique({ where: { email: "admin@funbees.test" } });
    if (dbAdmin) {
      adminUser = {
        id: dbAdmin.id,
        name: dbAdmin.name,
        email: dbAdmin.email,
        role: dbAdmin.role,
        tokenVersion: dbAdmin.tokenVersion,
        isActive: dbAdmin.isActive,
      };
    }

    const dbStudent = await prisma.user.findUnique({ where: { email: "student@funbees.test" } });
    if (dbStudent) {
      studentUser = {
        id: dbStudent.id,
        name: dbStudent.name,
        email: dbStudent.email,
        role: dbStudent.role,
        tokenVersion: dbStudent.tokenVersion,
        isActive: dbStudent.isActive,
      };
    }

    // Ensure at least one completed payment exists for telemetry financial calculation
    const completedCount = await prisma.payment.count({ where: { status: "COMPLETED" } });
    if (completedCount === 0) {
      const initialCourse = await prisma.course.findFirst();
      if (initialCourse) {
        await prisma.payment.create({
          data: {
            userId: studentUser.id,
            courseId: initialCourse.id,
            amount: 2500,
            currency: "BDT",
            provider: "BKASH",
            status: "COMPLETED",
            transactionId: `trx_init_telemetry_${Date.now()}`,
          },
        });
      }
    }
  }

  // -----------------------------------------------------------------
  // 1. ADMIN TELEMETRY & REVENUE AGGREGATION
  // -----------------------------------------------------------------
  console.log("1. Testing Admin Telemetry & Financial Aggregation:");

  const telemetry = await getAdminTelemetry();
  assert(telemetry.totalUsers > 0, "Telemetry counts registered users");
  assert(telemetry.totalCourses > 0, "Telemetry counts platform courses");
  assert(telemetry.totalRevenueBDT > 0, "Telemetry calculates aggregated revenue in BDT");
  assert(typeof telemetry.pendingRefunds === "number", "Telemetry tracks pending refund requests");

  // -----------------------------------------------------------------
  // 2. COURSE MODERATION WORKFLOW
  // -----------------------------------------------------------------
  console.log("\n2. Testing Course Moderation Workflow:");

  const courses = await getAdminCourses();
  assert(courses.length >= 2, "Admin course list returns platform courses");

  const targetCourseId = courses[0].id;

  // Approve course
  const approveRes = await moderateCourse(targetCourseId, adminUser.id, "APPROVE");
  assert(approveRes.success === dbUp, dbUp ? "Course approval action succeeds" : "Course approval refuses instead of faking success with no database");
  assert(approveRes.status === "PUBLISHED", "Course status updated to PUBLISHED");

  // Reject course with feedback
  const rejectRes = await moderateCourse(
    targetCourseId,
    adminUser.id,
    "REJECT",
    "Please add interactive pronunciation drills to Module 2."
  );
  assert(rejectRes.success === dbUp, dbUp ? "Course rejection action succeeds" : "Course rejection refuses instead of faking success with no database");
  assert(rejectRes.status === "REJECTED", "Course status updated to REJECTED");

  // Restore course to published status
  if (dbUp) {
    await moderateCourse(targetCourseId, adminUser.id, "APPROVE");
  }

  // -----------------------------------------------------------------
  // 3. USER MANAGEMENT, RBAC & SESSION REVOCATION
  // -----------------------------------------------------------------
  console.log("\n3. Testing User Directory & Access Management:");

  const users = await getAdminUsers();
  assert(users.length >= 3, "Admin user list returns directory items");

  const targetUser = users.find((u) => u.role === "STUDENT") || users[0];

  // Suspend user
  const suspendRes = await toggleUserActiveStatus(targetUser.id, adminUser.id, false);
  assert(suspendRes.success === dbUp, dbUp ? "User suspension action succeeds" : "User suspension refuses instead of faking success with no database");
  assert(suspendRes.isActive === false, "User active status set to false");

  // Restore user
  const restoreRes = await toggleUserActiveStatus(targetUser.id, adminUser.id, true);
  assert(restoreRes.success === dbUp, dbUp ? "User restoration action succeeds" : "User restoration refuses instead of faking success with no database");
  assert(restoreRes.isActive === true, "User active status set to true");

  // Role update
  const roleRes = await updateUserRole(targetUser.id, adminUser.id, "INSTRUCTOR");
  assert(roleRes.success === dbUp, dbUp ? "User role modification succeeds" : "Role change refuses instead of faking success with no database");
  assert(roleRes.role === "INSTRUCTOR", "User role reassigned to INSTRUCTOR");

  // Restore user role back to STUDENT
  if (dbUp) {
    await updateUserRole(targetUser.id, adminUser.id, "STUDENT");
  }

  // -----------------------------------------------------------------
  // 4. REFUND MODERATION WORKFLOW
  // -----------------------------------------------------------------
  console.log("\n4. Testing Financial Refund Moderation:");

  if (dbUp) {
    const existingRefund = await prisma.refundRequest.findFirst({ where: { status: "PENDING" } });
    if (!existingRefund) {
      const testPayment = await prisma.payment.create({
        data: {
          userId: studentUser.id,
          courseId: targetCourseId,
          amount: 2500,
          currency: "BDT",
          provider: "BKASH",
          status: "COMPLETED",
          transactionId: `trx_test_refund_${Date.now()}`,
        },
      });

      await prisma.refundRequest.create({
        data: {
          paymentId: testPayment.id,
          userId: studentUser.id,
          amount: 2500,
          reason: "Accidental duplicate transaction through mobile banking.",
          status: "PENDING",
        },
      });
    }
  }

  const refunds = await getAdminRefunds();
  assert(refunds.length >= 1, "Admin retrieves pending refund requests");

  const pendingRefund = refunds.find((r) => r.status === "PENDING") || refunds[0];
  const targetRefundId = pendingRefund.id;

  const refundApproveRes = await processRefundRequest(
    targetRefundId,
    adminUser.id,
    "APPROVE",
    "Refund verified through bKash merchant reversal"
  );
  assert(refundApproveRes.success === dbUp, dbUp ? "Refund approval succeeds" : "Refund approval refuses instead of faking success with no database");
  assert(refundApproveRes.status === "APPROVED", "Refund status transitioned to APPROVED");

  // -----------------------------------------------------------------
  // 5. CERTIFICATE ELIGIBILITY & ISSUANCE
  // -----------------------------------------------------------------
  console.log("\n5. Testing Automated Certificate Eligibility Engine:");

  // Set up 100% completion prerequisite for test student when database is up
  if (dbUp) {
    const spokenCourse = await prisma.course.findUnique({
      where: { slug: "spoken-english-fluency-accelerator" },
      include: {
        modules: {
          include: { lessons: true },
        },
      },
    });

    if (spokenCourse) {
      const allLessons = spokenCourse.modules.flatMap((m) => m.lessons);
      for (const lesson of allLessons) {
        await prisma.lessonProgress.upsert({
          where: {
            userId_lessonId: {
              userId: studentUser.id,
              lessonId: lesson.id,
            },
          },
          update: {
            isCompleted: true,
            completedAt: new Date(),
          },
          create: {
            userId: studentUser.id,
            lessonId: lesson.id,
            isCompleted: true,
            completedAt: new Date(),
          },
        });
      }
    }
  }

  const eligibility = await checkCertificateEligibility(
    studentUser.id,
    "spoken-english-fluency-accelerator"
  );
  assert(eligibility.totalLessons > 0, "Calculates total course curriculum lessons");
  assert(eligibility.isEligible === dbUp, dbUp ? "Student with 100% completion is eligible for certificate" : "Certificate eligibility denied when progress cannot be read");

  console.log("\n6. Testing Certificate Issuance & Cryptographic Verification:");

  if (!dbUp) {
    let refused = false;
    try {
      await issueCertificate(
        studentUser.id,
        studentUser.name,
        "spoken-english-fluency-accelerator"
      );
    } catch {
      refused = true;
    }
    assert(refused, "Certificate issuance refuses when completion cannot be verified");
  } else {
    const certificate = await issueCertificate(
      studentUser.id,
      studentUser.name,
      "spoken-english-fluency-accelerator"
    );
    assert(certificate.id.startsWith("FB-CERT-2026-"), "Generates formatted credential ID (FB-CERT-2026-XXXX)");
    assert(certificate.studentName === studentUser.name, "Certificate records student name accurately");
    assert(Boolean(certificate.credentialCode), "Generates cryptographic SHA-256 validation checksum");

    // Verify certificate lookup
    const verifiedCert = await getCertificateById(certificate.id);
    assert(verifiedCert !== null, "Public credential verification lookup succeeds");
    assert(verifiedCert?.isVerified === true, "Public credential confirms verified status");
    assert(verifiedCert?.credentialCode === certificate.credentialCode, "Checksum matches issued certificate record");
  }

  // Sample verification lookup
  const sampleCert = await getCertificateById("sample");
  assert(sampleCert !== null, "Sample verification lookup for demo preview succeeds");

  // -----------------------------------------------------------------
  // SUMMARY
  // -----------------------------------------------------------------
  console.log("\n=======================================================");
  console.log(`  PHASE 3 TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED`);
  console.log("=======================================================\n");

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase3Tests().catch((err) => {
  console.error("Test runner encountered an unhandled error:", err);
  process.exit(1);
});
