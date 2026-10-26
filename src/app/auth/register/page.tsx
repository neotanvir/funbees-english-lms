"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { registerAction } from "@/app/auth/actions";
import { UserPlus, AlertCircle, ArrowLeft } from "lucide-react";

function RegisterForm() {
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect") || "";
  const [state, formAction, isPending] = useActionState(registerAction, null);

  return (
    <div className="w-full max-w-md space-y-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-slate-500 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Home
        </Link>
        <div className="mx-auto mt-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 font-bold text-white shadow-sm">
          FB
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Create an Account
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Join FunBees English to learn or instruct
        </p>
      </div>

      {state?.error && (
        <div
          id="register-error"
          role="alert"
          aria-live="polite"
          className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      <form action={formAction} className="mt-6 space-y-4">
        {redirectParam && <input type="hidden" name="redirect" value={redirectParam} />}

        <div>
          <label htmlFor="register-name" className="block text-xs font-semibold text-slate-700">
            Full Name
          </label>
          <input
            id="register-name"
            type="text"
            name="name"
            required
            aria-required="true"
            aria-invalid={state?.error ? "true" : undefined}
            aria-describedby={state?.error ? "register-error" : undefined}
            placeholder="e.g. Tanvir Ahmad"
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          />
        </div>

        <div>
          <label htmlFor="register-email" className="block text-xs font-semibold text-slate-700">
            Email Address
          </label>
          <input
            id="register-email"
            type="email"
            name="email"
            required
            aria-required="true"
            aria-invalid={state?.error ? "true" : undefined}
            aria-describedby={state?.error ? "register-error" : undefined}
            autoComplete="email"
            placeholder="name@example.com"
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          />
        </div>

        <div>
          <label htmlFor="register-password" className="block text-xs font-semibold text-slate-700">
            Password
          </label>
          <input
            id="register-password"
            type="password"
            name="password"
            required
            aria-required="true"
            minLength={8}
            aria-invalid={state?.error ? "true" : undefined}
            aria-describedby={state?.error ? "register-error" : undefined}
            placeholder="Minimum 8 characters"
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          />
        </div>

        <fieldset className="space-y-1">
          <legend className="block text-xs font-semibold text-slate-700">I am joining as</legend>
          <div className="mt-1 grid grid-cols-2 gap-3">
            <label className="flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 p-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50 has-[:checked]:text-amber-900 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-amber-500">
              <input
                type="radio"
                name="role"
                value="STUDENT"
                defaultChecked
                className="sr-only"
              />
              Student / Learner
            </label>
            <label className="flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 p-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50 has-[:checked]:text-amber-900 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-amber-500">
              <input
                type="radio"
                name="role"
                value="INSTRUCTOR"
                className="sr-only"
              />
              Instructor / Teacher
            </label>
          </div>
        </fieldset>

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          {isPending ? "Creating account..." : "Sign Up"}
        </button>
      </form>

      <div className="text-center text-xs text-slate-600">
        Already have an account?{" "}
        <Link
          href={`/auth/login${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ""}`}
          className="rounded font-semibold text-amber-600 hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading registration...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
