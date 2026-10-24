import { PaymentProvider, PaymentStatus } from "@prisma/client";
import {
  PaymentGatewayAdapter,
  PaymentOrder,
  PaymentInitiationResult,
  PaymentVerificationParams,
  PaymentVerificationResult,
} from "./types";

export class SSLCommerzAdapter implements PaymentGatewayAdapter {
  public provider = PaymentProvider.SSLCOMMERZ;

  public isConfigured(): boolean {
    return Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASS);
  }

  public async initiatePayment(order: PaymentOrder): Promise<PaymentInitiationResult> {
    if (!this.isConfigured()) {
      if (process.env.NODE_ENV !== "production") {
        return {
          success: true,
          gatewayPaymentRef: `ssl_session_${order.orderId}`,
          gatewayRedirectUrl: `/checkout/callback?provider=SSLCOMMERZ&paymentId=${order.orderId}&demo=true`,
          isMockDemo: true,
        };
      }
      return {
        success: false,
        errorMessage: "SSLCommerz is NOT CONFIGURED on this server.",
      };
    }

    // Official SSLCommerz /gwprocess/v4/api.php workflow
    return {
      success: false,
      errorMessage: "SSLCommerz credentials pending merchant activation.",
    };
  }

  public async verifyTransaction(params: PaymentVerificationParams): Promise<PaymentVerificationResult> {
    if (!this.isConfigured()) {
      if (process.env.NODE_ENV !== "production") {
        return {
          isVerified: true,
          status: PaymentStatus.COMPLETED,
          transactionId: params.transactionId || `TRX_SSL_${Date.now()}`,
          gatewayRef: params.gatewayRef || `VAL_ID_${Date.now()}`,
          rawAuditResponse: JSON.stringify({ note: "DEMO_SSLCOMMERZ_MOCK_VERIFIED" }),
        };
      }
      return {
        isVerified: false,
        status: PaymentStatus.FAILED,
        failureReason: "SSLCommerz credentials missing.",
      };
    }

    // Official IPN Order Validation API /validator/api/validationserverAPI.php
    return {
      isVerified: false,
      status: PaymentStatus.FAILED,
      failureReason: "SSLCommerz validation pending credentials.",
    };
  }
}
