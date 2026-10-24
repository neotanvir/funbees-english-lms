/**
 * FunBees English LMS — Security Regression Suite
 *
 * Locks in the fixes for the two Critical findings from the ZCode audit.
 * These paths had no coverage, which is why the defects survived three phases
 * of green test runs.
 *
 * CRIT-1  Checkout callback allowed a free enrollment: the gateway was chosen
 *         from the URL, and the MANUAL adapter approves any transaction id, so
 *         any pending payment could be routed through it and activated.
 * CRIT-2  Authorization catch blocks granted access when a query failed.
 */

import { verifyAndCompleteEnrollment } from "../src/lib/payments";
import { ManualPaymentAdapter } from "../src/lib/payments/manual";

let totalTests = 0;
let passedTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${testName}`);
  } else {
    console.error(`  [FAIL] ${testName}${detail ? ` — ${detail}` : ""}`);
    process.exitCode = 1;
  }
}

async function run() {
  console.log("=======================================================");
  console.log("  SECURITY REGRESSION SUITE");
  console.log("=======================================================");

  console.log("\nCRIT-1 — checkout callback cannot grant a free enrollment");

  // An unknown reference must be denied. Equally, if the lookup itself throws
  // (database unreachable), the result must still be a denial rather than the
  // caller's requested outcome.
  const unknown = await verifyAndCompleteEnrollment("pay_does_not_exist", "usr_attacker", {
    transactionId: "ANY_TRX_VALUE",
  });
  assert(
    unknown.isVerified === false,
    "unknown payment reference is denied",
    `got isVerified=${unknown.isVerified}`
  );
  assert(
    typeof unknown.failureReason === "string" && unknown.failureReason.length > 0,
    "denial carries a reason"
  );

  // The caller may no longer name the gateway. This is a compile-time guarantee
  // (the parameter is gone), asserted here so the intent is recorded: the
  // provider is read from the stored payment record.
  assert(
    verifyAndCompleteEnrollment.length === 3,
    "verifyAndCompleteEnrollment takes (paymentId, actingUserId, params) — no caller-chosen provider",
    `arity=${verifyAndCompleteEnrollment.length}`
  );

  // The MANUAL adapter approves anything by design: it models an administrator
  // confirming an offline bank transfer. That is exactly why a self-service
  // caller must never be able to select it, so the hazard is asserted rather
  // than assumed.
  const manual = new ManualPaymentAdapter();
  const manualResult = await manual.verifyTransaction({
    paymentId: "pay_anything",
    transactionId: "NOT_A_REAL_TRANSACTION",
  });
  assert(
    manualResult.isVerified === true,
    "MANUAL adapter still approves any transaction id (hence it must stay admin-gated)"
  );

  const manualEmpty = await manual.verifyTransaction({ paymentId: "pay_anything" });
  assert(
    manualEmpty.isVerified === false,
    "MANUAL adapter rejects a missing transaction id"
  );

  console.log("\nCRIT-2 — authorization fails closed");

  // Guard against the pattern returning: a catch block that grants access.
  const { readFileSync } = await import("fs");
  const learningSource = readFileSync("src/lib/learning.ts", "utf8");
  const failOpen = /}\s*catch[^{]*{[^}]*hasAccess\s*=\s*true/s.test(learningSource);
  assert(!failOpen, "no catch block in learning.ts sets hasAccess = true");

  console.log("\n=======================================================");
  console.log(`  SECURITY SUITE: ${passedTests}/${totalTests} TESTS PASSED`);
  console.log("=======================================================");
}

run().catch((err) => {
  console.error("Security suite crashed:", err);
  process.exit(1);
});
