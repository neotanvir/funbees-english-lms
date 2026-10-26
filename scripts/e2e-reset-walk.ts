import { prisma } from "../src/lib/prisma";
import { requestPasswordReset, verifyResetToken, resetPasswordWithToken } from "../src/lib/auth/password-reset";
import { getMockSentEmails, clearMockSentEmails } from "../src/lib/mail";
import { verifyPassword, hashPassword } from "../src/lib/auth/password";

async function run() {
  console.log("=== STARTING E2E PASSWORD RESET WALK ===");
  clearMockSentEmails();

  const studentEmail = "student@funbees.test";
  const originalSeedPassword = "ETlHytjp36xYvZh6";
  const temporaryNewPassword = "NewStudentPass2026!";

  // 1. Initial user check
  const initialUser = await prisma.user.findUnique({
    where: { email: studentEmail },
    select: { id: true, email: true, tokenVersion: true, passwordHash: true }
  });

  if (!initialUser) {
    throw new Error(`Student ${studentEmail} not found in database!`);
  }
  console.log(`[1] Found user: ${initialUser.email}, initial tokenVersion: ${initialUser.tokenVersion}`);

  // 2. Request reset
  const reqRes = await requestPasswordReset(studentEmail);
  console.log(`[2] requestPasswordReset result:`, reqRes);

  const mockEmails = getMockSentEmails();
  console.log(`[3] Mock emails sent count: ${mockEmails.length}`);
  if (mockEmails.length === 0) {
    throw new Error("No mock email was sent!");
  }

  const resetEmail = mockEmails[mockEmails.length - 1];
  console.log(`[4] Email subject: "${resetEmail.subject}", to: "${resetEmail.to}"`);

  // Extract raw token from reset link in email body: /auth/reset-password?token=...
  const match = resetEmail.text.match(/token=([a-f0-9]+)/);
  if (!match) {
    throw new Error("Could not extract reset token from email body!");
  }
  const rawToken = match[1];
  console.log(`[5] Extracted raw token (length: ${rawToken.length}, preview: ${rawToken.slice(0, 8)}...)`);

  // 3. Verify token validation helper
  const tokenValidation = await verifyResetToken(rawToken);
  console.log(`[6] verifyResetToken isValid: ${tokenValidation.isValid}, userId: ${tokenValidation.userId}`);
  if (!tokenValidation.isValid || tokenValidation.userId !== initialUser.id) {
    throw new Error("Token validation failed or returned wrong userId!");
  }

  // 4. Reset password
  const resetRes = await resetPasswordWithToken(rawToken, temporaryNewPassword);
  console.log(`[7] resetPasswordWithToken result:`, resetRes);
  if (!resetRes.success) {
    throw new Error(`Password reset failed: ${resetRes.error}`);
  }

  // 5. Verify user state after reset
  const updatedUser = await prisma.user.findUnique({
    where: { email: studentEmail },
    select: { id: true, tokenVersion: true, passwordHash: true }
  });
  if (!updatedUser) throw new Error("Updated user not found");

  console.log(`[8] Post-reset tokenVersion: ${updatedUser.tokenVersion} (expected: ${initialUser.tokenVersion + 1})`);
  if (updatedUser.tokenVersion !== initialUser.tokenVersion + 1) {
    throw new Error("tokenVersion was not incremented!");
  }

  // Verify old password fails
  const oldPassWorks = await verifyPassword(originalSeedPassword, updatedUser.passwordHash);
  console.log(`[9] Old password works with new hash: ${oldPassWorks} (expected: false)`);
  if (oldPassWorks) {
    throw new Error("Old password still works after reset!");
  }

  // Verify new password works
  const newPassWorks = await verifyPassword(temporaryNewPassword, updatedUser.passwordHash);
  console.log(`[10] New password works with new hash: ${newPassWorks} (expected: true)`);
  if (!newPassWorks) {
    throw new Error("New password does not work!");
  }

  // 6. Test replay prevention
  const replayRes = await resetPasswordWithToken(rawToken, "AnotherPass2026!");
  console.log(`[11] Replay reset attempt success: ${replayRes.success} (expected: false)`);
  if (replayRes.success) {
    throw new Error("Replay attack succeeded! Token was not invalidated.");
  }

  // 7. Restore original seed password and keep tokenVersion
  console.log(`[12] Restoring original seed password...`);
  const restoredHash = await hashPassword(originalSeedPassword);
  await prisma.user.update({
    where: { email: studentEmail },
    data: { passwordHash: restoredHash }
  });

  const finalCheck = await prisma.user.findUnique({
    where: { email: studentEmail },
    select: { passwordHash: true }
  });
  const restoredWorks = await verifyPassword(originalSeedPassword, finalCheck!.passwordHash);
  console.log(`[13] Restored seed password verification: ${restoredWorks}`);
  if (!restoredWorks) {
    throw new Error("Failed to restore original seed password!");
  }

  console.log("=== E2E PASSWORD RESET WALK COMPLETED SUCCESSFULLY ===");
}

run()
  .catch((err) => {
    console.error("E2E Reset Walk FAILED:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
