"use client";

import { useActionState } from "react";
import Link from "next/link";
import { forgotPasswordAction } from "@/app/auth/actions";
import { Mail, AlertCircle, CheckCircle2, ArrowLeft } from "lucide-react";

export default function ForgotPasswordPage() {
  const [state, formAction, isPending] = useActionState(forgotPasswordAction, null);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-slate-500 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Sign In
          </Link>
          <div className="mx-auto mt-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 font-bold text-white shadow-sm">
            FB
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Forgot your password?
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your email and we will send you instructions to reset your password.
          </p>
        </div>

        {state?.error && (
          <div
            id="forgot-error"
            role="alert"
            aria-live="polite"
            className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{state.error}</span>
          </div>
        )}

        {state?.success ? (
          <div className="space-y-4">
            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <div>
                <p className="font-semibold text-emerald-900">Check your inbox</p>
                <p className="mt-1 leading-relaxed">
                  If an account exists with that email address, you will receive password reset instructions shortly.
                </p>
              </div>
            </div>
            <div className="pt-2 text-center">
              <Link
                href="/auth/login"
                className="rounded text-xs font-semibold text-amber-600 hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                Return to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form action={formAction} className="mt-6 space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                name="email"
                required
                aria-required="true"
                aria-invalid={state?.error ? "true" : undefined}
                aria-describedby={state?.error ? "forgot-error" : undefined}
                autoComplete="email"
                placeholder="learner@funbeesenglish.com"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              {isPending ? "Sending instructions..." : "Send Reset Instructions"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
