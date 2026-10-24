import { PaymentProvider, PaymentStatus } from "@prisma/client";

export interface PaymentOrder {
  orderId: string;
  userId: string;
  courseId: string;
  amount: number;
  currency: string; // e.g. "BDT"
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
}

export interface PaymentInitiationResult {
  success: boolean;
  gatewayRedirectUrl?: string;
  gatewayPaymentRef?: string;
  errorMessage?: string;
  isMockDemo?: boolean;
}

export interface PaymentVerificationParams {
  paymentId: string;
  gatewayRef?: string;
  transactionId?: string;
  rawPayload?: Record<string, unknown>;
}

export interface PaymentVerificationResult {
  isVerified: boolean;
  status: PaymentStatus;
  transactionId?: string;
  gatewayRef?: string;
  amountPaid?: number;
  currency?: string;
  failureReason?: string;
  rawAuditResponse?: string;
}

export interface PaymentGatewayAdapter {
  provider: PaymentProvider;
  isConfigured(): boolean;
  initiatePayment(order: PaymentOrder): Promise<PaymentInitiationResult>;
  verifyTransaction(params: PaymentVerificationParams): Promise<PaymentVerificationResult>;
}
