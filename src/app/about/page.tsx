import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CheckCircle2, Award, Users, BookOpen } from "lucide-react";

export const metadata = {
  title: "About Us — FunBees English LMS",
  description: "Empowering learners in Bangladesh with spoken fluency and international certification excellence.",
};

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        <section className="border-b bg-white py-16 text-center">
          <div className="container mx-auto px-4 sm:px-6">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              Our Vision & Pedagogy
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Making English Fluency Accessible & Practical
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600">
              FunBees English was founded to bridge the gap between traditional grammar-heavy classroom learning and spontaneous, real-world conversational English for students and working professionals in Bangladesh.
            </p>
          </div>
        </section>

        <section className="container mx-auto px-4 py-12 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">Multi-Instructor Excellence</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Learn from Cambridge-certified educators, experienced corporate trainers, and high-scoring IELTS mentors dedicated to your personal growth.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">Action-Oriented Curricula</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Each module includes high-definition bite-sized lessons, practical sentence blueprints, downloadable study cheat sheets, and timed assessments.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <Award className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">Verified Achievement</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Earn an authenticated digital certificate upon course completion with verified quiz assessments and curriculum checkpoints.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
