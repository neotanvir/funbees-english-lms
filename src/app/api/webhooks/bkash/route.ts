import { NextRequest, NextResponse } from "next/server";
import { bkashService } from "@/lib/payments/bkash/service";
import { BkashWebhookPayload } from "@/lib/payments/bkash/types";

/**
 * bKash Webhook Receiver Endpoint.
 *
 * Receives asynchronous IPN/Webhook events from bKash payment gateway.
 * Enforces timing-safe HMAC-SHA256 signature verification, idempotent
 * payment completion, and fail-closed security.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    if (!rawBody || rawBody.trim() === "") {
      return NextResponse.json(
        { success: false, error: "Empty webhook payload" },
        { status: 400 }
      );
    }

    const signature =
      request.headers.get("x-bkash-signature") ||
      request.headers.get("X-bKash-Signature");

    let payload: BkashWebhookPayload;
    try {
      payload = JSON.parse(rawBody) as BkashWebhookPayload;
    } catch {
      return NextResponse.json(
        { success: false, error: "Malformed JSON payload" },
        { status: 400 }
      );
    }

    const result = await bkashService.handleWebhook(payload, rawBody, signature);

    if (!result.success) {
      const isAuthError = result.error?.toLowerCase().includes("signature");
      const isNotFoundError = result.error?.toLowerCase().includes("unknown");
      const status = isAuthError ? 401 : isNotFoundError ? 404 : 400;

      return NextResponse.json(
        {
          success: false,
          error: result.error,
          paymentId: result.paymentId,
          status: result.status,
        },
        { status }
      );
    }

    return NextResponse.json(
      {
        received: true,
        success: true,
        paymentId: result.paymentId,
        trxId: result.trxId,
        isDuplicate: result.isDuplicate || false,
        status: result.status,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("[bKash Webhook Error]", err);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
