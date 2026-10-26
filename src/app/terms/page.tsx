import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export const metadata = {
  title: "Terms of Service — FunBees English LMS",
  description: "Terms and conditions governing the use of the FunBees English LMS platform and services.",
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="container mx-auto flex-1 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Terms of Service</h1>
          <p className="mt-2 text-xs text-slate-500">Effective Date: October 2026</p>

          <div className="mt-6 space-y-6 text-xs leading-relaxed text-slate-600">
            <section>
              <h2 className="text-sm font-bold text-slate-800">1. Acceptance of Terms</h2>
              <p className="mt-1">
                By registering for an account or enrolling in a course on FunBees English, you agree to comply with these terms, community guidelines, and academic integrity policies.
              </p>
            </section>

            <section>
              <h2 className="text-sm font-bold text-slate-800">2. Course Access & Intellectual Property</h2>
              <p className="mt-1">
                Course videos, lesson notes, and practice materials are licensed exclusively for your individual learning. Screen-recording, redistribution, or sharing account credentials is strictly prohibited and subject to account revocation.
              </p>
            </section>

            <section>
              <h2 className="text-sm font-bold text-slate-800">3. Instructor Conduct</h2>
              <p className="mt-1">
                Instructors are responsible for authoring authentic, accurate instructional content and honoring scheduled live interactive sessions.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
