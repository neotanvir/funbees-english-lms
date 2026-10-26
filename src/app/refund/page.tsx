import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export const metadata = {
  title: "Refund & Cancellation Policy — FunBees English LMS",
  description: "Guidelines and criteria for course enrollment cancellation and refund requests on FunBees English LMS.",
};

export default function RefundPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="container mx-auto flex-1 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Refund & Cancellation Policy
          </h1>
          <p className="mt-2 text-xs text-slate-500">Effective Date: October 2026</p>

          <div className="mt-6 space-y-6 text-xs leading-relaxed text-slate-600">
            <section>
              <h2 className="text-sm font-bold text-slate-800">1. Eligibility for Refund</h2>
              <p className="mt-1">
                We believe in the quality of FunBees English courses. Students who have consumed less than 20% of recorded course lessons and submit a request within 3 days of purchase are eligible for a refund review.
              </p>
            </section>

            <section>
              <h2 className="text-sm font-bold text-slate-800">2. MFS & Gateway Processing</h2>
              <p className="mt-1">
                Approved refunds are processed back to the original funding source (bKash, Nagad, Rocket, or Bank Card via SSLCommerz). Processing times typically range between 5 to 10 business days depending on payment provider clearance.
              </p>
            </section>

            <section>
              <h2 className="text-sm font-bold text-slate-800">3. Non-refundable Items</h2>
              <p className="mt-1">
                Courses where a completion certificate has already been issued or where more than 20% of content has been accessed are not eligible for a refund.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
