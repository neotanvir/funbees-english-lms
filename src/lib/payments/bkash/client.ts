import {
  BkashConfig,
  BkashGrantTokenResponse,
  BkashCreatePaymentRequest,
  BkashCreatePaymentResponse,
  BkashExecutePaymentResponse,
  BkashQueryPaymentResponse,
} from "./types";
import { mockBkashServer } from "./mock-server";

export class BkashClient {
  private config: BkashConfig;
  private cachedToken: string | null = null;
  private tokenExpiresAt = 0;

  constructor(config?: Partial<BkashConfig>) {
    this.config = {
      baseUrl: config?.baseUrl || process.env.BKASH_BASE_URL || "https://tokenized.sandbox.bka.sh/v1.2.0-beta",
      appKey: config?.appKey || process.env.BKASH_APP_KEY || "",
      appSecret: config?.appSecret || process.env.BKASH_APP_SECRET || "",
      username: config?.username || process.env.BKASH_USERNAME || "",
      password: config?.password || process.env.BKASH_PASSWORD || "",
      webhookSecret: config?.webhookSecret || process.env.BKASH_WEBHOOK_SECRET || "funbees_bkash_webhook_secret_default",
    };
  }

  public isConfigured(): boolean {
    return Boolean(
      this.config.appKey &&
      this.config.appSecret &&
      this.config.username &&
      this.config.password
    );
  }

  public isMockMode(): boolean {
    return process.env.NODE_ENV !== "production" || !this.isConfigured() || process.env.BKASH_MOCK === "true";
  }

  public async getValidToken(): Promise<string> {
    if (this.cachedToken && Date.now() < this.tokenExpiresAt - 60000) {
      return this.cachedToken;
    }

    const grantRes = await this.grantToken();
    if (grantRes.statusCode !== "0000" || !grantRes.id_token) {
      throw new Error(`Failed to grant bKash token: ${grantRes.statusMessage} (Code: ${grantRes.statusCode})`);
    }

    this.cachedToken = grantRes.id_token;
    this.tokenExpiresAt = Date.now() + (grantRes.expires_in || 3600) * 1000;
    return this.cachedToken;
  }

  public async grantToken(): Promise<BkashGrantTokenResponse> {
    if (this.isMockMode()) {
      return mockBkashServer.grantToken(this.config.appKey || "mock_key", this.config.appSecret || "mock_secret");
    }

    const res = await fetch(`${this.config.baseUrl}/tokenized/checkout/token/grant`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        username: this.config.username,
        password: this.config.password,
      },
      body: JSON.stringify({
        app_key: this.config.appKey,
        app_secret: this.config.appSecret,
      }),
    });

    return (await res.json()) as BkashGrantTokenResponse;
  }

  public async createPayment(req: BkashCreatePaymentRequest): Promise<BkashCreatePaymentResponse> {
    const token = await this.getValidToken();

    if (this.isMockMode()) {
      return mockBkashServer.createPayment(token, this.config.appKey || "mock_key", req);
    }

    const res = await fetch(`${this.config.baseUrl}/tokenized/checkout/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: token,
        "X-APP-Key": this.config.appKey,
      },
      body: JSON.stringify(req),
    });

    return (await res.json()) as BkashCreatePaymentResponse;
  }

  public async executePayment(paymentID: string): Promise<BkashExecutePaymentResponse> {
    const token = await this.getValidToken();

    if (this.isMockMode()) {
      return mockBkashServer.executePayment(token, paymentID);
    }

    const res = await fetch(`${this.config.baseUrl}/tokenized/checkout/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: token,
        "X-APP-Key": this.config.appKey,
      },
      body: JSON.stringify({ paymentID }),
    });

    return (await res.json()) as BkashExecutePaymentResponse;
  }

  public async queryPayment(paymentID: string): Promise<BkashQueryPaymentResponse> {
    const token = await this.getValidToken();

    if (this.isMockMode()) {
      return mockBkashServer.queryPayment(token, paymentID);
    }

    const res = await fetch(`${this.config.baseUrl}/tokenized/checkout/payment/status`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: token,
        "X-APP-Key": this.config.appKey,
      },
      body: JSON.stringify({ paymentID }),
    });

    return (await res.json()) as BkashQueryPaymentResponse;
  }

  public getWebhookSecret(): string {
    return this.config.webhookSecret;
  }
}

export const bkashClient = new BkashClient();
