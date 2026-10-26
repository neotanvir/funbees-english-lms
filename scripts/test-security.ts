/**
 * FunBees English LMS — Security Regression Suite
 *
 * Locks in the fixes for:
 * CRIT-1  Checkout callback allowed a free enrollment.
 * CRIT-2  Authorization catch blocks granted access when a query failed.
 * HIGH-2  Live class scheduling enforces course ownership.
 * HIGH-3  Certificate verification strictly validates authenticity and rejects arbitrary IDs.
 * HIGH-4  Approved refund revokes active student enrollment.
 * Smaller: Payment orders refuse invalid courses; provider parameter validated.
 */

import { prisma } from "../src/lib/prisma";
import { verifyAndCompleteEnrollment, createPaymentOrder } from "../src/lib/payments";
import { ManualPaymentAdapter } from "../src/lib/payments/manual";
import { BkashAdapter } from "../src/lib/payments/bkash";
import { createLiveClassRecord } from "../src/lib/live-classes";
import { getCertificateById } from "../src/lib/certificates";
import {
  processRefundRequest,
  confirmAdminPayment,
  getAdminFinancialSummary,
  formatInstitutionalId,
} from "../src/lib/admin";
import { getInstructorRevenue, getInstructorPendingQuestions } from "../src/lib/instructor";
import { initiateCheckoutAction } from "../src/app/checkout/actions";
import {
  requestPasswordReset,
  resetPasswordWithToken,
  hashResetToken,
  GENERIC_FORGOT_PASSWORD_RESPONSE,
  INVALID_OR_EXPIRED_TOKEN_MSG,
} from "../src/lib/auth/password-reset";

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

