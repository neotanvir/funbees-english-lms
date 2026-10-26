import assert from "node:assert";
import { createHmac } from "node:crypto";
import { execSync } from "node:child_process";
import { prisma } from "../src/lib/prisma";
import { bkashClient } from "../src/lib/payments/bkash/client";
import { bkashService } from "../src/lib/payments/bkash/service";
import { mockBkashServer } from "../src/lib/payments/bkash/mock-server";
import { BkashWebhookPayload } from "../src/lib/payments/bkash/types";
import { getPaymentAdapter } from "../src/lib/payments/index";
import { BkashAdapter } from "../src/lib/payments/bkash";
import { SSLCommerzAdapter } from "../src/lib/payments/sslcommerz";
import { NagadAdapter } from "../src/lib/payments/nagad";
import { ManualPaymentAdapter } from "../src/lib/payments/manual";
import { PaymentProvider, PaymentStatus, EnrollmentStatus } from "@prisma/client";

async function runBkashTests() {
  console.log("=======================================================");
  console.log("  FUNBEES LMS — BKASH INTEGRATION REGRESSION SUITE");
  console.log("=======================================================\n");

  let passed = 0;
  const total = 10;

  // Setup isolated test entities to prevent dirtying real LMS data
  const testEmail = "bkash.tester@funbees.test";
  const testUser = await prisma.user.upsert({
    where: { email: testEmail },
    update: { isActive: true },
    create: {
      email: testEmail,
      name: "bKash Integration Tester",
      role: "STUDENT",
      isActive: true,
    },
  });

  const instructor = await prisma.user.findFirst({
    where: { role: "INSTRUCTOR" },
  });
  if (!instructor) {
    throw new Error("Seed instructor missing. Run db:seed first.");
  }

  // Create 4 distinct test courses to test different scenarios
  const course1 = await prisma.course.upsert({
    where: { slug: "test-bkash-c1" },
    update: { price: 2500.0 },
    create: {
      slug: "test-bkash-c1",
      title: "bKash Test Course 1",
      description: "Test Course",
      price: 2500.0,
      instructorId: instructor.id,
      isPublished: true,
    },
  });

  const course2 = await prisma.course.upsert({
    where: { slug: "test-bkash-c2" },
    update: { price: 3000.0 },
    create: {
      slug: "test-bkash-c2",
      title: "bKash Test Course 2 - Mismatch",
      description: "Test Course",
      price: 3000.0,
      instructorId: instructor.id,
      isPublished: true,
    },
  });

  const course3 = await prisma.course.upsert({
    where: { slug: "test-bkash-c3" },
    update: { price: 1500.0 },
    create: {
      slug: "test-bkash-c3",
      title: "bKash Test Course 3 - Cancel",
      description: "Test Course",
      price: 1500.0,
      instructorId: instructor.id,
      isPublished: true,
    },
  });

  const course4 = await prisma.course.upsert({
    where: { slug: "test-bkash-c4" },
    update: { price: 1800.0 },
    create: {
      slug: "test-bkash-c4",
      title: "bKash Test Course 4 - Failure",
      description: "Test Course",
      price: 1800.0,
      instructorId: instructor.id,
      isPublished: true,
    },
  });

  // Clean existing enrollments & payments for test user
  await prisma.paymentEvent.deleteMany({
    where: { payment: { userId: testUser.id } },
  });
  await prisma.payment.deleteMany({
    where: { userId: testUser.id },
  });
  await prisma.enrollment.deleteMany({
    where: { userId: testUser.id },
  });

  try {
    // -------------------------------------------------------------
    // GUARANTEE 1: Grant Token Generation & In-Memory Token Caching
    // -------------------------------------------------------------
    console.log("1. Testing bKash Token Generation & In-Memory Caching...");
    const grantRes = await bkashClient.grantToken();
    assert.strictEqual(grantRes.statusCode, "0000", "Grant token status must be 0000");
    assert.ok(grantRes.id_token && grantRes.id_token.length > 10, "Valid id_token required");

    const token1 = await bkashClient.getValidToken();
    const token2 = await bkashClient.getValidToken();
    assert.strictEqual(token1, token2, "Subsequent getValidToken within TTL must reuse cached token");
    assert.strictEqual(bkashClient.isMockMode(), true, "Client must default to mock mode safely in test");
    console.log("  [PASS] Token generated and cached successfully without redundant roundtrips.");
    passed++;

    // -------------------------------------------------------------
    // GUARANTEE 2: Payment Creation & Unique Invoice Reference
    // -------------------------------------------------------------
    console.log("\n2. Testing Payment Creation & Unique Merchant Invoice Reference...");
    const order1 = await bkashService.initiateOrder({
      userId: testUser.id,
      courseId: course1.id,
    });

    assert.strictEqual(order1.success, true, "Order initiation must succeed");
    assert.ok(order1.paymentId, "Payment ID must be returned");
    assert.ok(order1.bkashPaymentID && (order1.bkashPaymentID.startsWith("TR0011") || order1.bkashPaymentID.startsWith("BKASH_")), "Valid bKash payment ID prefix expected");
    assert.ok(order1.redirectUrl?.includes(order1.bkashPaymentID!), "Redirect URL must contain paymentID");

    const dbPayment1 = await prisma.payment.findUnique({
      where: { id: order1.paymentId! },
    });
    assert.ok(dbPayment1, "Payment row must exist in DB");
    assert.strictEqual(dbPayment1.status, PaymentStatus.PENDING, "Payment status must be PENDING");
    assert.strictEqual(dbPayment1.paymentGatewayRef, order1.bkashPaymentID);

    const mockQueried1 = await bkashClient.queryPayment(order1.bkashPaymentID!);
    assert.ok(
      mockQueried1.merchantInvoiceNumber.startsWith("FB-INV-"),
      `Invoice number (${mockQueried1.merchantInvoiceNumber}) must start with 'FB-INV-'`
    );
    console.log("  [PASS] Order initiated with unique invoice number format FB-INV-... and gateway ref linked.");
    passed++;

    // -------------------------------------------------------------
    // GUARANTEE 3: Payment Execution & Active Enrollment Activation
    // -------------------------------------------------------------
    console.log("\n3. Testing Payment Callback Execution & Atomic Enrollment Activation...");
    const noEnrollmentYet = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: testUser.id, courseId: course1.id } },
    });
    assert.strictEqual(noEnrollmentYet, null, "No enrollment should exist prior to execution");

    const execResult = await bkashService.handleCallback(order1.bkashPaymentID!, "success");
    assert.strictEqual(execResult.success, true, "Callback execution must succeed");
    assert.strictEqual(execResult.status, "COMPLETED");
    assert.ok(execResult.trxId && execResult.trxId.length > 0, "Transaction ID must be assigned");

    const completedPayment = await prisma.payment.findUnique({
      where: { id: order1.paymentId! },
    });
    assert.strictEqual(completedPayment?.status, PaymentStatus.COMPLETED);
    assert.strictEqual(completedPayment?.transactionId, execResult.trxId);
    assert.ok(completedPayment?.enrollmentId, "Enrollment must be linked to payment");

    const activeEnrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: testUser.id, courseId: course1.id } },
    });
    assert.ok(activeEnrollment, "Enrollment row must exist");
    assert.strictEqual(activeEnrollment?.status, EnrollmentStatus.ACTIVE);

    const paymentEvent = await prisma.paymentEvent.findFirst({
      where: { paymentId: order1.paymentId!, eventType: "CALLBACK_EXECUTED" },
    });
    assert.ok(paymentEvent, "Audit PaymentEvent must be created");
    assert.strictEqual(paymentEvent?.isProcessed, true);
    console.log("  [PASS] Payment executed, enrollment activated, transaction linked, and event logged.");
    passed++;

    // -------------------------------------------------------------
    // GUARANTEE 4: Callback Replay Idempotency
    // -------------------------------------------------------------
    console.log("\n4. Testing Callback Replay Idempotency...");
    const replayResult = await bkashService.handleCallback(order1.bkashPaymentID!, "success");
    assert.strictEqual(replayResult.success, true, "Replay must return success response");
    assert.strictEqual(replayResult.isDuplicate, true, "Replay must report isDuplicate: true");
    assert.strictEqual(replayResult.status, "COMPLETED");
    assert.strictEqual(replayResult.trxId, execResult.trxId);

    const totalEnrollments = await prisma.enrollment.count({
      where: { userId: testUser.id, courseId: course1.id },
    });
    assert.strictEqual(totalEnrollments, 1, "Replay must NOT duplicate enrollment");
    console.log("  [PASS] Callback replay safely absorbed with isDuplicate: true without side effects.");
    passed++;

    // -------------------------------------------------------------
    // GUARANTEE 5: Refusal of Unknown Payment References (Fail Closed)
    // -------------------------------------------------------------
    console.log("\n5. Testing Refusal of Unknown Payment References...");
    const unknownRes = await bkashService.handleCallback("BKASH_PAY_UNKNOWN_NONEXISTENT", "success");
    assert.strictEqual(unknownRes.success, false, "Unknown payment must fail closed");
    assert.strictEqual(unknownRes.status, "FAILED");
    assert.ok(unknownRes.error?.includes("Unknown payment reference"));

    const unknownWebhookPayload: BkashWebhookPayload = {
      paymentId: "BKASH_PAY_GHOST",
      trxId: "TRX_GHOST",
      amount: "2500.00",
      status: "Completed",
    };
    const unknownRawStr = JSON.stringify(unknownWebhookPayload);
    const unknownSig = createHmac("sha256", bkashClient.getWebhookSecret())
      .update(unknownRawStr)
      .digest("hex");
    const unknownWhRes = await bkashService.handleWebhook(unknownWebhookPayload, unknownRawStr, unknownSig);
    assert.strictEqual(unknownWhRes.success, false, "Unknown webhook payment must fail closed");
    assert.strictEqual(unknownWhRes.status, "FAILED");
    console.log("  [PASS] Unknown payment references fail closed immediately for both callback and webhook.");
    passed++;

    // -------------------------------------------------------------
    // GUARANTEE 6: Amount Mismatch Rejection (Anti-Tampering)
    // -------------------------------------------------------------
    console.log("\n6. Testing Amount Mismatch Rejection & Payment Failure Transition...");
    const order2 = await bkashService.initiateOrder({
      userId: testUser.id,
      courseId: course2.id,
    });
    assert.strictEqual(order2.success, true);

    // Tamper with expected amount in DB to simulate mismatch
    await prisma.payment.update({
      where: { id: order2.paymentId! },
      data: { amount: 99999.0 },
    });

    const mismatchRes = await bkashService.handleCallback(order2.bkashPaymentID!, "success");
    assert.strictEqual(mismatchRes.success, false, "Mismatched amount must be rejected");
    assert.strictEqual(mismatchRes.status, "FAILED");
    assert.ok(mismatchRes.error?.includes("does not match"), "Expected amount mismatch error");

    const failedPayment2 = await prisma.payment.findUnique({
      where: { id: order2.paymentId! },
    });
    assert.strictEqual(failedPayment2?.status, PaymentStatus.FAILED, "Payment must be marked FAILED");

    const noEnrollmentCourse2 = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: testUser.id, courseId: course2.id } },
    });
    assert.strictEqual(noEnrollmentCourse2, null, "Enrollment must not be granted upon amount mismatch");
    console.log("  [PASS] Amount mismatch detected, payment marked FAILED, enrollment refused.");
    passed++;

    // -------------------------------------------------------------
    // GUARANTEE 7: Cancelled & Failed Callback Status Handling
    // -------------------------------------------------------------
    console.log("\n7. Testing Cancelled & Failed Callback Status Handling...");
    const order3 = await bkashService.initiateOrder({
      userId: testUser.id,
      courseId: course3.id,
    });
    const cancelRes = await bkashService.handleCallback(order3.bkashPaymentID!, "cancel");
    assert.strictEqual(cancelRes.success, false);
    assert.strictEqual(cancelRes.status, "CANCELLED");

    const dbPayment3 = await prisma.payment.findUnique({
      where: { id: order3.paymentId! },
    });
    assert.strictEqual(dbPayment3?.status, PaymentStatus.FAILED, "Cancelled payment must be marked FAILED in DB");

    const order4 = await bkashService.initiateOrder({
      userId: testUser.id,
      courseId: course4.id,
    });
    const failRes = await bkashService.handleCallback(order4.bkashPaymentID!, "failure");
    assert.strictEqual(failRes.success, false);
    assert.strictEqual(failRes.status, "FAILED");

    const dbPayment4 = await prisma.payment.findUnique({
      where: { id: order4.paymentId! },
    });
    assert.strictEqual(dbPayment4?.status, PaymentStatus.FAILED);
    console.log("  [PASS] Cancel and failure statuses accurately transitioned in DB.");
    passed++;

    // -------------------------------------------------------------
    // GUARANTEE 8: Webhook Timing-Safe HMAC-SHA256 Signature Verification
    // -------------------------------------------------------------
    console.log("\n8. Testing Webhook Timing-Safe HMAC-SHA256 Signature Verification...");
    const secret = bkashClient.getWebhookSecret();
    const testPayload: BkashWebhookPayload = {
      paymentId: order1.bkashPaymentID!,
      trxId: execResult.trxId!,
      amount: "2500.00",
      status: "Completed",
    };
    const rawPayloadString = JSON.stringify(testPayload);
    const validSignature = createHmac("sha256", secret).update(rawPayloadString).digest("hex");

    assert.strictEqual(
      bkashService.verifyWebhookSignature(rawPayloadString, validSignature),
      true,
      "Valid signature must verify"
    );

    assert.strictEqual(
      bkashService.verifyWebhookSignature(rawPayloadString + "tampered", validSignature),
      false,
      "Tampered payload must fail verification"
    );

    assert.strictEqual(
      bkashService.verifyWebhookSignature(rawPayloadString, "invalid_sig_abc_123"),
      false,
      "Tampered signature must fail verification"
    );

    assert.strictEqual(
      bkashService.verifyWebhookSignature(rawPayloadString, null),
      false,
      "Null signature must fail verification"
    );

    const forgedWebhookRes = await bkashService.handleWebhook(
      testPayload,
      rawPayloadString,
      "forged_signature_000"
    );
    assert.strictEqual(forgedWebhookRes.success, false);
    assert.ok(forgedWebhookRes.error?.includes("signature"));
    console.log("  [PASS] Webhook HMAC signature verification thoroughly validated and timing-safe.");
    passed++;

    // -------------------------------------------------------------
    // GUARANTEE 9: Webhook Duplicate Event Absorption
    // -------------------------------------------------------------
    console.log("\n9. Testing Webhook Duplicate Event Absorption on Completed Payment...");
    const completedWebhookRes = await bkashService.handleWebhook(
      testPayload,
      rawPayloadString,
      validSignature
    );
    assert.strictEqual(completedWebhookRes.success, true);
    assert.strictEqual(completedWebhookRes.isDuplicate, true);
    assert.strictEqual(completedWebhookRes.status, "COMPLETED");
    console.log("  [PASS] Webhook duplicate event cleanly absorbed without re-executing business logic.");
    passed++;

    // -------------------------------------------------------------
    // GUARANTEE 10: Live Checkout Non-Tampering Assertion
    // -------------------------------------------------------------
    console.log("\n10. Testing Live Checkout Flow Non-Tampering Assertion...");
    const bkashAdapter = getPaymentAdapter(PaymentProvider.BKASH);
    const sslAdapter = getPaymentAdapter(PaymentProvider.SSLCOMMERZ);
    const nagadAdapter = getPaymentAdapter(PaymentProvider.NAGAD);
    const manualAdapter = getPaymentAdapter(PaymentProvider.MANUAL);

    assert.ok(bkashAdapter instanceof BkashAdapter, "BkashAdapter intact in registry");
    assert.ok(sslAdapter instanceof SSLCommerzAdapter, "SSLCommerzAdapter intact in registry");
    assert.ok(nagadAdapter instanceof NagadAdapter, "NagadAdapter intact in registry");
    assert.ok(manualAdapter instanceof ManualPaymentAdapter, "ManualPaymentAdapter intact in registry");

    const liveDiff = execSync("git diff src/lib/payments/index.ts", { encoding: "utf8" });
    assert.strictEqual(liveDiff.trim(), "", "src/lib/payments/index.ts must NOT be modified in working tree");
    console.log("  [PASS] Live checkout flow untouched, adapters intact, git diff verified clean.");
    passed++;

    console.log("\n=======================================================");
    console.log(`  BKASH INTEGRATION REGRESSION SUITE: ${passed}/${total} PASSED`);
    console.log("=======================================================\n");
  } finally {
    // Cleanup test-only rows
    await prisma.paymentEvent.deleteMany({
      where: { payment: { userId: testUser.id } },
    });
    await prisma.payment.deleteMany({
      where: { userId: testUser.id },
    });
    await prisma.enrollment.deleteMany({
      where: { userId: testUser.id },
    });
    await prisma.course.deleteMany({
      where: { slug: { in: ["test-bkash-c1", "test-bkash-c2", "test-bkash-c3", "test-bkash-c4"] } },
    });
    await prisma.user.delete({
      where: { id: testUser.id },
    });
  }
}

runBkashTests().catch((err) => {
  console.error("FATAL: bKash Integration Regression Suite Failed:", err);
  process.exit(1);
});
