"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { verifyEmailAction } from "@/app/auth/actions";
import { CheckCircle2, AlertCircle, ArrowRight, Loader2 } from "lucide-react";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState<"loading" | "success" | "error">(token ? "loading" : "error");
  const [errorMessage, setErrorMessage] = useState<string>(
    token ? "" : "No verification token was provided in the link."
  );

  useEffect(() => {
    if (!token) return;

    let isMounted = true;
    verifyEmailAction(token).then((res) => {
      if (!isMounted) return;
      if (res.success) {
        setStatus("success");
      } else {
        setStatus("error");
        setErrorMessage(res.error || "This verification link is invalid or has expired.");
      }
    });

    return () => {
      isMounted = false;
    };
  }, [token]);

  return (
    <div className="w-full max-w-md space-y-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 font-bold text-white shadow-sm">
          FB
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Email Verification
        </h2>
      </div>

      {status === "loading" && (
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
          <p className="mt-3 text-sm text-slate-600">Verifying your email address...</p>
        </div>
      )}

      {status === "success" && (
        <div className="space-y-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Email Successfully Verified!</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Thank you for verifying your email. Your account is now confirmed with full platform access.
            </p>
          </div>
          <Link
            href="/student"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
          >
            Go to Learning Dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertCircle className="h-8 w-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Verification Failed</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {errorMessage}
            </p>
          </div>
          <Link
            href="/auth/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            Proceed to Sign In
          </Link>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 px-4 py-12">
      <Suspense fallback={<div className="text-center text-sm text-slate-500">Loading...</div>}>
        <VerifyEmailContent />
      </Suspense>
    </div>
  );
}
