import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/server";
import { getQuizForStudent } from "@/lib/quizzes";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import QuizClient from "@/components/quiz-client";

interface QuizPageProps {
  params: Promise<{
    quizId: string;
  }>;
}

export async function generateMetadata({ params }: QuizPageProps) {
  const { quizId } = await params;
  return {
    title: "Lesson Quiz — FunBees English LMS",
    description: "Interactive comprehension quiz for FunBees English course lessons.",
  };
}

export default async function QuizPage({ params }: QuizPageProps) {
  const { quizId } = await params;
  const user = await getCurrentUser();

  const quiz = await getQuizForStudent(quizId, user?.id);
  if (!quiz) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      <Navbar user={user} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-6">
        {!user && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <span>
                <strong>Guest Mode:</strong> You can practice questions freely. Sign in to permanently save your score, track analytics, and earn certificates.
              </span>
            </div>
            <a
              href="/auth/login"
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition"
            >
              Sign In Now &rarr;
            </a>
          </div>
        )}
        <QuizClient quiz={quiz} isAuthenticated={Boolean(user)} />
      </main>

      <Footer />
    </div>
  );
}
