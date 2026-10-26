import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { PaymentProvider, PaymentStatus, EnrollmentStatus } from "@prisma/client";
import { sendPurchaseReceiptEmail } from "@/lib/mail";
import { bkashClient } from "./client";
import { BkashProcessResult, BkashWebhookPayload } from "./types";

export interface InitiateBkashOrderInput {
  userId: string;
  courseId: string;
  callbackBaseUrl?: string;
}

export interface InitiateBkashOrderResult {
  success: boolean;
  paymentId?: string;
  bkashPaymentID?: string;
  redirectUrl?: string;
  error?: string;
}

export class BkashPaymentService {
  /**
   * Initiates a tokenized checkout order with authentic server-side fee from database.
   */
  public async initiateOrder(input: InitiateBkashOrderInput): Promise<InitiateBkashOrderResult> {
    const { userId, courseId } = input;

    try {
      const [user, course] = await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          select: { id: true, email: true, isActive: true },
        }),
        prisma.course.findUnique({
          where: { id: courseId },
          select: { id: true, title: true, price: true, isPublished: true },
        }),
      ]);

      if (!user || !user.isActive) {
        return { success: false, error: "User not found or account inactive." };
      }

      if (!course || !course.isPublished) {
        return { success: false, error: "Course not found or not published." };
      }

      const amountNumber = Number(course.price);
      if (isNaN(amountNumber) || amountNumber <= 0) {
        return { success: false, error: "Invalid course fee." };
      }

      // 1. Create PENDING Payment row
      const payment = await prisma.payment.create({
        data: {
          userId: user.id,
          courseId: course.id,
          amount: course.price,
          currency: "BDT",
          provider: PaymentProvider.BKASH,
          status: PaymentStatus.PENDING,
        },
      });

      // 2. Generate unique merchant invoice
      const merchantInvoiceNumber = `FB-INV-${payment.id.slice(-8)}-${Date.now()}`;
      const siteUrl = input.callbackBaseUrl || process.env.NEXT_PUBLIC_SITE_URL || "https://funbeesenglish.com";
      const callbackURL = `${siteUrl}/checkout/callback`;

      // 3. Create payment on bKash
      const createRes = await bkashClient.createPayment({
        mode: "0011",
        payerReference: user.id,
        callbackURL,
        amount: amountNumber.toFixed(2),
        currency: "BDT",
        intent: "sale",
        merchantInvoiceNumber,
      });

      if (createRes.statusCode !== "0000" || !createRes.paymentID) {
        // Transition payment to FAILED if gateway refused
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        });
        return {
          success: false,
          error: createRes.statusMessage || "bKash gateway rejected payment initiation.",
        };
      }

      // 4. Update payment record with bKash paymentID
      await prisma.payment.update({
        where: { id: payment.id },
        data: { paymentGatewayRef: createRes.paymentID },
      });

      return {
        success: true,
        paymentId: payment.id,
        bkashPaymentID: createRes.paymentID,
        redirectUrl: createRes.bkashURL,
      };
    } catch (err: unknown) {
      console.error("Failed to initiate bKash order:", err);
      return { success: false, error: "Unexpected error during bKash order creation." };
    }
  }

  /**
   * Processes the bKash callback idempotently.
   * If payment is already COMPLETED, absorbs replay and returns success without re-enrolling.
   */
  public async handleCallback(
    bkashPaymentID: string,
    callbackStatus: string
  ): Promise<BkashProcessResult> {
    if (!bkashPaymentID) {
      return {
        success: false,
        paymentId: "",
        status: "FAILED",
        error: "Missing bKash payment reference.",
      };
    }

    try {
      // 1. Locate Payment record
      const payment = await prisma.payment.findFirst({
        where: { paymentGatewayRef: bkashPaymentID },
        include: {
          user: { select: { id: true, email: true } },
          course: { select: { id: true, title: true } },
        },
      });

      if (!payment) {
        return {
          success: false,
          paymentId: "",
          status: "FAILED",
          error: "Unknown payment reference.",
        };
      }

      // 2. IDEMPOTENCY CHECK: If already COMPLETED, absorb duplicate
      if (payment.status === PaymentStatus.COMPLETED) {
        return {
          success: true,
          isDuplicate: true,
          paymentId: payment.id,
          trxId: payment.transactionId || undefined,
          status: "COMPLETED",
          message: "Payment was already completed and verified.",
        };
      }

      // 3. Handle non-success callback statuses
      const normalizedStatus = callbackStatus.toLowerCase();
      if (normalizedStatus === "cancel") {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        });
        return {
          success: false,
          paymentId: payment.id,
          status: "CANCELLED",
          error: "Customer cancelled the bKash payment.",
        };
      }

      if (normalizedStatus === "failure" || normalizedStatus !== "success") {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        });
        return {
          success: false,
          paymentId: payment.id,
          status: "FAILED",
          error: "bKash reported payment transaction failure.",
        };
      }

      // 4. Execute Payment on bKash
      const executeRes = await bkashClient.executePayment(bkashPaymentID);

      if (executeRes.statusCode !== "0000" || executeRes.transactionStatus !== "Completed") {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        });
        return {
          success: false,
          paymentId: payment.id,
          status: "FAILED",
          error: executeRes.statusMessage || "bKash execute transaction failed.",
        };
      }

      // 5. SECURITY CHECK: Validate amount matches expected order fee
      const executedAmount = Number(executeRes.amount);
      const expectedAmount = Number(payment.amount);
      if (Math.abs(executedAmount - expectedAmount) > 0.01) {
        console.error(
          `[CRITICAL FRAUD ALERT] Amount mismatch for payment ${payment.id}. Expected: ${expectedAmount}, Received: ${executedAmount}`
        );
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        });
        return {
          success: false,
          paymentId: payment.id,
          status: "FAILED",
          error: "Payment amount does not match course fee.",
        };
      }

      const trxId = executeRes.trxID || `BKASH_${Date.now()}`;

      // 6. Atomic Transaction: Transition Payment -> COMPLETED, Provision Enrollment, Journal Event
      await prisma.$transaction(async (tx) => {
        // Upsert enrollment to ensure idempotency
        const enrollment = await tx.enrollment.upsert({
          where: {
            userId_courseId: {
              userId: payment.userId,
              courseId: payment.courseId,
            },
          },
          update: { status: EnrollmentStatus.ACTIVE },
          create: {
            userId: payment.userId,
            courseId: payment.courseId,
            status: EnrollmentStatus.ACTIVE,
          },
        });

        // Update payment row
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.COMPLETED,
            transactionId: trxId,
            enrollmentId: enrollment.id,
          },
        });

        // Record payment event
        await tx.paymentEvent.create({
          data: {
            paymentId: payment.id,
            provider: PaymentProvider.BKASH,
            eventType: "CALLBACK_EXECUTED",
            payload: JSON.stringify(executeRes),
            isProcessed: true,
            idempotencyKey: `bkash-cb-${bkashPaymentID}-${trxId}`,
          },
        });

        // Record audit log
        await tx.auditLog.create({
          data: {
            userId: payment.userId,
            action: "PAYMENT_COMPLETED",
            resource: "Payment",
            resourceId: payment.id,
            details: JSON.stringify({
              provider: "BKASH",
              amount: executedAmount,
              trxId,
              enrollmentId: enrollment.id,
            }),
          },
        });
      });

      // 7. Dispatch receipt email
      if (payment.user?.email && payment.course?.title) {
        try {
          await sendPurchaseReceiptEmail(payment.user.email, {
            courseTitle: payment.course.title,
            amount: executedAmount,
            currency: "BDT",
            transactionId: trxId,
            date: new Date(),
            isMockDemo: bkashClient.isMockMode(),
          });
        } catch (emailErr) {
          console.error("Failed to dispatch purchase receipt email:", emailErr);
        }
      }

      return {
        success: true,
        paymentId: payment.id,
        trxId,
        status: "COMPLETED",
        message: "bKash payment successfully executed and enrollment activated.",
      };
    } catch (err: unknown) {
      console.error("bKash callback processing exception:", err);
      return {
        success: false,
        paymentId: "",
        status: "FAILED",
        error: "Internal server error occurred while finalizing bKash payment.",
      };
    }
  }

  /**
   * Verifies incoming webhook HMAC-SHA256 signature in timing-safe manner.
   */
  public verifyWebhookSignature(payloadString: string, signatureHeader?: string | null): boolean {
    if (!signatureHeader || !payloadString) return false;

    const secret = bkashClient.getWebhookSecret();
    const expectedSignature = createHmac("sha256", secret).update(payloadString).digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const receivedBuffer = Buffer.from(signatureHeader, "utf8");

    if (expectedBuffer.length !== receivedBuffer.length) {
      return false;
    }

    return timingSafeEqual(expectedBuffer, receivedBuffer);
  }

  /**
   * Processes bKash webhook notification idempotently.
   */
  public async handleWebhook(
    payload: BkashWebhookPayload,
    rawPayloadString: string,
    signatureHeader?: string | null
  ): Promise<BkashProcessResult> {
    // 1. Authenticate Signature
    if (!this.verifyWebhookSignature(rawPayloadString, signatureHeader)) {
      return {
        success: false,
        paymentId: payload?.paymentId || "",
        status: "FAILED",
        error: "Invalid or missing webhook signature.",
      };
    }

    const { paymentId: bkashPaymentID, trxId, status, amount } = payload;
    if (!bkashPaymentID) {
      return {
        success: false,
        paymentId: "",
        status: "FAILED",
        error: "Missing paymentId in webhook payload.",
      };
    }

    try {
      const payment = await prisma.payment.findFirst({
        where: { paymentGatewayRef: bkashPaymentID },
        include: {
          user: { select: { id: true, email: true } },
          course: { select: { id: true, title: true } },
        },
      });

      if (!payment) {
        return {
          success: false,
          paymentId: "",
          status: "FAILED",
          error: "Unknown payment reference in webhook.",
        };
      }

      const idempotencyKey = `bkash-wh-${bkashPaymentID}-${trxId || status}`;

      // Check if event was already processed
      const existingEvent = await prisma.paymentEvent.findUnique({
        where: { idempotencyKey },
      });

      if (existingEvent || payment.status === PaymentStatus.COMPLETED) {
        return {
          success: true,
          isDuplicate: true,
          paymentId: payment.id,
          trxId: payment.transactionId || trxId,
          status: "COMPLETED",
          message: "Webhook event was already processed.",
        };
      }

      if (status !== "Completed") {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        });
        return {
          success: false,
          paymentId: payment.id,
          status: status === "Cancelled" ? "CANCELLED" : "FAILED",
          error: `Webhook reported status: ${status}`,
        };
      }

      // Check amount
      const reportedAmount = Number(amount);
      const expectedAmount = Number(payment.amount);
      if (Math.abs(reportedAmount - expectedAmount) > 0.01) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        });
        return {
          success: false,
          paymentId: payment.id,
          status: "FAILED",
          error: "Webhook reported amount mismatch.",
        };
      }

      // Atomic completion
      await prisma.$transaction(async (tx) => {
        const enrollment = await tx.enrollment.upsert({
          where: {
            userId_courseId: {
              userId: payment.userId,
              courseId: payment.courseId,
            },
          },
          update: { status: EnrollmentStatus.ACTIVE },
          create: {
            userId: payment.userId,
            courseId: payment.courseId,
            status: EnrollmentStatus.ACTIVE,
          },
        });

        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.COMPLETED,
            transactionId: trxId,
            enrollmentId: enrollment.id,
          },
        });

        await tx.paymentEvent.create({
          data: {
            paymentId: payment.id,
            provider: PaymentProvider.BKASH,
            eventType: "WEBHOOK_RECEIVED",
            payload: rawPayloadString,
            isProcessed: true,
            idempotencyKey,
          },
        });
      });

      return {
        success: true,
        paymentId: payment.id,
        trxId,
        status: "COMPLETED",
        message: "Webhook processed and enrollment confirmed.",
      };
    } catch (err: unknown) {
      console.error("Webhook processing error:", err);
      return {
        success: false,
        paymentId: "",
        status: "FAILED",
        error: "Internal error processing webhook.",
      };
    }
  }
}

export const bkashService = new BkashPaymentService();
