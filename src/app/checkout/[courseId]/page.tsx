import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/server";
import { FALLBACK_DEMO_COURSES } from "@/lib/courses";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import { initiateCheckoutAction } from "@/app/checkout/actions";
import { ShieldCheck, ArrowLeft, CheckCircle, Lock, User as UserIcon, Mail } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  return {
    title: "Secure Course Checkout — FunBees English LMS",
    description: "Complete your course enrollment with bKash, Nagad, or credit card.",
  };
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const user = await getCurrentUser();

  // Find course by ID or slug in DB, fallback to demo courses
  let course: { id: string; title: string; price: number; category: string } | null = null;

  try {
    const dbCourse = await prisma.course.findFirst({
      where: {
        OR: [{ id: courseId }, { slug: courseId }],
      },
      select: { id: true, title: true, price: true, category: true },
    });
    if (dbCourse) {
      course = {
        id: dbCourse.id,
        title: dbCourse.title,
        price: Number(dbCourse.price),
        category: dbCourse.category,
      };
    }
  } catch {
    // offline fallback
  }

  if (!course) {
    const fallback = FALLBACK_DEMO_COURSES.find(
      (c) => c.id === courseId || c.slug === courseId
    );
    if (fallback) {
      course = {
        id: fallback.id,
        title: fallback.title,
        price: fallback.price,
        category: fallback.category,
      };
    }
  }

  if (!course) {
    redirect("/courses");
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar user={user} />

      <main className="container mx-auto flex-1 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Courses
          </Link>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Confirm Enrollment & Payment
          </h1>

          {/* User Status Badge */}
          <div className="mt-3">
            {user ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                <CheckCircle className="h-4 w-4 text-emerald-600" />
                Enrolled as: <strong className="text-emerald-950">{user.name} ({user.email})</strong>
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                New to FunBees? Enter your details below to create your learner account automatically upon checkout.
              </p>
            )}
          </div>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Order Summary
            </h2>

            <div className="mt-4 flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="font-bold text-slate-900">{course.title}</h3>
                <span className="text-xs text-amber-700 font-medium">{course.category}</span>
              </div>
              <p className="text-lg font-extrabold text-slate-900">
                ৳{course.price.toLocaleString("en-BD")}
              </p>
            </div>

            <div className="mt-4 flex justify-between text-xs text-slate-500">
              <span>Platform Processing Fee</span>
              <span className="font-semibold text-emerald-600">৳0.00 (Free)</span>
            </div>

            <div className="mt-4 flex justify-between border-t pt-4 text-base font-bold text-slate-900">
              <span>Total Payable</span>
              <span>৳{course.price.toLocaleString("en-BD")} BDT</span>
            </div>

            {/* Unified Form for Account Details & Payment Selection */}
            <form action={initiateCheckoutAction} className="mt-8 space-y-6">
              <input type="hidden" name="courseId" value={course.id} />

              {/* Unauthenticated Student Account Creation Fields */}
              {!user && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <UserIcon className="h-4 w-4 text-amber-600" />
                      Student Account Details
                    </h3>
                    <Link
                      href={`/auth/login?redirect=/checkout/${courseId}`}
                      className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                    >
                      Already have an account? Sign in &rarr;
                    </Link>
                  </div>
                  <p className="text-xs text-slate-600">
                    Your login credentials will be created immediately so you can track progress, attend live classes, and earn certificates.
                  </p>

                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                      <div className="relative mt-1">
                        <input
                          type="text"
                          name="name"
                          required
                          placeholder="e.g. Tanvir Ahmad"
                          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Email Address</label>
                      <div className="relative mt-1">
                        <input
                          type="email"
                          name="email"
                          required
                          autoComplete="email"
                          placeholder="learner@example.com"
                          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Create Password</label>
                      <div className="relative mt-1">
                        <input
                          type="password"
                          name="password"
                          required
                          minLength={8}
                          placeholder="Minimum 8 characters"
                          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Payment Method Selector */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Select Payment Method to Complete Enrollment
                </h3>

                <div className="mt-3 space-y-3">
                  {/* bKash */}
                  <button
                    type="submit"
                    name="provider"
                    value="BKASH"
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-pink-500 hover:bg-pink-50/30 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-100 font-bold text-pink-700 text-xs">
                        bKash
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">bKash Online Payment</p>
                        <p className="text-[11px] text-slate-500">Instant verification via bKash Checkout Gateway</p>
                      </div>
                    </div>
                    <span className="rounded bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                      Pay ৳{course.price}
                    </span>
                  </button>

                  {/* Nagad */}
                  <button
                    type="submit"
                    name="provider"
                    value="NAGAD"
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-orange-500 hover:bg-orange-50/30 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 font-bold text-orange-700 text-xs">
                        Nagad
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Nagad Direct Gateway</p>
                        <p className="text-[11px] text-slate-500">Fast checkout via Bangladesh Post Office MFS</p>
                      </div>
                    </div>
                    <span className="rounded bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                      Pay ৳{course.price}
                    </span>
                  </button>

                  {/* SSLCommerz */}
                  <button
                    type="submit"
                    name="provider"
                    value="SSLCOMMERZ"
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-blue-500 hover:bg-blue-50/30 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 font-bold text-blue-700 text-xs">
                        Cards
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">SSLCommerz (Visa / Mastercard / Net Banking)</p>
                        <p className="text-[11px] text-slate-500">Local Debit/Credit cards and internet banking</p>
                      </div>
                    </div>
                    <span className="rounded bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                      Pay ৳{course.price}
                    </span>
                  </button>
                </div>
              </div>
            </form>

            <div className="mt-8 flex items-center justify-center gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Payments are server-side verified before course access is unlocked.</span>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
