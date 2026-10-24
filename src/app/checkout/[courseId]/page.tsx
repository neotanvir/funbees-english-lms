import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/server";
import { FALLBACK_DEMO_COURSES } from "@/lib/courses";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { initiateCheckoutAction } from "@/app/checkout/actions";
import { ShieldCheck, ArrowLeft } from "lucide-react";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/auth/login?redirect=/checkout/${courseId}`);
  }

  // Find course by ID or fallback
  let course: { id: string; title: string; price: number; category: string } | null = null;

  try {
    const dbCourse = await prisma.course.findUnique({
      where: { id: courseId },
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
    // fallback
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
      <Navbar />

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
          <p className="mt-1 text-xs text-slate-600">
            Enrolling as: <strong className="text-slate-900">{user.name} ({user.email})</strong>
          </p>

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

            {/* Payment Method Selector Form */}
            <div className="mt-8">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Select Payment Method
              </h3>

              <div className="mt-3 space-y-3">
                {/* bKash */}
                <form action={initiateCheckoutAction}>
                  <input type="hidden" name="courseId" value={course.id} />
                  <input type="hidden" name="provider" value="BKASH" />
                  <button
                    type="submit"
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-amber-500 hover:bg-amber-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-100 font-bold text-pink-700 text-xs">
                        bKash
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-bold text-slate-900">bKash Online Payment</p>
                        <p className="text-[11px] text-slate-500">Instant verification via bKash Checkout API</p>
                      </div>
                    </div>
                    <span className="rounded bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                      Pay ৳{course.price}
                    </span>
                  </button>
                </form>

                {/* Nagad */}
                <form action={initiateCheckoutAction}>
                  <input type="hidden" name="courseId" value={course.id} />
                  <input type="hidden" name="provider" value="NAGAD" />
                  <button
                    type="submit"
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-amber-500 hover:bg-amber-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 font-bold text-orange-700 text-xs">
                        Nagad
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-bold text-slate-900">Nagad Direct Gateway</p>
                        <p className="text-[11px] text-slate-500">Fast checkout via Bangladesh Post Office MFS</p>
                      </div>
                    </div>
                    <span className="rounded bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                      Pay ৳{course.price}
                    </span>
                  </button>
                </form>

                {/* SSLCommerz */}
                <form action={initiateCheckoutAction}>
                  <input type="hidden" name="courseId" value={course.id} />
                  <input type="hidden" name="provider" value="SSLCOMMERZ" />
                  <button
                    type="submit"
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-amber-500 hover:bg-amber-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 font-bold text-blue-700 text-xs">
                        Cards
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-bold text-slate-900">SSLCommerz (Visa / Mastercard / Net Banking)</p>
                        <p className="text-[11px] text-slate-500">Local Debit/Credit cards and internet banking</p>
                      </div>
                    </div>
                    <span className="rounded bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                      Pay ৳{course.price}
                    </span>
                  </button>
                </form>
              </div>
            </div>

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
