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
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
        <div className="mx-auto mt-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 font-bold text-white shadow-sm">
          FB
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Create an Account
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Join FunBees English to learn or instruct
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
          <label className="block text-xs font-semibold text-slate-700">Full Name</label>
          <input
            type="text"
            name="name"
            required
            placeholder="e.g. Tanvir Ahmad"
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Email Address</label>
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="name@example.com"
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Password</label>
          <input
            type="password"
            name="password"
            required
            minLength={8}
            placeholder="Minimum 8 characters"
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">I am joining as</label>
          <div className="mt-1 grid grid-cols-2 gap-3">
            <label className="flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 p-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50 has-[:checked]:text-amber-900">
              <input
                type="radio"
                name="role"
                value="STUDENT"
                defaultChecked
                className="sr-only"
              />
              Student / Learner
            </label>
            <label className="flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 p-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50 has-[:checked]:text-amber-900">
              <input
                type="radio"
                name="role"
                value="INSTRUCTOR"
                className="sr-only"
              />
              Instructor / Teacher
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-50"
        >
          <UserPlus className="h-4 w-4" />
          {isPending ? "Creating account..." : "Sign Up"}
        </button>
      </form>

      <div className="text-center text-xs text-slate-600">
        Already have an account?{" "}
        <Link
          href={`/auth/login${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ""}`}
          className="font-semibold text-amber-600 hover:text-amber-700"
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
      <Suspense fallback={<div className="text-sm text-slate-500">Loading sign up...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
