# bKash Tokenized Checkout & Webhook Integration Design

**Document Version:** 1.0.0  
**Target Gateway:** bKash Tokenized Checkout API (v1.2.0-beta)  
**System:** FunBees English LMS  
**Status:** Prepared Architecture (Zero-Deployment / Switched Off until Merchant Credentials Arrive)

---

## 1. Executive Overview

This specification establishes the production architecture for bKash integration on FunBees English LMS. It details the exact call sequence, data persistence, payment state machine, idempotent callback handling, and webhook security boundaries required to eliminate launch risks before official bKash merchant credentials arrive.

In strict adherence to project constraints:
- The existing checkout flow (`/checkout/[courseId]`) remains completely untouched in this phase.
- The new tokenized checkout client, service layer, and webhook route are built alongside and tested against a high-fidelity mock server that mirrors bKash's official API specifications.
- `isMockDemo` remains honest: receipts and client indicators explicitly state demonstration mode until live credentials are configured.

---

## 2. bKash Tokenized Checkout Call Sequence

```
Student / Browser             FunBees LMS Backend                     bKash Gateway
       |                               |                                     |
       | 1. Selects bKash & Submits    |                                     |
       |------------------------------>|                                     |
       |                               | 2. POST /tokenized/checkout/token/grant
       |                               |    (app_key, app_secret)            |
       |                               |------------------------------------>|
       |                               |    <- Returns id_token (1h TTL)     |
       |                               |<------------------------------------|
       |                               |                                     |
       |                               | 3. Create DB Payment row (PENDING)  |
       |                               |    Generate unique merchantInvoice  |
       |                               |                                     |
       |                               | 4. POST /tokenized/checkout/create  |
       |                               |    (id_token, amount, invoice, cb)  |
       |                               |------------------------------------>|
       |                               |    <- Returns paymentID & bkashURL  |
       |                               |<------------------------------------|
       |                               |                                     |
       | 5. Redirect to bkashURL       |                                     |
       |<------------------------------|                                     |
       |                                                                     |
       | 6. Student enters PIN & OTP on bKash Hosted Page                    |
       |-------------------------------------------------------------------->|
       |                                                                     |
       | 7. bKash redirects browser to callbackURL?paymentID=...&status=success
       |------------------------------>|                                     |
       |                               | 8. POST /tokenized/checkout/execute |
       |                               |    (id_token, paymentID)            |
       |                               |------------------------------------>|
       |                               |    <- Returns trxID, status=Complete|
       |                               |<------------------------------------|
       |                               |                                     |
       |                               | 9. Atomic DB Transaction:           |
       |                               |    - Transition Payment -> COMPLETED|
       |                               |    - Provision ACTIVE Enrollment    |
       |                               |    - Record AuditLog & PaymentEvent |
       |                               |    - Dispatch Receipt Email         |
       |                               |                                     |
       | 10. Redirect to /student      |                                     |
       |<------------------------------|                                     |
```

### Call Stages:
1. **Grant Token (`POST /tokenized/checkout/token/grant`):**
   - Headers: `username`, `password`.
   - Body: `{ "app_key": "...", "app_secret": "..." }`.
   - Caches `id_token` in-memory for 50 minutes (TTL is 3,600s; 10-minute renewal buffer).
2. **Create Payment (`POST /tokenized/checkout/create`):**
   - Headers: `Authorization: <id_token>`, `X-APP-Key: <app_key>`.
   - Body:
     ```json
     {
       "mode": "0011",
       "payerReference": "FB-STU-2026-0001",
       "callbackURL": "https://funbeesenglish.com/api/webhooks/bkash",
       "amount": "2500.00",
       "currency": "BDT",
       "intent": "sale",
       "merchantInvoiceNumber": "FB-INV-cmvmqg78e000c-1730000000"
     }
     ```
   - Returns `paymentID` (e.g. `TR0011...`) and `bkashURL`.
3. **Execute Payment (`POST /tokenized/checkout/execute`):**
   - Invoked upon customer completion. Confirms funds transfer. Returns `trxID`, `customerMsisdn`, and `transactionStatus: "Completed"`.
