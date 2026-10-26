import Link from "next/link";
import { Role } from "@prisma/client";
import { requireUser } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import { getLiveClassesForUser } from "@/lib/live-classes";
import { getAnnouncementsForStudent } from "@/lib/announcements";
import { DashboardHeader } from "@/components/dashboard-header";
import {
  BookOpen,
  Video,
  Award,
  Clock,
  ArrowRight,
  CheckCircle,
  ExternalLink,
  Calendar,
  Megaphone,
} from "lucide-react";

interface ParsedCertificate {
  id: string;
  courseTitle: string;
  issuedAt: string;
}

export const metadata = {
  title: "Student Dashboard — FunBees English LMS",
  description: "Track your enrolled courses, lesson completion, live class schedule, and earned certificates.",
};

export default async function StudentDashboardPage() {
  const user = await requireUser([Role.STUDENT, Role.ADMIN]);

  // Fetch student stats, enrollments, certificates, and live classes
  let activeEnrollmentCount = 0;
  let completedLessonsCount = 0;
  let quizzesPassedCount = 0;
  let certificates: ParsedCertificate[] = [];
  let courseCards: Array<{
    id: string;
    courseId: string;
    title: string;
    slug: string;
    category: string;
    totalLessons: number;
    completedLessons: number;
    completionPercentage: number;
    nextLessonId: string;
  }> = [];
  let upcomingLiveClasses: Awaited<ReturnType<typeof getLiveClassesForUser>> = [];
  let announcements: Awaited<ReturnType<typeof getAnnouncementsForStudent>> = [];

  try {
    const [
      enrCount,
      compCount,
      qCount,
      certLogs,
      enrollments,
      liveClasses,
      studentAnnouncements,
    ] = await Promise.all([
      prisma.enrollment.count({
        where: { userId: user.id, status: "ACTIVE" },
      }),
      prisma.lessonProgress.count({
        where: { userId: user.id, isCompleted: true },
      }),
      prisma.quizAttempt.count({
        where: { userId: user.id, isPassed: true },
      }),
      prisma.auditLog.findMany({
        where: {
          userId: user.id,
          action: "CERTIFICATE_ISSUED",
          resource: "CERTIFICATE",
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.enrollment.findMany({
        where: { userId: user.id, status: "ACTIVE" },
        include: {
          course: {
            include: {
              modules: {
                orderBy: { order: "asc" },
                include: {
                  lessons: {
                    orderBy: { order: "asc" },
                    select: { id: true, title: true, isFree: true, order: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { enrolledAt: "desc" },
      }),
      getLiveClassesForUser(user),
      getAnnouncementsForStudent(user.id),
    ]);

    activeEnrollmentCount = enrCount;
    completedLessonsCount = compCount;
    quizzesPassedCount = qCount;
    upcomingLiveClasses = liveClasses.slice(0, 4);
    announcements = studentAnnouncements;

    // Parse certificates from audit logs
    certificates = certLogs
      .map((log) => {
        try {
          if (!log.details) return null;
          const data = JSON.parse(log.details);
          return {
            id: data.id || log.resourceId || "FB-CERT",
            courseTitle: data.courseTitle || "English Course",
            issuedAt: data.issuedAt || log.createdAt.toISOString(),
          };
        } catch {
          return null;
        }
      })
      .filter((c): c is ParsedCertificate => c !== null);

    // Calculate progression and next lesson for each enrolled course
    for (const enr of enrollments) {
      const allLessons = enr.course.modules.flatMap((m) => m.lessons);
      const allLessonIds = allLessons.map((l) => l.id);

      const completedRows = await prisma.lessonProgress.findMany({
        where: {
          userId: user.id,
          lessonId: { in: allLessonIds },
          isCompleted: true,
        },
        select: { lessonId: true },
      });

      const completedSet = new Set(completedRows.map((r) => r.lessonId));
      const totalLessons = allLessons.length;
      const completedCount = allLessons.filter((l) => completedSet.has(l.id)).length;
      const completionPercentage =
        totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

      const nextLesson = allLessons.find((l) => !completedSet.has(l.id)) || allLessons[0];
      const nextLessonId = nextLesson ? nextLesson.id : "les_01";

      courseCards.push({
        id: enr.id,
        courseId: enr.course.id,
        title: enr.course.title,
        slug: enr.course.slug,
        category: enr.course.category,
        totalLessons,
        completedLessons: completedCount,
        completionPercentage,
        nextLessonId,
      });
    }
  } catch (err: unknown) {
    console.error("Failed to load student dashboard data:", err);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardHeader title="Student Learning Dashboard" user={user} roleBadge="Learner" />

      <main className="container mx-auto px-4 py-8 sm:px-6">
        {/* Welcome Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 p-6 text-white shadow-sm sm:p-8">
          <h2 className="text-2xl font-bold tracking-tight">Welcome back, {user.name}!</h2>
          <p className="mt-1 text-sm text-amber-100">
            Track your English language milestones, attend scheduled live classes, and complete exercises.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
              <span className="text-xs font-medium text-amber-100">Enrolled Courses</span>
              <p className="mt-1 text-2xl font-bold">{activeEnrollmentCount}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
              <span className="text-xs font-medium text-amber-100">Completed Lessons</span>
              <p className="mt-1 text-2xl font-bold">{completedLessonsCount}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
              <span className="text-xs font-medium text-amber-100">Quizzes Passed</span>
              <p className="mt-1 text-2xl font-bold">{quizzesPassedCount}</p>
            </div>
            <Link
              href={certificates.length > 0 ? `/certificates/${certificates[0].id}` : "/certificates/sample"}
              className="rounded-xl bg-white/10 p-3 backdrop-blur-sm transition hover:bg-white/20"
            >
              <span className="text-xs font-medium text-amber-100 flex items-center justify-between">
                Certificates
                <span className="text-[10px] text-amber-200">View &rarr;</span>
              </span>
              <p className="mt-1 text-2xl font-bold">{certificates.length}</p>
            </Link>
          </div>
        </div>

        {/* Upcoming Live Classes Section */}
        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Video className="h-5 w-5 text-amber-600" />
              Upcoming Interactive Live Classes
            </h3>
            <Link
              href="/student/live-classes"
              className="text-xs font-semibold text-amber-600 hover:text-amber-700"
            >
              Open Live Classes Hub &rarr;
            </Link>
          </div>

          {upcomingLiveClasses.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
              <Video className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-xs text-slate-600">No scheduled live classes at this moment.</p>
              <Link
                href="/student/live-classes"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700"
              >
                View full schedule &rarr;
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {upcomingLiveClasses.map((cls) => (
                <div
                  key={cls.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                        {cls.meetingProvider}
                      </span>
                      {cls.isEnrolled ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Enrolled
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Course Access Req.
                        </span>
                      )}
                    </div>
                    <h4 className="mt-2 text-sm font-semibold text-slate-900 line-clamp-1">{cls.title}</h4>
                    <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">{cls.courseTitle}</p>
                    <p className="mt-1 text-[11px] text-slate-600">Instructor: {cls.instructorName}</p>

                    <div className="mt-2 text-xs text-slate-600 space-y-0.5">
                      <p>🗓 {new Date(cls.startTime).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</p>
                      <p>⏰ {new Date(cls.startTime).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t">
                    {cls.meetingUrl ? (
                      <a
                        href={cls.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                      >
                        Join Live Class
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <Link
                        href={`/courses/${cls.courseId}`}
                        className="w-full inline-flex items-center justify-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                      >
                        Enroll to Access
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Course Announcements Section */}
        <section id="announcements" className="mt-8">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-amber-600" />
              Course Announcements
              {announcements.length > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  {announcements.length}
                </span>
              )}
            </h3>
          </div>

          {announcements.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
              <Megaphone className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-xs text-slate-600">No course announcements from your instructors at this time.</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Class schedule updates, study resources, and notices from tutors will appear here.</p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-2 transition hover:border-slate-300"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 border border-amber-200">
                      {ann.course.title}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {new Date(ann.createdAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-slate-900">{ann.title}</h4>
                  <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{ann.content}</p>

                  <div className="pt-2 text-xs text-slate-500 border-t border-slate-100">
                    Posted by <span className="font-semibold text-slate-800">{ann.instructor.name}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Enrolled Courses Section */}
        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">My Enrolled Courses</h3>
            <Link
              href="/courses"
              className="text-xs font-semibold text-amber-600 hover:text-amber-700"
            >
              Browse all courses &rarr;
            </Link>
          </div>

          {courseCards.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
              <h4 className="mt-3 text-sm font-semibold text-slate-800">
                You haven&apos;t enrolled in any courses yet
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                Explore our spoken English, IELTS, and grammar foundations catalogue to get started.
              </p>
              <Link
                href="/courses"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-600"
              >
                Browse Course Catalog
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {courseCards.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md flex flex-col justify-between"
                >
                  <div>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      {item.category}
                    </span>
                    <h4 className="mt-2 text-base font-semibold text-slate-900">
                      {item.title}
                    </h4>

                    {/* Progress Bar & Stats */}
                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span>Course Progress</span>
                        <span className="font-semibold">{item.completionPercentage}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full bg-amber-500 transition-all duration-300"
                          style={{ width: `${item.completionPercentage}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {item.completedLessons} of {item.totalLessons} lessons completed
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t pt-3">
                    <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                      <CheckCircle className="h-3.5 w-3.5" /> Active
                    </span>
                    <Link
                      href={`/learn/${item.slug}/${item.nextLessonId}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700"
                    >
                      Resume Learning &rarr;
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Earned Certificates Section */}
        {certificates.length > 0 && (
          <section className="mt-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" />
                Earned Certificates ({certificates.length})
              </h3>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 font-mono">
                      {cert.id}
                    </span>
                    <h4 className="mt-2 text-sm font-bold text-slate-900">{cert.courseTitle}</h4>
                    <p className="mt-1 text-xs text-slate-500">
                      Issued on: {new Date(cert.issuedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-amber-200">
                    <Link
                      href={`/certificates/${cert.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-amber-800"
                    >
                      View & Share Official Credential &rarr;
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