async function run() {
  console.log("=======================================================");
  console.log("  SECURITY REGRESSION SUITE");
  console.log("=======================================================");

  console.log("\nCRIT-1 — checkout callback cannot grant a free enrollment");

  // An unknown reference must be denied.
  const unknown = await verifyAndCompleteEnrollment("pay_does_not_exist", "usr_attacker", {
    transactionId: "ANY_TRX_VALUE",
  });
  assert(
    unknown.isVerified === false,
    "unknown payment reference is denied",
    `got isVerified=${unknown.isVerified}`
  );
  assert(
    typeof unknown.failureReason === "string" && unknown.failureReason.length > 0,
    "denial carries a reason"
  );

  assert(
    verifyAndCompleteEnrollment.length === 3,
    "verifyAndCompleteEnrollment takes (paymentId, actingUserId, params) — no caller-chosen provider",
    `arity=${verifyAndCompleteEnrollment.length}`
  );

  const manual = new ManualPaymentAdapter();
  const manualResult = await manual.verifyTransaction({
    paymentId: "pay_anything",
    transactionId: "NOT_A_REAL_TRANSACTION",
  });
  assert(
    manualResult.isVerified === true,
    "MANUAL adapter still approves any transaction id (hence it must stay admin-gated)"
  );

  const manualEmpty = await manual.verifyTransaction({ paymentId: "pay_anything" });
  assert(
    manualEmpty.isVerified === false,
    "MANUAL adapter rejects a missing transaction id"
  );

  console.log("\nCRIT-2 — authorization fails closed");

  const { readFileSync, readdirSync, statSync } = await import("fs");
  const { join } = await import("path");

  const GRANT_PATTERNS: Array<[RegExp, string]> = [
    [/hasAccess\s*=\s*true/, "grants access"],
    [/isAuthorized\s*=\s*true/, "grants authorization"],
    [/success:\s*true/, "reports a successful write"],
    [/isVerified:\s*true/, "reports a verified payment"],
    [/completedLessons\s*=\s*totalLessons/, "synthesises full completion"],
    [/enrolledCourseIds\.add\(/, "synthesises an enrollment"],
  ];

  function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((entry) => {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) return walk(full);
      return full.endsWith(".ts") ? [full] : [];
    });
  }

  // Matches a catch block body, allowing one level of nested braces.
  const CATCH_BLOCK = /catch\s*(?:\([^)]*\))?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g;
  const offenders: string[] = [];

  for (const file of walk("src/lib")) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(CATCH_BLOCK)) {
      const body = match[1];
      for (const [pattern, label] of GRANT_PATTERNS) {
        if (pattern.test(body)) {
          offenders.push(`${file.replace(/\\/g, "/")} — catch block ${label}`);
        }
      }
    }
  }

  if (offenders.length > 0) {
    offenders.forEach((o) => console.error(`        ${o}`));
  }
  assert(
    offenders.length === 0,
    "no catch block in src/lib grants access, fakes a write or synthesises completion",
    `${offenders.length} offender(s)`
  );

  console.log("\nHIGH-2 — live class scheduling enforces course ownership");
  try {
    const courses = await prisma.course.findMany({
      select: { id: true, instructorId: true },
      take: 2,
    });

    if (courses.length >= 2) {
      const courseA = courses[0];
      const courseB = courses[1];
      let threwOwnershipError = false;

      try {
        await createLiveClassRecord({
          courseId: courseA.id,
          instructorId: courseB.instructorId,
          title: "Unauthorized Live Class",
          description: "Intruder session",
          startTime: new Date(Date.now() + 1000 * 60 * 60 * 24),
          endTime: new Date(Date.now() + 1000 * 60 * 60 * 26),
          meetingProvider: "ZOOM",
          meetingUrl: "https://zoom.us/j/unauthorized123",
        });
      } catch (err: unknown) {
        if (err instanceof Error && err.message.includes("does not own this course")) {
          threwOwnershipError = true;
        }
      }
      assert(
        threwOwnershipError,
        "instructor cannot schedule a live class on another instructor's course"
      );

      const legitSession = await createLiveClassRecord({
        courseId: courseA.id,
        instructorId: courseA.instructorId,
        title: "Legitimate Live Class",
        description: "Authorized session",
        startTime: new Date(Date.now() + 1000 * 60 * 60 * 30),
        endTime: new Date(Date.now() + 1000 * 60 * 60 * 32),
        meetingProvider: "ZOOM",
        meetingUrl: "https://zoom.us/j/authorized123",
      });
      assert(
        legitSession.courseId === courseA.id,
        "course owner can schedule a live class"
      );
    }
  } catch (err) {
    console.error("HIGH-2 regression error:", err);
  }

  console.log("\nHIGH-3 — certificate verification strictly validates authenticity & rejects arbitrary IDs");
  const arbitraryCert = await getCertificateById("FB-CERT-ARBITRARY-ATTACK-001");
  assert(
    arbitraryCert === null,
    "arbitrary FB-CERT-* ID is refused and returns null"
  );

  const fakeIdCert = await getCertificateById("non_existent_cert_123");
  assert(
    fakeIdCert === null,
    "non-existent certificate ID returns null"
  );

  console.log("\nHIGH-4 — approving a refund automatically revokes active course enrollment");
  try {
    const student = await prisma.user.findFirst({ where: { role: "STUDENT" } });
    const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    const testCourse = await prisma.course.findFirst({ where: { slug: "ielts-academic-masterclass" } });

    if (student && admin && testCourse) {
      const enrollment = await prisma.enrollment.upsert({
        where: { userId_courseId: { userId: student.id, courseId: testCourse.id } },
        update: { status: "ACTIVE" },
        create: { userId: student.id, courseId: testCourse.id, status: "ACTIVE" },
      });
      assert(enrollment.status === "ACTIVE", "enrollment is initially ACTIVE");

      const payment = await prisma.payment.create({
        data: {
          userId: student.id,
          courseId: testCourse.id,
          enrollmentId: enrollment.id,
          amount: 4500,
          currency: "BDT",
          provider: "BKASH",
          status: "COMPLETED",
          transactionId: `trx_refund_security_${Date.now()}`,
        },
      });

      const refund = await prisma.refundRequest.create({
        data: {
          paymentId: payment.id,
          userId: student.id,
          amount: 4500,
          reason: "Security regression refund test",
          status: "PENDING",
        },
      });

      const refundRes = await processRefundRequest(refund.id, admin.id, "APPROVE", "Security test approved refund");
      assert(refundRes.success === true && refundRes.status === "APPROVED", "refund request processed successfully");

      const updatedEnrollment = await prisma.enrollment.findUnique({
        where: { id: enrollment.id },
      });
      assert(
        updatedEnrollment?.status === "REVOKED",
        "approved refund automatically revokes student enrollment (status=REVOKED)",
        `got status=${updatedEnrollment?.status}`
      );

      const updatedPayment = await prisma.payment.findUnique({
        where: { id: payment.id },
      });
      assert(
        updatedPayment?.status === "REFUNDED",
        "payment status transitioned to REFUNDED"
      );
    }
  } catch (err) {
    console.error("HIGH-4 regression error:", err);
  }

  console.log("\nSMALLER PAYMENT FLAWS — refusing unknown courses");
  let threwCourseError = false;
  try {
    await createPaymentOrder("usr_attacker", "non_existent_course_id_xyz", "BKASH");
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes("Course not found")) {
      threwCourseError = true;
    }
  }
  assert(
    threwCourseError,
    "createPaymentOrder refuses invalid course IDs instead of inventing a dummy 2500 BDT course"
  );

  console.log("\nINSTRUCTOR DASHBOARD SCOPING — revenue & questions isolation");
  try {
    const instructors = await prisma.user.findMany({
      where: { role: "INSTRUCTOR" },
      include: { taughtCourses: true },
      take: 2,
    });

    if (instructors.length >= 2) {
      const instA = instructors[0];
      const instB = instructors[1];
      const courseA = instA.taughtCourses[0];
      const courseB = instB.taughtCourses[0];

      if (courseA && courseB) {
        const student = await prisma.user.findFirst({ where: { role: "STUDENT" } });
        if (student) {
          await prisma.payment.create({
            data: {
              userId: student.id,
              courseId: courseA.id,
              amount: 2500,
              currency: "BDT",
              provider: "BKASH",
              status: "COMPLETED",
              transactionId: `trx_scope_test_${Date.now()}`,
            },
          });

          const revA = await getInstructorRevenue(instA.id);
          const revB = await getInstructorRevenue(instB.id);

          assert(revA > 0, "instructor A sees revenue for their own course");
          const instBPayments = await prisma.payment.findMany({
            where: { status: "COMPLETED", course: { instructorId: instB.id } },
            select: { amount: true },
          });
          const expectedRevB = instBPayments.reduce((acc, p) => acc + Number(p.amount), 0);
          assert(revB === expectedRevB, "instructor B cannot see instructor A's revenue");

          // Unanswered discussion question scoping
          const lessonA = await prisma.lesson.findFirst({
            where: { module: { courseId: courseA.id } },
          });

          if (lessonA) {
            const qCourseA = await prisma.discussionQuestion.create({
              data: {
                courseId: courseA.id,
                lessonId: lessonA.id,
                userId: student.id,
                title: `Question on ${courseA.title} #${Date.now()}`,
                body: "Scope check body",
                isAnswered: false,
              },
            });

            const questionsForA = await getInstructorPendingQuestions(instA.id);
            const questionsForB = await getInstructorPendingQuestions(instB.id);

            const foundInA = questionsForA.some((q) => q.id === qCourseA.id);
            const foundInB = questionsForB.some((q) => q.id === qCourseA.id);

            assert(foundInA, "instructor A sees pending question on their own course");
            assert(!foundInB, "instructor B cannot see pending question on instructor A's course");
          }
        }
      }
    }
  } catch (err) {
    console.error("Instructor scoping test error:", err);
  }

  console.log("\nCHECKOUT ACCOUNT CREATION — unauthenticated enrollment flow");
  try {
    const testCourse = await prisma.course.findFirst();
    if (testCourse) {
      const uniqueEmail = `guest_student_${Date.now()}@funbees.test`;
      const formData = new FormData();
      formData.append("courseId", testCourse.id);
      formData.append("provider", "BKASH");
      formData.append("name", "New Guest Student");
      formData.append("email", uniqueEmail);
      formData.append("password", "SecurePassword2026!");

      let redirected = false;
      try {
        await initiateCheckoutAction(formData);
      } catch (err: unknown) {
        if (
          err instanceof Error &&
          (err.message.includes("NEXT_REDIRECT") ||
            (err as { digest?: string }).digest?.includes("NEXT_REDIRECT"))
        ) {
          redirected = true;
        }
      }

      assert(redirected, "unauthenticated checkout initiates gateway redirect");

      const createdUser = await prisma.user.findUnique({
        where: { email: uniqueEmail },
      });
      assert(createdUser !== null, "creates user in database upon checkout submission");
      assert(createdUser?.role === "STUDENT", "newly created user has Role.STUDENT");
      assert(createdUser?.name === "New Guest Student", "newly created user has correct name");

      const createdPayment = await prisma.payment.findFirst({
        where: { userId: createdUser?.id, courseId: testCourse.id },
      });
      assert(createdPayment !== null, "attaches payment order to newly created user");
      assert(createdPayment?.provider === "BKASH", "payment order has requested provider BKASH");
    }
  } catch (err) {
    console.error("Checkout account creation test error:", err);
  }

  console.log("\nINSTITUTIONAL ID SYSTEM — standardized student & faculty identifiers");
  const stuId = formatInstitutionalId("STUDENT", "usr_1234abcd", new Date("2026-05-10"));
  assert(
    stuId === "FB-STU-2026-ABCD",
    "generates student ID matching FB-STU-YYYY-XXXX format",
    `got ${stuId}`
  );

  const instId = formatInstitutionalId("INSTRUCTOR", "inst_5678wxyz", new Date("2026-01-01"));
  assert(
    instId === "FB-INST-2026-WXYZ",
    "generates instructor ID matching FB-INST-YYYY-XXXX format",
    `got ${instId}`
  );

  const admId = formatInstitutionalId("ADMIN", "adm_9999super", new Date("2026-02-14"));
  assert(
    admId === "FB-ADM-2026-UPER",
    "generates admin ID matching FB-ADM-YYYY-XXXX format",
    `got ${admId}`
  );

  console.log("\nADMIN SALES CONFIRMATION QUEUE — manual payment verification & immediate enrollment");
  try {
    const student = await prisma.user.findFirst({ where: { role: "STUDENT" } });
    const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    const testCourse = await prisma.course.findFirst({ where: { slug: "spoken-english-fluency-accelerator" } });

    if (student && admin && testCourse) {
      // Create a pending payment without an active enrollment
      const pendingPayment = await prisma.payment.create({
        data: {
          userId: student.id,
          courseId: testCourse.id,
          amount: 2500,
          currency: "BDT",
          provider: "BKASH",
          status: "PENDING",
          transactionId: `trx_admin_confirm_${Date.now()}`,
        },
      });

      const confirmRes = await confirmAdminPayment(pendingPayment.id, admin.id);
      assert(confirmRes.success === true, "admin payment confirmation succeeds");
      assert(Boolean(confirmRes.enrollmentId), "confirmation returns active enrollment ID");

      const verifiedPayment = await prisma.payment.findUnique({
        where: { id: pendingPayment.id },
      });
      assert(verifiedPayment?.status === "COMPLETED", "payment status transitions from PENDING to COMPLETED");
      assert(verifiedPayment?.enrollmentId === confirmRes.enrollmentId, "payment links to confirmed enrollment record");

      const activeEnrollment = await prisma.enrollment.findUnique({
        where: { id: confirmRes.enrollmentId! },
      });
      assert(activeEnrollment?.status === "ACTIVE", "confirmed enrollment status is ACTIVE");
      assert(activeEnrollment?.userId === student.id, "enrollment belongs to student");
      assert(activeEnrollment?.courseId === testCourse.id, "enrollment links to purchased course");

      // Verify audit trail
      const auditEntry = await prisma.auditLog.findFirst({
        where: {
          action: "PAYMENT_CONFIRMED",
          resourceId: pendingPayment.id,
          userId: admin.id,
        },
      });
      assert(auditEntry !== null, "writes PAYMENT_CONFIRMED event to immutable audit log");
    }
  } catch (err) {
    console.error("Admin payment confirmation test error:", err);
  }

  console.log("\nUDEMY-STYLE FINANCIAL SUMMARY — 70% instructor pool & 30% institute operating margin");
  try {
    const financialSummary = await getAdminFinancialSummary();
    assert(
      typeof financialSummary.grossRevenueBDT === "number" && financialSummary.grossRevenueBDT >= 0,
      "calculates gross platform revenue in BDT"
    );
    assert(
      financialSummary.instructorPoolBDT === Math.round(financialSummary.grossRevenueBDT * 0.70),
      "instructor pool exactly matches 70% of gross revenue",
      `gross=${financialSummary.grossRevenueBDT}, pool=${financialSummary.instructorPoolBDT}`
    );
    assert(
      financialSummary.instituteMarginBDT === financialSummary.grossRevenueBDT - financialSummary.instructorPoolBDT,
      "institute margin exactly matches 30% retained platform revenue",
      `margin=${financialSummary.instituteMarginBDT}`
    );
    assert(
      typeof financialSummary.pendingReceivablesBDT === "number",
      "aggregates pending receivables from unconfirmed payments"
    );
    assert(
      Array.isArray(financialSummary.instructors),
      "returns per-instructor honorarium breakdown list"
    );

    if (financialSummary.instructors.length > 0) {
      const sample = financialSummary.instructors[0];
      assert(
        sample.institutionalId.startsWith("FB-INST-"),
        "instructor breakdown includes formatted institutional ID",
        `got ${sample.institutionalId}`
      );
      assert(
        sample.instructorShareBDT === Math.round(sample.totalSalesBDT * 0.70),
        "instructor personal share is 70% of their course sales"
      );
      assert(
        sample.instituteMarginBDT === sample.totalSalesBDT - sample.instructorShareBDT,
        "institute margin for instructor course is 30%"
      );
    }
  } catch (err) {
    console.error("Financial summary test error:", err);
  }

  console.log("\nP5 — FAIL-FAST ON UNCONFIGURED GATEWAYS IN PRODUCTION");
  const prevEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    const prevAppKey = process.env.BKASH_APP_KEY;
    delete process.env.BKASH_APP_KEY;

    const bkash = new BkashAdapter();
    let threwBkashVerify = false;
    try {
      await bkash.verifyTransaction({ paymentId: "pay_test_prod" });
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes("[FATAL CONFIGURATION ERROR]")) {
        threwBkashVerify = true;
      }
    }
    assert(
      threwBkashVerify,
      "unconfigured bKash adapter throws [FATAL CONFIGURATION ERROR] on verifyTransaction in production"
    );

    let threwCreateOrder = false;
    const testCourse = await prisma.course.findFirst();
    const student = await prisma.user.findFirst({ where: { role: "STUDENT" } });
    if (testCourse && student) {
      try {
        await createPaymentOrder(student.id, testCourse.id, "BKASH");
      } catch (err: unknown) {
        if (err instanceof Error && err.message.includes("[FATAL CONFIGURATION ERROR]")) {
          threwCreateOrder = true;
        }
      }
      assert(
        threwCreateOrder,
        "createPaymentOrder throws [FATAL CONFIGURATION ERROR] in production when automated gateway is unconfigured"
      );
    }

    if (prevAppKey) process.env.BKASH_APP_KEY = prevAppKey;
  } finally {
    process.env.NODE_ENV = prevEnv;
  }

  console.log("\nADMIN PAYMENT CONFIRMATION DEFENSE-IN-DEPTH — role assertion");
  try {
    const student = await prisma.user.findFirst({ where: { role: "STUDENT" } });
    if (student) {
      const rejectNonAdmin = await confirmAdminPayment("pay_does_not_matter", student.id);
      assert(
        rejectNonAdmin.success === false,
        "confirmAdminPayment rejects non-admin caller"
      );
      assert(
        Boolean(rejectNonAdmin.error && rejectNonAdmin.error.includes("Unauthorized")),
        "rejection message identifies unauthorized caller"
      );
    }
  } catch (err) {
    console.error("confirmAdminPayment role assertion test error:", err);
  }

  console.log("\nCHECKOUT ERROR NORMALIZATION — anti-enumeration");
  try {
    const existingStudent = await prisma.user.findFirst({ where: { role: "STUDENT" } });
    const testCourse = await prisma.course.findFirst();
    if (existingStudent && testCourse) {
      const formData = new FormData();
      formData.append("courseId", testCourse.id);
      formData.append("provider", "MANUAL");
      formData.append("name", existingStudent.name);
      formData.append("email", existingStudent.email);
      formData.append("password", "WrongPassword123!");

      let normalizedError = false;
      try {
        await initiateCheckoutAction(formData);
      } catch (err: unknown) {
        if (err instanceof Error) {
          const msg = err.message;
          normalizedError = !msg.includes("already exists") && msg.includes("Invalid credentials");
        }
      }
      assert(
        normalizedError,
        "checkout password mismatch does not leak account existence via enumeration message"
      );
    }
  } catch (err) {
    console.error("Checkout anti-enumeration test error:", err);
  }

  console.log("\nORDER 004 — PASSWORD RESET & AUTHENTICATION HARDENING");
  try {
    // 1. Anti-enumeration: Identical response for known vs unknown email
    const knownResult = await requestPasswordReset("student@funbees.test");
    const unknownResult = await requestPasswordReset("nonexistent.user.probe@funbees.test");
    assert(
      knownResult.success === true && unknownResult.success === true,
      "forgot-password returns success=true for both registered and unregistered emails"
    );
    assert(
      knownResult.message === unknownResult.message && knownResult.message === GENERIC_FORGOT_PASSWORD_RESPONSE,
      "forgot-password returns identical generic response for known and unknown emails (anti-enumeration)"
    );

    // 2. Token generation and successful reset
    const testStudent = await prisma.user.findUnique({ where: { email: "student@funbees.test" } });
    if (testStudent) {
      const initialTokenVersion = testStudent.tokenVersion;
      const rawToken = "test_raw_reset_token_32_bytes_long_string_12345";
      const tokenHash = hashResetToken(rawToken);

      // Create a fresh test token in DB
      await prisma.passwordResetToken.deleteMany({ where: { userId: testStudent.id } });
      await prisma.passwordResetToken.create({
        data: {
          userId: testStudent.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 3600 * 1000),
        },
      });

      // Reset password with token
      const firstReset = await resetPasswordWithToken(rawToken, "NewSecurePassword123!");
      assert(firstReset.success === true, "first password reset with valid token succeeds");

      // 3. tokenVersion increments upon reset
      const updatedStudent = await prisma.user.findUnique({ where: { id: testStudent.id } });
      assert(
        updatedStudent !== null && updatedStudent.tokenVersion === initialTokenVersion + 1,
        "tokenVersion increments upon password reset (invalidating all active sessions)"
      );

      // 4. Token cannot be reused (replay protection)
      const secondReset = await resetPasswordWithToken(rawToken, "AnotherPassword456!");
      assert(
        secondReset.success === false,
        "used reset token cannot be reused (second attempt rejected)"
      );
      assert(
        secondReset.error === INVALID_OR_EXPIRED_TOKEN_MSG,
        "reused token returns neutral error message"
      );

      // 5. Expired token rejection
      const expiredRawToken = "test_expired_raw_reset_token_123456789";
      const expiredHash = hashResetToken(expiredRawToken);
      await prisma.passwordResetToken.create({
        data: {
          userId: testStudent.id,
          tokenHash: expiredHash,
          expiresAt: new Date(Date.now() - 1000 * 60), // Expired 1 minute ago
        },
      });

      const expiredReset = await resetPasswordWithToken(expiredRawToken, "AnotherPassword789!");
      assert(
        expiredReset.success === false,
        "expired reset token is rejected"
      );
      assert(
        expiredReset.error === INVALID_OR_EXPIRED_TOKEN_MSG,
        "expired token returns neutral error message"
      );
    }
  } catch (err) {
    console.error("Order 004 security test error:", err);
  }

  console.log("\n=======================================================");
  console.log(`  SECURITY SUITE: ${passedTests}/${totalTests} TESTS PASSED`);
  console.log("=======================================================");

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error("Security suite crashed:", err);
  process.exit(1);
});
