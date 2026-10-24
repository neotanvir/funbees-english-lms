import { PaymentProvider, PaymentStatus } from "@prisma/client";
import {
  PaymentGatewayAdapter,
  PaymentOrder,
  PaymentInitiationResult,
  PaymentVerificationParams,
  PaymentVerificationResult,
} from "./types";

export class ManualPaymentAdapter implements PaymentGatewayAdapter {
  public provider = PaymentProvider.MANUAL;

  public isConfigured(): boolean {
    return true; // Manual offline payments are always available as fallback
  }

  public async initiatePayment(order: PaymentOrder): Promise<PaymentInitiationResult> {
    return {
      success: true,
      gatewayPaymentRef: `MANUAL_REF_${order.orderId}`,
      gatewayRedirectUrl: `/checkout/callback?provider=MANUAL&paymentId=${order.orderId}`,
      isMockDemo: false,
    };
  }

  public async verifyTransaction(params: PaymentVerificationParams): Promise<PaymentVerificationResult> {
    if (!params.transactionId) {
      return {
        isVerified: false,
        status: PaymentStatus.PENDING,
        failureReason: "Manual verification requires student Transaction ID submission.",
      };
    }

    return {
      isVerified: true,
      status: PaymentStatus.COMPLETED,
      transactionId: params.transactionId,
      gatewayRef: params.gatewayRef || `MANUAL_${params.paymentId}`,
      rawAuditResponse: JSON.stringify({
        method: "MANUAL_VERIFICATION",
        trxId: params.transactionId,
      }),
    };
  }
}
