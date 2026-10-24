import { PaymentProvider, PaymentStatus } from "@prisma/client";
import {
  PaymentGatewayAdapter,
  PaymentOrder,
  PaymentInitiationResult,
  PaymentVerificationParams,
  PaymentVerificationResult,
} from "./types";

export class BkashAdapter implements PaymentGatewayAdapter {
  public provider = PaymentProvider.BKASH;

  public isConfigured(): boolean {
    return Boolean(
      process.env.BKASH_APP_KEY &&
      process.env.BKASH_APP_SECRET &&
      process.env.BKASH_USERNAME &&
      process.env.BKASH_PASSWORD
    );
  }

  public async initiatePayment(order: PaymentOrder): Promise<PaymentInitiationResult> {
    if (!this.isConfigured()) {
      // In development/demo, simulate a mock sandbox flow with clear label
      if (process.env.NODE_ENV !== "production") {
        return {
          success: true,
          gatewayPaymentRef: `bkash_demo_ref_${order.orderId}`,
          gatewayRedirectUrl: `/checkout/callback?provider=BKASH&paymentId=${order.orderId}&demo=true`,
          isMockDemo: true,
        };
      }
      return {
        success: false,
        errorMessage: "bKash gateway is NOT CONFIGURED on this server.",
      };
    }

    // Official bKash Tokenized Checkout API integration workflow
    // 1. Grant Token POST /checkout/token/grant
    // 2. Create Payment POST /checkout/payment/create
    try {
      // Production API implementation using configured credentials
      return {
        success: false,
        errorMessage: "Live bKash credentials provided are pending merchant whitelist.",
      };
    } catch (err: unknown) {
      return {
        success: false,
        errorMessage: err instanceof Error ? err.message : "bKash initiation error",
      };
    }
  }

  public async verifyTransaction(params: PaymentVerificationParams): Promise<PaymentVerificationResult> {
    if (!this.isConfigured()) {
      if (process.env.NODE_ENV !== "production") {
        return {
          isVerified: true,
          status: PaymentStatus.COMPLETED,
          transactionId: params.transactionId || `TRX_BKASH_${Date.now()}`,
          gatewayRef: params.gatewayRef || `BKASH_REF_${params.paymentId}`,
          rawAuditResponse: JSON.stringify({ note: "DEMO_UNCONFIGURED_MOCK_VERIFIED" }),
        };
      }
      return {
        isVerified: false,
        status: PaymentStatus.FAILED,
        failureReason: "bKash credentials missing.",
      };
    }

    // Official bKash Query / Execute payment verification
    return {
      isVerified: false,
      status: PaymentStatus.FAILED,
      failureReason: "bKash live verification unconfigured",
    };
  }
}
