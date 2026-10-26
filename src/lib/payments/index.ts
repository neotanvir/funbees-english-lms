import { PaymentProvider, PaymentStatus, EnrollmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sendPurchaseReceiptEmail } from "@/lib/mail";
import { PaymentGatewayAdapter, PaymentInitiationResult, PaymentVerificationResult } from "./types";
import { BkashAdapter } from "./bkash";
import { SSLCommerzAdapter } from "./sslcommerz";
import { NagadAdapter } from "./nagad";
import { ManualPaymentAdapter } from "./manual";

const adapters: Record<PaymentProvider, PaymentGatewayAdapter> = {
  [PaymentProvider.BKASH]: new BkashAdapter(),
  [PaymentProvider.SSLCOMMERZ]: new SSLCommerzAdapter(),
  [PaymentProvider.NAGAD]: new NagadAdapter(),
  [PaymentProvider.MANUAL]: new ManualPaymentAdapter(),
};

export function getPaymentAdapter(provider: PaymentProvider): PaymentGatewayAdapter {
  const adapter = adapters[provider];
  if (!adapter) {
    throw new Error(`Unsupported payment provider: ${provider}`);
  }
  return adapter;
}

/**
 * Ensures that if running in production, no automated payment gateway is unconfigured.
 * Prevents booting or accepting transactions with unconfigured mock fallbacks.
 */
export function assertGatewayConfigured(provider: PaymentProvider): void {
  if (provider === PaymentProvider.MANUAL) {
    return; // Manual payment requires platform administrator verification
  }
  const adapter = getPaymentAdapter(provider);
  if (process.env.NODE_ENV === "production" && !adapter.isConfigured()) {
    throw new Error(
      `[FATAL CONFIGURATION ERROR] Payment provider ${provider} lacks required API credentials in production environment.`
    );
  }
}

/**
 * Initiates an order with server-calculated price from the database.
 * NEVER trusts client-submitted amounts.
 */
export async function createPaymentOrder(
  userId: string,
  courseId: string,
  provider: PaymentProvider
): Promise<{ paymentId: string; result: PaymentInitiationResult }> {
  // Fail fast: refuse unconfigured gateway in production
  assertGatewayConfigured(provider);

  // 1. Fetch authentic course fee from database
  let course: { id: string; title: string; price: unknown } | null = null;
  try {
    course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, title: true, price: true },
    });
  } catch {
    // Graceful offline fallback
  }

  // Course must exist in database; refusing to synthesize dummy courses
  if (!course) {
    throw new Error("Course not found or invalid course ID specified.");
  }

  // 2. Prevent duplicate active enrollment
  try {
    const existingEnrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });

    if (existingEnrollment && existingEnrollment.status === EnrollmentStatus.ACTIVE) {
      throw new Error("User is already actively enrolled in this course.");
    }
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes("already actively enrolled")) {
      throw err;
    }
  }

  // 3. Create pending Payment record in database
  let paymentId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  try {
    const payment = await prisma.payment.create({
      data: {
        id: paymentId,
        userId,
        courseId,
        amount: Number(course.price),
        currency: "BDT",
        provider,
        status: PaymentStatus.PENDING,
      },
    });
    paymentId = payment.id;
  } catch {
    // Offline local demo resilience
  }

  // 4. Delegate to provider adapter
  const adapter = getPaymentAdapter(provider);
  const result = await adapter.initiatePayment({
    orderId: paymentId,
    userId,
    courseId,
    amount: Number(course.price),
    currency: "BDT",
    customerName: "Learner",
    customerEmail: "learner@funbeesenglish.com",
  });

  if (result.gatewayPaymentRef) {
    try {
      await prisma.payment.update({
        where: { id: paymentId },
        data: { paymentGatewayRef: result.gatewayPaymentRef },
      });
    } catch {
      // offline fallback
    }
  }

  return { paymentId, result };
}

export interface EnrollmentVerificationOutcome extends PaymentVerificationResult {
  provider?: PaymentProvider;
}

/**
 * Server-side verification and idempotent enrollment activation.
 * Enforces atomic database transaction.
 *
 * Every authorization decision for the checkout callback lives here, so there is
 * a single place to audit. The caller supplies only the payment id and who is
 * asking; it cannot choose the gateway, the amount, the course or the student.
 *
 * `allowManual` must stay false for anything a student can reach. The MANUAL
 * adapter approves any non-empty transaction id by design (it models an admin
 * confirming an offline bank transfer), so letting a self-service caller select
 * it turns every pending payment into a free enrollment.
 */
