"use client";

import React, { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global catastrophic error boundary caught:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-slate-50 font-sans p-4 text-slate-800">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-md">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 font-bold text-white text-xl shadow-sm">
            FB
          </div>

          <h1 className="mt-5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            System Error
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            A critical system error occurred. We apologize for the inconvenience.
          </p>

          {error.digest && (
            <p className="mt-3 text-[11px] font-mono text-slate-400">
              Reference: {error.digest}
            </p>
          )}

          <div className="mt-6">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-amber-500 px-6 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-600 transition"
            >
              Reload Application
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
