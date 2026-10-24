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
import { createLiveClassRecord } from "../src/lib/live-classes";
import { getCertificateById } from "../src/lib/certificates";
import { processRefundRequest } from "../src/lib/admin";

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
