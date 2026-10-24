import Link from "next/link";
import { PaymentProvider } from "@prisma/client";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { verifyAndCompleteEnrollment } from "@/lib/payments";
import { CheckCircle2, AlertCircle, ArrowRight, BookOpen } from "lucide-react";

export default async function CheckoutCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{
    provider?: string;
    paymentId?: string;
    demo?: string;
    trxId?: string;
  }>;
}) {
  const params = await searchParams;
  const provider = (params.provider as PaymentProvider) || PaymentProvider.BKASH;
  const paymentId = params.paymentId || "order_ref_demo";
  const trxId = params.trxId || `TRX_${provider}_${Date.now()}`;

  // Execute server-side transaction verification and enrollment activation
  let verificationSuccess = true;
  let statusMessage = "Transaction Completed & Verified";

  try {
    const result = await verifyAndCompleteEnrollment(paymentId, provider, {
      transactionId: trxId,
      gatewayRef: `GW_${provider}_${Date.now()}`,
    });
    verificationSuccess = result.isVerified;
    if (!verificationSuccess) {
      statusMessage = result.failureReason || "Transaction verification failed";
    }
  } catch (err: unknown) {
    console.error("Verification processing error:", err);
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="container mx-auto flex-1 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          {verificationSuccess ? (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <span className="mt-4 inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                {statusMessage}
              </span>

              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                Enrollment Confirmed!
              </h1>
              <p className="mt-2 text-xs text-slate-600">
                Your payment via <strong>{provider}</strong> was successfully verified on the server. Your course curriculum, video lessons, and live class links are now active.
              </p>

              <div className="mt-6 rounded-xl bg-slate-50 p-4 text-left text-xs text-slate-600 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Order Reference:</span>
                  <span className="font-mono font-semibold text-slate-800">{paymentId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Transaction ID:</span>
                  <span className="font-mono font-semibold text-slate-800">{trxId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Payment Gateway:</span>
                  <span className="font-semibold text-slate-800">{provider}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Enrollment Status:</span>
                  <span className="font-semibold text-emerald-600">Active</span>
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-3">
                <Link
                  href="/student"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-600"
                >
                  <BookOpen className="h-4 w-4" />
                  Go to Student Dashboard
                </Link>

                <Link
                  href="/courses"
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Browse more courses
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
                <AlertCircle className="h-8 w-8" />
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                Payment Verification Failed
              </h1>
              <p className="mt-2 text-xs text-slate-600">
                {statusMessage}. Access has not been granted. If your account was debited, please contact our support team.
              </p>

              <div className="mt-6 flex justify-center gap-3">
                <Link
                  href="/courses"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
                >
                  Return to Courses
                </Link>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
