import nodemailer from "nodemailer";

export interface PurchaseReceiptData {
  courseTitle: string;
  amount: number;
  currency: string;
  transactionId: string;
  date: Date;
  isMockDemo: boolean;
}

export interface SentEmailRecord {
  to: string;
  subject: string;
  text: string;
  html: string;
  sentAt: Date;
}

// In-memory store for mock transport / test verification
const mockSentEmails: SentEmailRecord[] = [];

export function getMockSentEmails(): SentEmailRecord[] {
  return [...mockSentEmails];
}

export function clearMockSentEmails(): void {
  mockSentEmails.length = 0;
}

function getMailTransporter() {
  const transportMode = process.env.MAIL_TRANSPORT || (process.env.NODE_ENV === "production" ? "smtp" : "mock");

  if (transportMode === "mock") {
    return null; // Mock transport handled in sendEmail
  }

  if (transportMode === "sendmail") {
    return nodemailer.createTransport({
      sendmail: true,
      newline: "unix",
      path: "/usr/sbin/sendmail",
    });
  }

  // SMTP transport: ALWAYS use 127.0.0.1, never localhost (avoids IPv6 ::1 resolution trap)
  const host = process.env.MAIL_HOST || "127.0.0.1";
  const port = parseInt(process.env.MAIL_PORT || "25", 10);
  const secure = process.env.MAIL_SECURE === "true";

  const auth = process.env.MAIL_USER
    ? {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS || "",
      }
    : undefined;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth,
    tls: {
      rejectUnauthorized: process.env.MAIL_REJECT_UNAUTHORIZED !== "false",
    },
  });
}

const FROM_ADDRESS = process.env.MAIL_FROM || '"FunBees English LMS" <noreply@funbeesenglish.com>';

async function sendEmail(params: { to: string; subject: string; text: string; html: string }): Promise<void> {
  const { to, subject, text, html } = params;
  const transportMode = process.env.MAIL_TRANSPORT || (process.env.NODE_ENV === "production" ? "smtp" : "mock");

  if (transportMode === "mock") {
    mockSentEmails.push({
      to,
      subject,
      text,
      html,
      sentAt: new Date(),
    });
    // Safe logging without tokens, passwords, or secrets
    console.log(`[MAIL MOCK] Simulated dispatch to ${to} — Subject: "${subject}"`);
    return;
  }

  const transporter = getMailTransporter();
  if (!transporter) {
    throw new Error("Mail transporter configuration failed");
  }

  try {
    await transporter.sendMail({
      from: FROM_ADDRESS,
      to,
      subject,
      text,
      html,
    });
    console.log(`[MAIL SMTP] Dispatched to ${to} — Subject: "${subject}"`);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(`[MAIL ERROR] Failed to send email to ${to}:`, errorMsg);
    // Never silently swallow mail transmission failures
    throw new Error(`Email delivery failed: ${errorMsg}`);
  }
}

// -------------------------------------------------------------
// BRANDED EMAIL TEMPLATES
// -------------------------------------------------------------