4. **Query Payment Status (`POST /tokenized/checkout/payment/status`):**
   - Fallback reconciliation endpoint. Queried if callback dropped or if the browser disconnected before execution completed.

---

## 3. Data Schema & Payment State Machine

```
      [ CREATE ORDER ]
             |
             v
         ( PENDING )
          /   |   \
         /    |    \
Customer Cancel|    Payment Error
       v       |      v
  ( CANCELLED )|  ( FAILED )
               v
     bKash Executed & Validated
               v
        ( COMPLETED )
               |
         Refund Approved
               v
         ( REFUNDED )
```

### Database Mapping:
- **`Payment` Table:**
  - `id`: CUID identifier (internal).
  - `amount`: Authentic server-side Decimal fee.
  - `currency`: `"BDT"`.
  - `provider`: `PaymentProvider.BKASH`.
  - `status`: `PENDING` -> `COMPLETED` | `FAILED` | `CANCELLED`.
  - `paymentGatewayRef`: Stores bKash `paymentID`.
  - `transactionId`: Stores confirmed bKash `trxID`.
  - `enrollmentId`: Foreign key to provisioned `Enrollment` record.
- **`PaymentEvent` Table (Immutable Webhook Journal):**
  - `id`: CUID.
  - `paymentId`: References `Payment.id`.
  - `provider`: `BKASH`.
  - `eventType`: `"WEBHOOK_RECEIVED"` or `"CALLBACK_EXECUTED"`.
  - `payload`: Exact raw JSON received from bKash.
  - `idempotencyKey`: Unique constraint index `bkash-evt-${paymentID}-${trxID || status}`.

---

## 4. Idempotency & Concurrency Safeguards

1. **Unique Merchant Invoice Generator:**
   - Format: `FB-INV-${paymentId}-${Date.now()}`.
   - Prevents bKash rejection code `2023` ("Duplicate Merchant Invoice Number").
2. **Duplicate Callback & Webhook Replay Handling:**
   - When a callback or webhook arrives:
     1. Look up `Payment` record by `paymentGatewayRef` (`paymentID`).
     2. **State Check:** If `payment.status === PaymentStatus.COMPLETED`:
        - **Absorb Duplicate:** Return `{ success: true, isDuplicate: true, message: "Payment already completed." }`.
        - Do NOT re-execute enrollment logic.
        - Do NOT increment analytics counters.
        - Do NOT re-send purchase receipt emails.
3. **Enrollment Deduplication Guard:**
   - Enforce single active enrollment per `(userId, courseId)` via `prisma.enrollment.upsert`.
4. **Fail-Closed Verification:**
   - Reject unmapped payment IDs.
   - Reject amount mismatches: if bKash reports an amount differing from `payment.amount`, transition to `FAILED` and refuse enrollment.

---

## 5. Webhook Security Architecture (`/api/webhooks/bkash`)

1. **Endpoint Specification:**
   - Route: `POST /api/webhooks/bkash`.
   - Content-Type: `application/json`.
2. **Authentication & Integrity Validation:**
   - Request signature header `X-bKash-Signature` validated using HMAC-SHA256 with `process.env.BKASH_WEBHOOK_SECRET`.
   - In development/mock mode, signature validation enforces timing-safe comparisons.
3. **Payload Structure:**
   ```json
   {
     "paymentId": "TR0011730000001",
     "trxId": "BKASH_TRX_9928172",
     "amount": "2500.00",
     "currency": "BDT",
     "status": "Completed",
     "merchantInvoiceNumber": "FB-INV-cmvmqg78e000c-1730000000",
     "timestamp": "2026-10-27T02:00:00.000Z"
   }
   ```
4. **Idempotent Webhook Processing Flow:**
   - Step 1: Validate signature. If invalid, return HTTP 401 Unauthorized.
   - Step 2: Extract `paymentId` and query database. If payment not found, return HTTP 404 (fail closed).
   - Step 3: Record event in `PaymentEvent` with unique `idempotencyKey`. If key already exists, return HTTP 200 OK immediately.
   - Step 4: If `payment.status` is already `COMPLETED`, return HTTP 200 OK.
   - Step 5: If valid and pending, execute payment completion and enrollment provisioning atomically via `prisma.$transaction`. Return HTTP 200 OK.
