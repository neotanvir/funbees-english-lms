import { notFound } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { getCourseBySlug } from "@/lib/courses";
import { getCurrentUser } from "@/lib/auth/server";
import {
  BookOpen,
  Clock,
  User,
  ShieldCheck,
  CheckCircle,
  PlayCircle,
  Lock,
  ArrowRight,
} from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) return { title: "Course Not Found — FunBees English" };
  return {
    title: `${course.title} — FunBees English LMS`,
    description: course.subtitle || course.description?.slice(0, 160),
  };
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  const user = await getCurrentUser();

  if (!course) {
    notFound();
  }

  const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Header Hero */}
        <section className="bg-slate-900 py-12 text-white sm:py-16">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-3 lg:items-center">
              <div className="lg:col-span-2">
                <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-400 border border-amber-500/30">
                  {course.category}
                </span>
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {course.title}
                </h1>
                <p className="mt-3 text-sm text-slate-300 sm:text-base">
                  {course.subtitle}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-amber-400" />
                    <span>Instructor: <strong className="text-white">{course.instructor.name}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-emerald-400" />
                    <span>{course.modules.length} Modules ({totalLessons} Lessons)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-blue-400" />
                    <span>Bangladesh bKash/Nagad/Cards Verified</span>
                  </div>
                </div>
              </div>

              {/* Enrollment Sticky Card */}
              <div className="rounded-2xl border border-slate-700 bg-slate-800/90 p-6 shadow-xl backdrop-blur-sm lg:col-span-1">
                <div className="text-center">
                  <span className="text-xs uppercase font-semibold text-slate-400">Course Fee</span>
                  <p className="mt-1 text-3xl font-extrabold text-white">
                    ৳{Number(course.price).toLocaleString("en-BD")} <span className="text-sm font-normal text-slate-400">BDT</span>
                  </p>
                </div>

                <div className="mt-6 space-y-3">
                  <Link
                    href={`/checkout/${course.id}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-amber-600"
                  >
                    Enroll Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <p className="text-center text-[11px] text-slate-400">
                    Instant access via secure online payment & manual confirmation
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-700 pt-4 text-xs text-slate-300 space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-3.5 w-3.5 text-amber-400" />
                    <span>Full lifetime access to recorded lessons</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-3.5 w-3.5 text-amber-400" />
                    <span>Weekly interactive live classes via protected link</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-3.5 w-3.5 text-amber-400" />
                    <span>Quizzes, practice PDFs, and certificate</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Course Curriculum & Instructor Sections */}
        <section className="container mx-auto px-4 py-12 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-8">
              {/* About Course */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <h3 className="text-lg font-bold text-slate-900">Course Overview</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {course.description}
                </p>
              </div>

              {/* Curriculum Breakdown */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">Curriculum Structure</h3>
                  <span className="text-xs text-slate-500">
                    {course.modules.length} Modules &bull; {totalLessons} Lessons
                  </span>
                </div>

                <div className="mt-6 space-y-4">
                  {course.modules.map((module, mIdx) => (
                    <div
                      key={module.id}
                      className="overflow-hidden rounded-xl border border-slate-200"
                    >
                      <div className="bg-slate-50 px-4 py-3 font-semibold text-slate-800 text-sm">
                        {module.title}
                      </div>

                      <div className="divide-y divide-slate-100 bg-white">
                        {module.lessons.map((lesson) => (
                          <Link
                            key={lesson.id}
                            href={`/learn/${course.slug}/${lesson.id}`}
                            className="flex items-center justify-between px-4 py-3 text-xs transition hover:bg-slate-50"
                          >
                            <div className="flex items-center gap-2.5 text-slate-700">
                              {lesson.isFree ? (
                                <PlayCircle className="h-4 w-4 text-emerald-600" />
                              ) : (
                                <Lock className="h-4 w-4 text-slate-400" />
                              )}
                              <span className="font-medium hover:text-amber-600">{lesson.title}</span>
                            </div>

                            <div className="flex items-center gap-3">
                              {lesson.isFree && (
                                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                  Free Preview
                                </span>
                              )}
                              <span className="text-slate-400">
                                {Math.floor(lesson.durationSec / 60)} min
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Instructor Bio */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <h3 className="text-lg font-bold text-slate-900">Your Instructor</h3>
                <div className="mt-4 flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-800 text-base">
                    {course.instructor.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900">
                      {course.instructor.name}
                    </h4>
                    <p className="text-xs text-amber-700 font-medium">
                      {course.instructor.profile?.headline || "Senior English Instructor"}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {course.instructor.profile?.bio ||
                        "Certified English language educator committed to empowering learners with practical, real-world fluency."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Details */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h4 className="font-bold text-slate-900 text-sm">Course Details</h4>
                <div className="mt-4 space-y-3 text-xs text-slate-600">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-slate-400">Target Level</span>
                    <span className="font-semibold text-slate-800">{course.level}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-slate-400">Language</span>
                    <span className="font-semibold text-slate-800">English + Bengali Explanations</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-slate-400">Live Support</span>
                    <span className="font-semibold text-slate-800">Weekly Instructor Q&A</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Certificate</span>
                    <span className="font-semibold text-slate-800">Yes, upon completion</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