function renderEmailLayout(title: string, contentHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b; }
    .wrapper { max-width: 600px; margin: 20px auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
    .header { background: #0f172a; padding: 24px 32px; text-align: center; }
    .brand { color: #f59e0b; font-size: 22px; font-weight: 800; text-decoration: none; letter-spacing: -0.5px; }
    .brand-sub { color: #94a3b8; font-size: 12px; display: block; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px; }
    .body { padding: 32px; line-height: 1.6; }
    .h1 { font-size: 20px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #d97706; color: #ffffff !important; padding: 12px 28px; font-weight: 600; font-size: 15px; border-radius: 8px; text-decoration: none; margin: 20px 0; text-align: center; }
    .notice { background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 12px 16px; font-size: 13px; color: #92400e; margin: 16px 0; }
    .footer { padding: 20px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; font-size: 12px; color: #64748b; line-height: 1.5; }
    .alt-link { word-break: break-all; font-size: 12px; color: #64748b; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <span class="brand">FunBees English LMS</span>
      <span class="brand-sub">Fluency &middot; IELTS &middot; Professional Mastery</span>
    </div>
    <div class="body">
      ${contentHtml}
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} FunBees English LMS. All rights reserved.</p>
      <p>This is an automated communication regarding your account security. Please do not reply directly to this email.</p>
    </div>
  </div>
</body>
</html>`;
}

// -------------------------------------------------------------
// PUBLIC EMAIL ACTIONS
// -------------------------------------------------------------

/**
 * 1. Password Reset Request Email
 */
export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  const subject = "Reset Your FunBees English LMS Password";

  const text = `Hello,

We received a request to reset the password for your FunBees English LMS account (${to}).

To set a new password, visit the link below (valid for 1 hour):
${resetUrl}

If you did not request a password reset, you can safely ignore this email. Your account remains secure.

— FunBees English LMS Team
https://funbeesenglish.com
`;

  const contentHtml = `
    <h1 class="h1">Password Reset Request</h1>
    <p>Hello,</p>
    <p>We received a request to reset the password for your account (<strong>${to}</strong>).</p>
    <p>Click the button below to choose a new password. For your security, this link expires in <strong>1 hour</strong>.</p>
    <div style="text-align: center;">
      <a href="${resetUrl}" class="btn">Reset Password</a>
    </div>
    <div class="notice">
      <strong>Didn't request this?</strong> If you did not make this request, you can safely disregard this email. Your current password remains active and secure.
    </div>
    <div class="alt-link">
      If the button above does not work, copy and paste this URL into your browser:<br>
      <a href="${resetUrl}">${resetUrl}</a>
    </div>
  `;

  const html = renderEmailLayout("Reset Your Password", contentHtml);
  await sendEmail({ to, subject, text, html });
}

/**
 * 2. Password Changed Notification Email
 */
export async function sendPasswordChangedEmail(to: string): Promise<void> {
  const subject = "Your FunBees English LMS Password Was Changed";

  const text = `Hello,

This email confirms that the password for your FunBees English LMS account (${to}) was successfully updated.

All previous active sessions have been signed out.

If you made this change, no further action is required.
If you did NOT make this change, please contact platform support immediately or submit a new password reset request to secure your account.

— FunBees English LMS Security
https://funbeesenglish.com
`;

  const contentHtml = `
    <h1 class="h1">Password Successfully Changed</h1>
    <p>Hello,</p>
    <p>This is confirmation that the password for your FunBees English LMS account (<strong>${to}</strong>) has been successfully changed.</p>
    <p>As a security precaution, all prior active login sessions have been invalidated.</p>
    <div class="notice">
      <strong>Important:</strong> If you did not make this change, someone may have unauthorized access to your account. Please submit a new password reset immediately or contact support.
    </div>
  `;

  const html = renderEmailLayout("Password Changed", contentHtml);
  await sendEmail({ to, subject, text, html });
}

/**
 * 3. Purchase & Enrollment Receipt Email
 */
export async function sendPurchaseReceiptEmail(to: string, receipt: PurchaseReceiptData): Promise<void> {
  const subject = `Receipt for Your Enrollment in ${receipt.courseTitle}`;
  const formattedDate = receipt.date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const demoNoticeText = receipt.isMockDemo
    ? "\n*** DEMONSTRATION NOTICE ***\nThis is a simulation receipt for a test transaction in staging mode. No actual currency was transferred.\n"
    : "";

  const text = `Hello,

Thank you for enrolling with FunBees English LMS!${demoNoticeText}

Enrollment Receipt Summary:
---------------------------------------------
Course:         ${receipt.courseTitle}
Amount Paid:    ${receipt.currency} ${receipt.amount.toFixed(2)}
Transaction ID: ${receipt.transactionId}
Date:           ${formattedDate}
Status:         Completed & Active
---------------------------------------------

You have immediate access to all curriculum modules, lesson video clinics, and downloadable exercises.

Start learning now:
https://funbeesenglish.com/student

— FunBees English LMS Academic Team
`;

  const demoNoticeHtml = receipt.isMockDemo
    ? `<div class="notice" style="background-color: #eff6ff; border-color: #bfdbfe; color: #1e40af;">
        <strong>Demonstration Transaction:</strong> This receipt was generated in demonstration / staging mode. No actual currency was transferred.
      </div>`
    : "";

  const contentHtml = `
    <h1 class="h1">Enrollment & Payment Receipt</h1>
    <p>Hello,</p>
    <p>Thank you for enrolling in <strong>${receipt.courseTitle}</strong>. Your payment has been confirmed and your enrollment is now active.</p>
    ${demoNoticeHtml}
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 10px 0; color: #64748b;">Course Title</td>
        <td style="padding: 10px 0; text-align: right; font-weight: 600;">${receipt.courseTitle}</td>
      </tr>
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 10px 0; color: #64748b;">Amount Paid</td>
        <td style="padding: 10px 0; text-align: right; font-weight: 600;">${receipt.currency} ${receipt.amount.toFixed(2)}</td>
      </tr>
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 10px 0; color: #64748b;">Transaction Reference</td>
        <td style="padding: 10px 0; text-align: right; font-family: monospace;">${receipt.transactionId}</td>
      </tr>
      <tr>
        <td style="padding: 10px 0; color: #64748b;">Date</td>
        <td style="padding: 10px 0; text-align: right;">${formattedDate}</td>
      </tr>
    </table>
    <div style="text-align: center;">
      <a href="https://funbeesenglish.com/student" class="btn">Go to Student Dashboard</a>
    </div>
  `;

  const html = renderEmailLayout("Payment Receipt", contentHtml);
  await sendEmail({ to, subject, text, html });
}

/**
 * 4. Signup Verification Email
 */
export async function sendSignupVerificationEmail(to: string, verifyUrl: string): Promise<void> {
  const subject = "Verify Your Email Address — FunBees English LMS";

  const text = `Hello,

Welcome to FunBees English LMS! Please verify your email address to confirm your account:
${verifyUrl}

Verifying your email ensures uninterrupted access to certified course completion credentials and instructor feedback.

— FunBees English LMS Team
https://funbeesenglish.com
`;

  const contentHtml = `
    <h1 class="h1">Welcome to FunBees English LMS</h1>
    <p>Hello,</p>
    <p>Thank you for creating an account with FunBees English LMS. Please confirm that <strong>${to}</strong> belongs to you by verifying your email address.</p>
    <div style="text-align: center;">
      <a href="${verifyUrl}" class="btn">Verify Email Address</a>
    </div>
    <div class="alt-link">
      If the button does not work, copy and paste this link into your browser:<br>
      <a href="${verifyUrl}">${verifyUrl}</a>
    </div>
  `;

  const html = renderEmailLayout("Verify Email", contentHtml);
  await sendEmail({ to, subject, text, html });
}
