"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loginAction } from "@/app/auth/actions";
import { LogIn, AlertCircle, ArrowLeft } from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect") || "";
  const [state, formAction, isPending] = useActionState(loginAction, null);

  return (
    <div className="w-full max-w-md space-y-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
        <div className="mx-auto mt-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 font-bold text-white shadow-sm">
          FB
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Sign in to FunBees English
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Access your courses, live classes, and learning dashboard
        </p>
      </div>

      {state?.error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{state.error}</span>
        </div>
      )}

      <form action={formAction} className="mt-6 space-y-4">
        {redirectParam && <input type="hidden" name="redirect" value={redirectParam} />}

        <div>
          <label className="block text-xs font-semibold text-slate-700">Email Address</label>
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="learner@funbeesenglish.com"
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-slate-700">Password</label>
            <Link href="/auth/forgot-password" className="text-xs font-medium text-amber-600 hover:text-amber-700">
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-50"
        >
          <LogIn className="h-4 w-4" />
          {isPending ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <div className="text-center text-xs text-slate-600">
        Don&apos;t have an account?{" "}
        <Link
          href={`/auth/register${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ""}`}
          className="font-semibold text-amber-600 hover:text-amber-700"
        >
          Create an account
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading sign in...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
