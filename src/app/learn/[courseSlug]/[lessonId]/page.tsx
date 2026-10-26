import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/server";
import { getLessonData } from "@/lib/learning";
import { getLessonDiscussions } from "@/lib/discussions";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import LearningPlayerClient from "@/components/learning-player-client";

interface LearnPageProps {
  params: Promise<{
    courseSlug: string;
    lessonId: string;
  }>;
}

export async function generateMetadata({ params }: LearnPageProps) {
  const { courseSlug } = await params;
  return {
    title: `Lesson Room — FunBees English LMS`,
    description: "Interactive video lesson, notes, and discussions on FunBees English LMS.",
  };
}

export default async function LearnLessonPage({ params }: LearnPageProps) {
  const { courseSlug, lessonId } = await params;
  const user = await getCurrentUser();

  const data = await getLessonData(courseSlug, lessonId, user);
  if (!data) {
    notFound();
  }

  // If user does not have access, render the secure enrollment wall
  if (!data.hasAccess) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
        <Navbar user={user} />

        <main className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center shadow-lg shadow-amber-500/5">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>

          <div className="space-y-2">
            <span className="text-xs uppercase tracking-wider font-bold text-amber-400">
              Premium Lesson &bull; Enrollment Required
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              Unlock Complete Access to &ldquo;{data.lesson.title}&rdquo;
            </h1>
            <p className="text-slate-400 text-sm max-w-lg mx-auto">
              This interactive video lesson, downloadable speaking drills, and graded assessments are part of the full curriculum for{" "}
              <strong className="text-slate-200">{data.course.title}</strong>.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 max-w-md mx-auto text-left text-sm">
            <h4 className="font-semibold text-slate-200">What is included with enrollment:</h4>
            <ul className="space-y-2 text-slate-400 text-xs">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Lifetime access to all modules, HD drills &amp; exercises
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Interactive live speaking sessions with Cambridge certified instructors
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Downloadable audio drills, PDF templates, and official certification
              </li>
            </ul>

            <div className="pt-2">
              <Link
                href={`/checkout/${data.course.id}`}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-xl shadow-amber-500/20 transition"
              >
                <span>Enroll in Course via bKash / Nagad</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </Link>
            </div>
          </div>

          <div>
            <Link
              href={`/courses/${data.course.slug}`}
              className="text-xs text-slate-400 hover:text-slate-200 underline"
            >
              &larr; View Course Syllabus &amp; Overview
            </Link>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  const discussions = await getLessonDiscussions(data.lesson.id);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
        {/* Header Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Link href="/courses" className="hover:text-amber-400 transition">
                Courses
              </Link>
              <span>/</span>
              <Link href={`/courses/${data.course.slug}`} className="hover:text-amber-400 transition truncate max-w-xs">
                {data.course.title}
              </Link>
              <span>/</span>
              <span className="text-slate-300 font-medium">Lesson</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              {data.lesson.title}
            </h1>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Access Status:</span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-semibold uppercase tracking-wider text-[10px]">
              {data.accessReason === "FREE_PREVIEW" ? "Free Preview" : "Full Access Granted"}
            </span>
          </div>
        </div>

        {/* Learning Player Client */}
        <LearningPlayerClient data={data} initialDiscussions={discussions} />
      </main>

      <Footer />
    </div>
  );
}
