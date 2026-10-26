import Link from "next/link";
import { Role } from "@prisma/client";
import { requireUser } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import { DashboardHeader } from "@/components/dashboard-header";
import { AnnouncementForm } from "@/components/announcement-form";
import {
  getInstructorRevenue,
  getInstructorLiveClassesCount,
  getInstructorPendingQuestionsCount,
  getInstructorPendingQuestions,
} from "@/lib/instructor";
import {
  PlusCircle,
  BookOpen,
  Users,
  Video,
  DollarSign,
  MessageSquare,
  AlertTriangle,
  Calendar,
  ArrowRight,
  ExternalLink,
} from "lucide-react";

export const metadata = {
  title: "Instructor Dashboard — FunBees English LMS",
  description: "Manage your authored courses, curriculum modules, scheduled live classes, and student Q&A discussions.",
};

export default async function InstructorDashboardPage() {
  const user = await requireUser([Role.INSTRUCTOR, Role.ADMIN]);

  let authoredCourses: Array<{
    id: string;
    title: string;
    slug: string;
    isPublished: boolean;
    status: string;
    price: unknown;
    category: string;
    moderationFeedback: string | null;
    _count?: { enrollments: number; modules: number };
  }> = [];

  let totalRevenue = 0;
  let liveClassesCount = 0;
  let pendingQuestionsCount = 0;
  let pendingQuestions: Awaited<ReturnType<typeof getInstructorPendingQuestions>> = [];
  let upcomingLiveClasses: Array<{
    id: string;
    title: string;
    startTime: Date;
    endTime: Date;
    meetingProvider: string;
    meetingUrl: string;
    status: string;
    course: { title: string };
  }> = [];

  try {
    const [courses, rev, lcCount, qCount, pQuestions, classes] = await Promise.all([
      prisma.course.findMany({
        where: { instructorId: user.id },
        include: {
          _count: {
            select: { enrollments: true, modules: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      getInstructorRevenue(user.id),
      getInstructorLiveClassesCount(user.id),
      getInstructorPendingQuestionsCount(user.id),
      getInstructorPendingQuestions(user.id, 5),
      prisma.liveClass.findMany({
        where: { instructorId: user.id },
        include: { course: { select: { title: true } } },
        orderBy: { startTime: "asc" },
        take: 4,
      }),
    ]);

    authoredCourses = courses.map((c) => ({
      ...c,
      status: c.status as string,
    }));
    totalRevenue = rev;
    liveClassesCount = lcCount;
    pendingQuestionsCount = qCount;
    pendingQuestions = pQuestions;
    upcomingLiveClasses = classes;
  } catch (err: unknown) {
    console.error("Failed to load instructor dashboard data:", err);
    authoredCourses = [];
  }

  const totalEnrollments = authoredCourses.reduce(
    (acc, c) => acc + (c._count?.enrollments || 0),
    0
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardHeader title="Instructor Studio" user={user} roleBadge="Instructor" />

      <main className="container mx-auto px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Instructor Dashboard
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Manage your English curricula, track active students, answer questions, and schedule live interactive sessions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/instructor/live-classes"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <Video className="h-4 w-4 text-amber-600" />
              Live Class Studio
            </Link>
            <Link
              href="/instructor/courses/new"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-600"
            >
              <PlusCircle className="h-4 w-4" />
              Create New Course
            </Link>
          </div>
        </div>

        {/* Stats Row */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <BookOpen className="h-4 w-4 text-amber-500" />
              Authored Courses
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{authoredCourses.length}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Users className="h-4 w-4 text-emerald-500" />
              Total Students
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalEnrollments}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <DollarSign className="h-4 w-4 text-amber-600" />
              Your Revenue
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">৳{totalRevenue.toLocaleString("en-BD")}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Video className="h-4 w-4 text-blue-500" />
              Live Classes
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{liveClassesCount}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <MessageSquare className="h-4 w-4 text-purple-500" />
              Pending Q&A
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{pendingQuestionsCount}</p>
          </div>
        </div>

        {/* Pending Q&A Section */}
        {pendingQuestions.length > 0 && (
          <section className="mt-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-purple-600" />
                Unanswered Student Questions ({pendingQuestionsCount})
              </h3>
            </div>

            <div className="mt-4 divide-y rounded-xl border border-slate-200 bg-white shadow-sm">
              {pendingQuestions.map((q) => (
                <div key={q.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 gap-3">
                  <div className="space-y-1">
                    <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                      {q.courseTitle}
                    </span>
                    <h4 className="text-sm font-semibold text-slate-900">{q.title}</h4>
                    <p className="text-xs text-slate-500 line-clamp-1">{q.body}</p>
                    <p className="text-[11px] text-slate-400">
                      Asked by <strong className="text-slate-600">{q.studentName}</strong> &bull;{" "}
                      {new Date(q.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>

                  <Link
                    href={q.lessonId ? `/learn/${q.courseSlug}/${q.lessonId}` : `/courses/${q.courseSlug}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-purple-50 px-3.5 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 transition"
                  >
                    Reply to Student
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Upcoming Live Classes Teaching Section */}
        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              Upcoming Teaching Sessions ({upcomingLiveClasses.length})
            </h3>
            <Link
              href="/instructor/live-classes"
              className="text-xs font-semibold text-amber-600 hover:text-amber-700"
            >
              Schedule New Class &rarr;
            </Link>
          </div>

          {upcomingLiveClasses.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
              <Video className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-xs text-slate-600">No live sessions scheduled yet.</p>
              <Link
                href="/instructor/live-classes"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700"
              >
                Schedule your next live speaking workshop &rarr;
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {upcomingLiveClasses.map((cls) => (
                <div key={cls.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between">
                  <div>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                      {cls.meetingProvider}
                    </span>
                    <h4 className="mt-2 text-sm font-semibold text-slate-900 line-clamp-1">{cls.title}</h4>
                    <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">{cls.course.title}</p>
                    <div className="mt-2 text-xs text-slate-600 space-y-0.5">
                      <p>🗓 {new Date(cls.startTime).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</p>
                      <p>⏰ {new Date(cls.startTime).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
                    </div>
                  </div>

                  <a
                    href={cls.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition"
                  >
                    Start Session
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Course Announcement Broadcaster */}
        <section className="mt-8">
          <AnnouncementForm
            courses={authoredCourses.map((c) => ({ id: c.id, title: c.title }))}
          />
        </section>

        {/* Authored Courses List with Moderation Feedback */}
        <section className="mt-8">
          <h3 className="text-lg font-bold text-slate-900">Your Courses</h3>

          {authoredCourses.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
              <h4 className="mt-3 text-sm font-semibold text-slate-800">
                You have not created any courses yet
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                Start crafting your spoken English or IELTS course curriculum today.
              </p>
              <Link
                href="/instructor/courses/new"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-600"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Create Course
              </Link>
            </div>
          ) : (
            <div className="mt-4 divide-y rounded-xl border border-slate-200 bg-white shadow-sm">
              {authoredCourses.map((c) => (
                <div key={c.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-slate-900">{c.title}</h4>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            c.status === "PUBLISHED"
                              ? "bg-emerald-100 text-emerald-800"
                              : c.status === "REJECTED"
                              ? "bg-rose-100 text-rose-800"
                              : c.status === "PENDING_REVIEW"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Category: {c.category} &bull; {c._count?.modules || 0} Modules &bull;{" "}
                        {c._count?.enrollments || 0} Students
                      </p>
                    </div>

                    <Link
                      href={`/instructor/courses/${c.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700"
                    >
                      Edit Curriculum
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>

                  {/* Prominent Moderation Feedback Box for REJECTED courses */}
                  {c.status === "REJECTED" && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                        <div>
                          <strong className="font-semibold text-rose-900">Moderation Feedback from Admin:</strong>
                          <p className="mt-0.5 text-rose-800">
                            {c.moderationFeedback || "Course content requires curriculum adjustments before publishing."}
                          </p>
                          <p className="mt-1.5 text-[11px] text-rose-600">
                            Please update the lessons and resubmit for administrative review.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
