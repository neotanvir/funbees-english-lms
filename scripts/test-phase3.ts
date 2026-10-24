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

  const mockAdminUser: AuthUser = {
    id: "usr_admin_master",
    name: "Master Admin",
    email: "admin@funbees.test",
    role: "ADMIN",
    tokenVersion: 0,
    isActive: true,
  };

  const mockStudentUser: AuthUser = {
    id: "usr_student_test",
    name: "Tanzim Ahmed",
    email: "tanzim@funbees.test",
    role: "STUDENT",
    tokenVersion: 0,
    isActive: true,
  };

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

  // Approve course
  const approveRes = await moderateCourse("course_mod_review_03", mockAdminUser.id, "APPROVE");
  assert(approveRes.success === dbUp, dbUp ? "Course approval action succeeds" : "Course approval refuses instead of faking success with no database");
  assert(approveRes.status === "PUBLISHED", "Course status updated to PUBLISHED");

  // Reject course with feedback
  const rejectRes = await moderateCourse(
    "course_mod_review_03",
    mockAdminUser.id,
    "REJECT",
    "Please add interactive pronunciation drills to Module 2."
  );
  assert(rejectRes.success === dbUp, dbUp ? "Course rejection action succeeds" : "Course rejection refuses instead of faking success with no database");
  assert(rejectRes.status === "REJECTED", "Course status updated to REJECTED");

  // -----------------------------------------------------------------
  // 3. USER MANAGEMENT, RBAC & SESSION REVOCATION
  // -----------------------------------------------------------------
  console.log("\n3. Testing User Directory & Access Management:");

  const users = await getAdminUsers();
  assert(users.length >= 3, "Admin user list returns directory items");

  // Suspend user
  const suspendRes = await toggleUserActiveStatus("usr_stud_03", mockAdminUser.id, false);
  assert(suspendRes.success === dbUp, dbUp ? "User suspension action succeeds" : "User suspension refuses instead of faking success with no database");
  assert(suspendRes.isActive === false, "User active status set to false");

  // Restore user
  const restoreRes = await toggleUserActiveStatus("usr_stud_03", mockAdminUser.id, true);
  assert(restoreRes.success === dbUp, dbUp ? "User restoration action succeeds" : "User restoration refuses instead of faking success with no database");
  assert(restoreRes.isActive === true, "User active status set to true");

  // Role update
  const roleRes = await updateUserRole("usr_stud_03", mockAdminUser.id, "INSTRUCTOR");
  assert(roleRes.success === dbUp, dbUp ? "User role modification succeeds" : "Role change refuses instead of faking success with no database");
  assert(roleRes.role === "INSTRUCTOR", "User role reassigned to INSTRUCTOR");

  // -----------------------------------------------------------------
  // 4. REFUND MODERATION WORKFLOW
  // -----------------------------------------------------------------
  console.log("\n4. Testing Financial Refund Moderation:");

  const refunds = await getAdminRefunds();
  assert(refunds.length >= 1, "Admin retrieves pending refund requests");

  const targetRefundId = refunds[0].id;
  const refundApproveRes = await processRefundRequest(
    targetRefundId,
    mockAdminUser.id,
    "APPROVE",
    "Refund verified through bKash merchant reversal"
  );
  assert(refundApproveRes.success === dbUp, dbUp ? "Refund approval succeeds" : "Refund approval refuses instead of faking success with no database");
  assert(refundApproveRes.status === "APPROVED", "Refund status transitioned to APPROVED");

  // -----------------------------------------------------------------
  // 5. CERTIFICATE ELIGIBILITY & ISSUANCE
  // -----------------------------------------------------------------
  console.log("\n5. Testing Automated Certificate Eligibility Engine:");

  const eligibility = await checkCertificateEligibility(
    mockStudentUser.id,
    "spoken-english-fluency-accelerator"
  );
  assert(eligibility.totalLessons > 0, "Calculates total course curriculum lessons");
  assert(eligibility.isEligible === dbUp, dbUp ? "Student with 100% completion is eligible for certificate" : "Certificate eligibility denied when progress cannot be read");

  console.log("\n6. Testing Certificate Issuance & Cryptographic Verification:");

  if (!dbUp) {
    // Completion cannot be proven without the database, so issuance must
    // refuse. Previously the eligibility check reported 100% on a failed
    // lookup and a certificate was minted for a student who had done nothing.
    let refused = false;
    try {
      await issueCertificate(
        mockStudentUser.id,
        mockStudentUser.name,
        "spoken-english-fluency-accelerator"
      );
    } catch {
      refused = true;
    }
    assert(refused, "Certificate issuance refuses when completion cannot be verified");
  } else {
    const certificate = await issueCertificate(
      mockStudentUser.id,
      mockStudentUser.name,
      "spoken-english-fluency-accelerator"
    );
    assert(certificate.id.startsWith("FB-CERT-2026-"), "Generates formatted credential ID (FB-CERT-2026-XXXX)");
    assert(certificate.studentName === mockStudentUser.name, "Certificate records student name accurately");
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
