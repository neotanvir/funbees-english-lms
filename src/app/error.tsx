"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorBoundary({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log the error securely on the client console / logging service
    console.error("Application root error boundary caught error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b bg-white">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 font-bold text-white shadow-sm">
              FB
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                FunBees English
              </span>
              <span className="block text-[10px] font-medium text-amber-700">
                LMS Platform
              </span>
            </div>
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-amber-600 transition"
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 shadow-xs">
            <AlertTriangle className="h-7 w-7" />
          </div>

          <h1 className="mt-5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Something went wrong
          </h1>

          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            An unexpected error occurred while loading this page. Our technical team has been notified.
          </p>

          {error.digest && (
            <p className="mt-3 text-[11px] font-mono text-slate-400">
              Error Reference: {error.digest}
            </p>
          )}

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-600 transition focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>

            <Link
              href="/"
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <Home className="h-4 w-4 text-slate-500" />
              Return Home
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t bg-white py-6">
        <div className="container mx-auto px-4 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} FunBees English LMS. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