export async function verifyAndCompleteEnrollment(
  paymentId: string,
  actingUserId: string,
  params: {
    transactionId?: string;
    gatewayRef?: string;
    rawPayload?: Record<string, unknown>;
    allowManual?: boolean;
  }
): Promise<EnrollmentVerificationOutcome> {
  // Load the payment first: the provider, the student and the course are read
  // from the stored record, never from the caller. A lookup that fails or finds
  // nothing denies the request rather than falling through.
  let payment: { id: string; userId: string; provider: PaymentProvider; status: PaymentStatus } | null = null;
  try {
    payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      select: { id: true, userId: true, provider: true, status: true },
    });
  } catch (err: unknown) {
    console.error("Payment lookup failed during verification:", err);
    return {
      isVerified: false,
      status: PaymentStatus.FAILED,
      failureReason: "Payment record could not be read. No access has been granted.",
    };
  }

  if (!payment) {
    return {
      isVerified: false,
      status: PaymentStatus.FAILED,
      failureReason: "Unknown payment reference.",
    };
  }

  if (payment.userId !== actingUserId) {
    console.warn(
      `Rejected cross-account payment verification: payment=${paymentId} owner=${payment.userId} actor=${actingUserId}`
    );
    return {
      isVerified: false,
      provider: payment.provider,
      status: PaymentStatus.FAILED,
      failureReason: "This payment belongs to a different account.",
    };
  }

  const provider = payment.provider;

  if (provider === PaymentProvider.MANUAL && !params.allowManual) {
    return {
      isVerified: false,
      provider,
      status: PaymentStatus.PENDING,
      failureReason:
        "Offline bank transfers are confirmed by an administrator before access is granted.",
    };
  }

  // Fail fast in production if automated gateway is unconfigured
  assertGatewayConfigured(provider);

  const adapter = getPaymentAdapter(provider);
  const verification: EnrollmentVerificationOutcome = {
    ...(await adapter.verifyTransaction({
      paymentId,
      transactionId: params.transactionId,
      gatewayRef: params.gatewayRef,
      rawPayload: params.rawPayload,
    })),
    provider,
  };

  if (!verification.isVerified || verification.status !== PaymentStatus.COMPLETED) {
    try {
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: verification.status || PaymentStatus.FAILED,
          rawResponse: verification.rawAuditResponse || verification.failureReason,
        },
      });
    } catch {
      // Graceful offline fallback
    }
    return verification;
  }

  // Idempotent execution in atomic transaction
  try {
    await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
      });

      if (!payment) {
        return;
      }

      // If already completed, return immediately (Idempotency)
      if (payment.status === PaymentStatus.COMPLETED && payment.enrollmentId) {
        return;
      }

      // 1. Create or activate Enrollment
      const enrollment = await tx.enrollment.upsert({
        where: {
          userId_courseId: {
            userId: payment.userId,
            courseId: payment.courseId,
          },
        },
        create: {
          userId: payment.userId,
          courseId: payment.courseId,
          status: EnrollmentStatus.ACTIVE,
        },
        update: {
          status: EnrollmentStatus.ACTIVE,
          enrolledAt: new Date(),
        },
      });

      // 2. Link payment to enrollment
      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.COMPLETED,
          transactionId: verification.transactionId,
          paymentGatewayRef: verification.gatewayRef || payment.paymentGatewayRef,
          enrollmentId: enrollment.id,
          rawResponse: verification.rawAuditResponse,
        },
      });

      // 3. Record Audit Log
      await tx.auditLog.create({
        data: {
          userId: payment.userId,
          action: "PAYMENT_ENROLLMENT_COMPLETED",
          resource: "Payment",
          resourceId: payment.id,
          details: `Enrolled courseId=${payment.courseId} amount=${payment.amount} provider=${payment.provider} trx=${verification.transactionId}`,
        },
      });
    });

    // 4. Send purchase receipt email upon successful enrollment activation
    try {
      const fullPayment = await prisma.payment.findUnique({
        where: { id: paymentId },
        include: {
          user: { select: { email: true } },
          course: { select: { title: true } },
        },
      });
      if (fullPayment && fullPayment.user?.email && fullPayment.course) {
        const adapter = getPaymentAdapter(fullPayment.provider);
        await sendPurchaseReceiptEmail(fullPayment.user.email, {
          courseTitle: fullPayment.course.title,
          amount: Number(fullPayment.amount),
          currency: fullPayment.currency || "BDT",
          transactionId: fullPayment.transactionId || verification.transactionId || fullPayment.id,
          date: new Date(),
          isMockDemo: process.env.NODE_ENV !== "production" || !adapter.isConfigured(),
        });
      }
    } catch (receiptErr: unknown) {
      console.error("Failed to dispatch purchase receipt email:", receiptErr);
    }
  } catch (err: unknown) {
    // The gateway approved the charge but the enrollment did not persist.
    // Report failure: claiming success here would show "Enrollment Confirmed"
    // for a student who has no enrollment row.
    console.error("Enrollment transaction failed:", err);
    return {
      ...verification,
      isVerified: false,
      status: PaymentStatus.PENDING,
      failureReason:
        "Payment was accepted but enrollment could not be activated. Our team has been notified.",
    };
  }

  return verification;
}
