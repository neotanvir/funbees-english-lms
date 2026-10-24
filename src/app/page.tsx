import Link from "next/link";
import { BookOpen, GraduationCap, ShieldCheck, CheckCircle2, Key, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default async function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-amber-50/50 via-white to-slate-50 py-16 sm:py-20">
          <div className="container mx-auto px-4 text-center sm:px-6">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
              <CheckCircle2 className="h-3.5 w-3.5 text-amber-600" />
              Phase 0: Next.js + TypeScript + Prisma MySQL Foundation
            </div>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              FunBees English Learning Management System
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
              A scalable, multi-instructor LMS platform with server-verified Bangladesh payment processing,
              role-based security, and cPanel Phusion Passenger compatibility.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
              >
                Browse Courses
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Create an Account
              </Link>
            </div>
          </div>
        </section>

        {/* Core Architectural Pillars */}
        <section className="container mx-auto -mt-6 px-4 py-8 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">Student Learning Experience</h3>
              <p className="mt-2 text-sm text-slate-600">
                Enrolled course access, structured modules & lessons, progress tracking, downloadable materials, and timed assessments.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">Multi-Instructor Management</h3>
              <p className="mt-2 text-sm text-slate-600">
                Instructor dashboard, course authoring, module organization, live class schedules, and student Q&A resolution.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">Role-Based Security & Payments</h3>
              <p className="mt-2 text-sm text-slate-600">
                Server-side authorization (RBAC), audit logging, and server-verified Bangladesh payments (bKash / Nagad / SSLCommerz).
              </p>
            </div>
          </div>
        </section>

        {/* Foundation Status Details */}
        <section className="container mx-auto px-4 py-8 sm:px-6">
          <div className="rounded-xl border border-slate-200 bg-slate-900 p-6 text-slate-100 sm:p-8">
            <div className="flex items-center gap-3">
              <Key className="h-5 w-5 text-amber-400" />
              <h2 className="text-lg font-semibold text-white">System Architecture & Deployment Notes</h2>
            </div>
            <div className="mt-4 grid gap-4 text-xs text-slate-300 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg bg-slate-800/80 p-3">
                <p className="font-semibold text-slate-400">Framework</p>
                <p className="mt-1 text-sm font-medium text-white">Next.js App Router</p>
              </div>
              <div className="rounded-lg bg-slate-800/80 p-3">
                <p className="font-semibold text-slate-400">Database & ORM</p>
                <p className="mt-1 text-sm font-medium text-white">MySQL + Prisma ORM</p>
              </div>
              <div className="rounded-lg bg-slate-800/80 p-3">
                <p className="font-semibold text-slate-400">cPanel Strategy</p>
                <p className="mt-1 text-sm font-medium text-white">Passenger server.js Harness</p>
              </div>
              <div className="rounded-lg bg-slate-800/80 p-3">
                <p className="font-semibold text-slate-400">Security Boundary</p>
                <p className="mt-1 text-sm font-medium text-white">Strict RBAC + Isolated DB</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
