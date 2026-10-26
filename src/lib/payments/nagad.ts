import { PaymentProvider, PaymentStatus } from "@prisma/client";
import {
  PaymentGatewayAdapter,
  PaymentOrder,
  PaymentInitiationResult,
  PaymentVerificationParams,
  PaymentVerificationResult,
} from "./types";

export class NagadAdapter implements PaymentGatewayAdapter {
  public provider = PaymentProvider.NAGAD;

  public isConfigured(): boolean {
    return Boolean(
      process.env.NAGAD_MERCHANT_ID &&
      process.env.NAGAD_PUBLIC_KEY &&
      process.env.NAGAD_PRIVATE_KEY
    );
  }

  public async initiatePayment(order: PaymentOrder): Promise<PaymentInitiationResult> {
    if (!this.isConfigured()) {
      if (process.env.NODE_ENV === "production") {
        throw new Error(
          "[FATAL CONFIGURATION ERROR] Nagad gateway is unconfigured in production environment. Missing merchant API keys."
        );
      }
      return {
        success: true,
        gatewayPaymentRef: `nagad_demo_ref_${order.orderId}`,
        gatewayRedirectUrl: `/checkout/callback?provider=NAGAD&paymentId=${order.orderId}&demo=true`,
        isMockDemo: true,
      };
    }

    // Official Nagad Payment Gateway check-out workflow
    return {
      success: false,
      errorMessage: "Nagad credentials pending verification with Bangladesh Post Office.",
    };
  }

  public async verifyTransaction(params: PaymentVerificationParams): Promise<PaymentVerificationResult> {
    if (!this.isConfigured()) {
      if (process.env.NODE_ENV === "production") {
        throw new Error(
          "[FATAL CONFIGURATION ERROR] Nagad gateway verification called while unconfigured in production environment."
        );
      }
      return {
        isVerified: true,
        status: PaymentStatus.COMPLETED,
        transactionId: params.transactionId || `TRX_NAGAD_${Date.now()}`,
        gatewayRef: params.gatewayRef || `NAGAD_REF_${params.paymentId}`,
        rawAuditResponse: JSON.stringify({ note: "DEMO_NAGAD_MOCK_VERIFIED" }),
      };
    }

    return {
      isVerified: false,
      status: PaymentStatus.FAILED,
      failureReason: "Nagad verification pending live keys.",
    };
  }
}
