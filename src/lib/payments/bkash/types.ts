export interface BkashConfig {
  baseUrl: string;
  appKey: string;
  appSecret: string;
  username: string;
  password: string;
  webhookSecret: string;
}

export interface BkashGrantTokenResponse {
  statusCode: string;
  statusMessage: string;
  id_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
}

export interface BkashCreatePaymentRequest {
  mode: string; // "0011" for URL checkout
  payerReference: string;
  callbackURL: string;
  amount: string;
  currency: string;
  intent: "sale";
  merchantInvoiceNumber: string;
}

export interface BkashCreatePaymentResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  bkashURL: string;
  callbackURL: string;
  amount: string;
  currency: string;
  intent: string;
  merchantInvoiceNumber: string;
  paymentCreateTime: string;
  transactionStatus: "Initiated";
}

export interface BkashExecutePaymentResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  trxID: string;
  amount: string;
  currency: string;
  intent: string;
  merchantInvoiceNumber: string;
  customerMsisdn: string;
  paymentExecuteTime: string;
  transactionStatus: "Completed" | "Failed" | "Cancelled";
}

export interface BkashQueryPaymentResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  trxID: string;
  amount: string;
  currency: string;
  intent: string;
  merchantInvoiceNumber: string;
  transactionStatus: "Initiated" | "Completed" | "Failed" | "Cancelled";
  verificationStatus: string;
}

export interface BkashWebhookPayload {
  paymentId: string;
  trxId: string;
  amount: string;
  currency: string;
  status: "Completed" | "Failed" | "Cancelled";
  merchantInvoiceNumber: string;
  timestamp: string;
}

export interface BkashProcessResult {
  success: boolean;
  paymentId: string;
  trxId?: string;
  isDuplicate?: boolean;
  status: "COMPLETED" | "FAILED" | "CANCELLED" | "PENDING";
  error?: string;
  message?: string;
}
