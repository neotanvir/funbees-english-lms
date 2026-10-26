import { createHmac, randomBytes } from "crypto";
import {
  BkashGrantTokenResponse,
  BkashCreatePaymentRequest,
  BkashCreatePaymentResponse,
  BkashExecutePaymentResponse,
  BkashQueryPaymentResponse,
  BkashWebhookPayload,
} from "./types";

interface MockPaymentRecord {
  paymentID: string;
  amount: string;
  currency: string;
  merchantInvoiceNumber: string;
  callbackURL: string;
  status: "Initiated" | "Completed" | "Failed" | "Cancelled";
  trxID?: string;
  createdAt: string;
}

class MockBkashServer {
  private activeToken: string | null = null;
  private tokenExpiresAt = 0;
  private payments = new Map<string, MockPaymentRecord>();

  public reset(): void {
    this.activeToken = null;
    this.tokenExpiresAt = 0;
    this.payments.clear();
  }

  public grantToken(appKey: string, appSecret: string): BkashGrantTokenResponse {
    if (!appKey || !appSecret) {
      return {
        statusCode: "2001",
        statusMessage: "Invalid App Key or App Secret",
        id_token: "",
        token_type: "",
        expires_in: 0,
        refresh_token: "",
      };
    }

    const token = `mock_bkash_token_${randomBytes(16).toString("hex")}`;
    this.activeToken = token;
    this.tokenExpiresAt = Date.now() + 3600 * 1000;

    return {
      statusCode: "0000",
      statusMessage: "Success",
      id_token: token,
      token_type: "Bearer",
      expires_in: 3600,
      refresh_token: `mock_refresh_${randomBytes(16).toString("hex")}`,
    };
  }

  public createPayment(
    token: string,
    appKey: string,
    req: BkashCreatePaymentRequest
  ): BkashCreatePaymentResponse {
    if (!this.isValidToken(token)) {
      return {
        statusCode: "2002",
        statusMessage: "Token Expired or Invalid",
        paymentID: "",
        bkashURL: "",
        callbackURL: "",
        amount: "",
        currency: "",
        intent: "",
        merchantInvoiceNumber: "",
        paymentCreateTime: "",
        transactionStatus: "Initiated",
      };
    }

    const paymentID = `TR0011${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const nowIso = new Date().toISOString();

    const record: MockPaymentRecord = {
      paymentID,
      amount: req.amount,
      currency: req.currency || "BDT",
      merchantInvoiceNumber: req.merchantInvoiceNumber,
      callbackURL: req.callbackURL,
      status: "Initiated",
      createdAt: nowIso,
    };

    this.payments.set(paymentID, record);

    return {
      statusCode: "0000",
      statusMessage: "Success",
      paymentID,
      bkashURL: `https://sandbox.payment.bkash.com/redirect/tokenized?paymentID=${paymentID}`,
      callbackURL: req.callbackURL,
      amount: req.amount,
      currency: req.currency || "BDT",
      intent: req.intent,
      merchantInvoiceNumber: req.merchantInvoiceNumber,
      paymentCreateTime: nowIso,
      transactionStatus: "Initiated",
    };
  }

  public executePayment(token: string, paymentID: string): BkashExecutePaymentResponse {
    if (!this.isValidToken(token)) {
      return {
        statusCode: "2002",
        statusMessage: "Token Expired or Invalid",
        paymentID,
        trxID: "",
        amount: "",
        currency: "",
        intent: "",
        merchantInvoiceNumber: "",
        customerMsisdn: "",
        paymentExecuteTime: "",
        transactionStatus: "Failed",
      };
    }

    const payment = this.payments.get(paymentID);
    if (!payment) {
      return {
        statusCode: "2005",
        statusMessage: "Payment ID Not Found",
        paymentID,
        trxID: "",
        amount: "",
        currency: "",
        intent: "",
        merchantInvoiceNumber: "",
        customerMsisdn: "",
        paymentExecuteTime: "",
        transactionStatus: "Failed",
      };
    }

    if (payment.status === "Completed" && payment.trxID) {
      // Return existing completed record
      return {
        statusCode: "0000",
        statusMessage: "Success",
        paymentID: payment.paymentID,
        trxID: payment.trxID,
        amount: payment.amount,
        currency: payment.currency,
        intent: "sale",
        merchantInvoiceNumber: payment.merchantInvoiceNumber,
        customerMsisdn: "01700000000",
        paymentExecuteTime: new Date().toISOString(),
        transactionStatus: "Completed",
      };
    }

    const trxID = `BKASH_TRX_${randomBytes(6).toString("hex").toUpperCase()}`;
    payment.status = "Completed";
    payment.trxID = trxID;

    return {
      statusCode: "0000",
      statusMessage: "Success",
      paymentID: payment.paymentID,
      trxID,
      amount: payment.amount,
      currency: payment.currency,
      intent: "sale",
      merchantInvoiceNumber: payment.merchantInvoiceNumber,
      customerMsisdn: "01700000000",
      paymentExecuteTime: new Date().toISOString(),
      transactionStatus: "Completed",
    };
  }

  public queryPayment(token: string, paymentID: string): BkashQueryPaymentResponse {
    const payment = this.payments.get(paymentID);
    if (!payment) {
      return {
        statusCode: "2005",
        statusMessage: "Payment ID Not Found",
        paymentID,
        trxID: "",
        amount: "",
        currency: "",
        intent: "",
        merchantInvoiceNumber: "",
        transactionStatus: "Failed",
        verificationStatus: "Unverified",
      };
    }

    return {
      statusCode: "0000",
      statusMessage: "Success",
      paymentID: payment.paymentID,
      trxID: payment.trxID || "",
      amount: payment.amount,
      currency: payment.currency,
      intent: "sale",
      merchantInvoiceNumber: payment.merchantInvoiceNumber,
      transactionStatus: payment.status,
      verificationStatus: payment.status === "Completed" ? "Complete" : "Incomplete",
    };
  }

  public generateWebhookSignature(payload: BkashWebhookPayload, secret: string): string {
    const dataString = JSON.stringify(payload);
    return createHmac("sha256", secret).update(dataString).digest("hex");
  }

  private isValidToken(token: string): boolean {
    return Boolean(this.activeToken && token === this.activeToken && Date.now() < this.tokenExpiresAt);
  }
}

export const mockBkashServer = new MockBkashServer();
