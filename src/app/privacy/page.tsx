import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export const metadata = {
  title: "Privacy Policy — FunBees English LMS",
  description: "Learn how FunBees English collects, uses, and safeguards learner personal information.",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="container mx-auto flex-1 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Privacy Policy</h1>
          <p className="mt-2 text-xs text-slate-500">Effective Date: October 2026</p>

          <div className="mt-6 space-y-6 text-xs leading-relaxed text-slate-600">
            <section>
              <h2 className="text-sm font-bold text-slate-800">1. Information We Collect</h2>
              <p className="mt-1">
                We collect personal information necessary to deliver educational services, including your name, email address, password hash, enrollment records, and learning progress. We never store raw credit card numbers or Mobile Financial Services (MFS) PINs.
              </p>
            </section>

            <section>
              <h2 className="text-sm font-bold text-slate-800">2. How We Use Your Data</h2>
              <p className="mt-1">
                Your data is used to grant course access, record quiz scores, send class schedule announcements, process payment verification callbacks, and ensure platform security through audit logs.
              </p>
            </section>

            <section>
              <h2 className="text-sm font-bold text-slate-800">3. Data Security & Cookies</h2>
              <p className="mt-1">
                We use cryptographically signed, HttpOnly session cookies to keep your account safe. We do not sell your personal data to third parties.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
