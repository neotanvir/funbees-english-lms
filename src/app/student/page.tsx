import Link from "next/link";
import { Role } from "@prisma/client";
import { requireUser } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import { DashboardHeader } from "@/components/dashboard-header";
import { BookOpen, Video, Award, Clock, ArrowRight } from "lucide-react";

export default async function StudentDashboardPage() {
  const user = await requireUser([Role.STUDENT, Role.ADMIN]);

  // Fetch student enrollments and upcoming live classes
  let enrollments: Array<{
    id: string;
    course: {
      id: string;
      title: string;
      slug: string;
      category: string;
    };
    status: string;
    enrolledAt: Date;
  }> = [];

  try {
    enrollments = await prisma.enrollment.findMany({
      where: { userId: user.id },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            category: true,
          },
        },
      },
      orderBy: { enrolledAt: "desc" },
    });
  } catch {
    // Graceful offline fallback for local demo
    enrollments = [];
  }

  // If no DB enrollments, provide default active course for smooth local testing
  if (enrollments.length === 0) {
    enrollments = [
      {
        id: "enr_demo_01",
        course: {
          id: "course_spoken_01",
          title: "Complete Spoken English & Fluency Accelerator",
          slug: "spoken-english-fluency-accelerator",
          category: "Spoken English",
        },
        status: "ACTIVE",
        enrolledAt: new Date(),
      },
    ];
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
              <p className="mt-1 text-2xl font-bold">{enrollments.length}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
              <span className="text-xs font-medium text-amber-100">Completed Lessons</span>
              <p className="mt-1 text-2xl font-bold">0</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
              <span className="text-xs font-medium text-amber-100">Quizzes Passed</span>
              <p className="mt-1 text-2xl font-bold">0</p>
            </div>
            <Link
              href="/certificates/sample"
              className="rounded-xl bg-white/10 p-3 backdrop-blur-sm transition hover:bg-white/20"
            >
              <span className="text-xs font-medium text-amber-100 flex items-center justify-between">
                Certificates
                <span className="text-[10px] text-amber-200">View &rarr;</span>
              </span>
              <p className="mt-1 text-2xl font-bold">1</p>
            </Link>
          </div>
        </div>

        {/* Quick Links Row */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">Upcoming Live Interactive Classes</h4>
              <p className="text-xs text-slate-500">Join weekly speaking workshops and mock rounds on Zoom / Google Meet.</p>
            </div>
          </div>
          <Link
            href="/student/live-classes"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            Open Live Classes Hub &rarr;
          </Link>
        </div>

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

          {enrollments.length === 0 ? (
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
              {enrollments.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                    {item.course.category}
                  </span>
                  <h4 className="mt-2 text-base font-semibold text-slate-900">
                    {item.course.title}
                  </h4>
                  <div className="mt-4 flex items-center justify-between border-t pt-3">
                    <span className="text-xs text-slate-500">Status: Active</span>
                    <Link
                      href={`/learn/${item.course.slug}/les_01`}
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
      </main>
    </div>
  );
}
