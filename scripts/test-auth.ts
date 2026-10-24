import assert from "node:assert";

process.env.NODE_ENV = "test";

import { hashPassword, verifyPassword } from "../src/lib/auth/password";
import { createSessionToken, verifySessionToken } from "../src/lib/auth/session";
import { hasRole, isAdmin, isInstructor, isStudent, assertRole, AuthorizationError } from "../src/lib/auth/roles";

async function runAuthTests() {
  console.log("Starting Auth & RBAC unit tests...");

  // 1. Password Hashing & Verification
  const password = "SecureStudentPass123!";
  const hash = await hashPassword(password);
  assert.ok(hash.includes(":"), "Hash must contain salt separator");

  const valid = await verifyPassword(password, hash);
  assert.strictEqual(valid, true, "Valid password should verify successfully");

  const invalid = await verifyPassword("WrongPassword123!", hash);
  assert.strictEqual(invalid, false, "Wrong password should fail verification");

  // DoS prevention: max length guard
  const oversizedPassword = "A".repeat(129);
  await assert.rejects(
    async () => hashPassword(oversizedPassword),
    /must not exceed 128 characters/,
    "Oversized password must be rejected"
  );
  assert.strictEqual(await verifyPassword(oversizedPassword, hash), false);
  console.log("✔ Password hashing, timing-safe verification & DoS limit checks passed");

  // 2. Session Token Creation & Verification
  const payload = {
    userId: "usr_student_01",
    email: "student@funbeesenglish.com",
    role: "STUDENT" as const,
    tokenVersion: 1,
  };
  const token = createSessionToken(payload, 2); // 2 hours
  assert.ok(token.includes("."), "Session token must have signature");

  const verified = verifySessionToken(token);
  assert.ok(verified, "Session token should verify");
  assert.strictEqual(verified?.userId, payload.userId);
  assert.strictEqual(verified?.role, "STUDENT");
  assert.strictEqual(verified?.tokenVersion, 1);

  // Tampered token test
  const tamperedToken = token.slice(0, -4) + "abcd";
  assert.strictEqual(verifySessionToken(tamperedToken), null, "Tampered token must fail");

  // Malformed segment test (extra dot)
  assert.strictEqual(verifySessionToken(token + ".extra"), null, "Extra segment must fail");

  // Fail-secure test: production without secret must throw
  const savedEnv = process.env.NODE_ENV;
  const savedSecret = process.env.BETTER_AUTH_SECRET;
  const savedAuthSecret = process.env.AUTH_SECRET;
  try {
    process.env.NODE_ENV = "production";
    delete process.env.BETTER_AUTH_SECRET;
    delete process.env.AUTH_SECRET;
    assert.throws(() => createSessionToken(payload), /FATAL SECURITY ERROR/);
    console.log("✔ Production environment without secret fails safely (no fallback leak)");
  } finally {
    process.env.NODE_ENV = savedEnv;
    if (savedSecret) process.env.BETTER_AUTH_SECRET = savedSecret;
    if (savedAuthSecret) process.env.AUTH_SECRET = savedAuthSecret;
  }
  console.log("✔ Session token generation, tokenVersion tracking & signature verification passed");

  // 3. RBAC Role Assertions
  assert.strictEqual(isAdmin("ADMIN"), true);
  assert.strictEqual(isAdmin("STUDENT"), false);
  assert.strictEqual(isInstructor("INSTRUCTOR"), true);
  assert.strictEqual(isInstructor("ADMIN"), true, "ADMIN should have instructor capabilities");
  assert.strictEqual(isStudent("STUDENT"), true);
  assert.strictEqual(isStudent("ADMIN"), true);

  // Empty role array guard
  assert.strictEqual(hasRole("ADMIN", []), false, "Empty allowedRoles must return false");
  assert.strictEqual(hasRole("ADMIN", ["INSTRUCTOR"]), true, "ADMIN should satisfy instructor role");
  assert.strictEqual(hasRole("STUDENT", ["INSTRUCTOR", "ADMIN"]), false, "STUDENT should fail instructor role");

  assert.doesNotThrow(() => assertRole("ADMIN", ["INSTRUCTOR"]));
  assert.throws(() => assertRole("STUDENT", ["INSTRUCTOR"]), AuthorizationError);
  console.log("✔ RBAC role checks, boundary guards & hierarchical assertions passed");

  console.log("\nALL AUTH & RBAC TESTS PASSED SUCCESSFULLY! 🚀");
}

runAuthTests().catch((err) => {
  console.error("Auth tests failed:", err);
  process.exit(1);
});
