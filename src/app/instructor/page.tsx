import Link from "next/link";
import { Role } from "@prisma/client";
import { requireUser } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import { DashboardHeader } from "@/components/dashboard-header";
import { PlusCircle, BookOpen, Users, Video, Calendar, ArrowRight } from "lucide-react";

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
    _count?: { enrollments: number; modules: number };
  }> = [];

  try {
    authoredCourses = await prisma.course.findMany({
      where: { instructorId: user.id },
      include: {
        _count: {
          select: { enrollments: true, modules: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch {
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
              Manage your English curricula, track active students, and schedule live interactive sessions.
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
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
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
              <Video className="h-4 w-4 text-blue-500" />
              Live Classes
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">0</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Calendar className="h-4 w-4 text-purple-500" />
              Pending Moderation
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {authoredCourses.filter((c) => c.status === "PENDING_REVIEW").length}
            </p>
          </div>
        </div>

        {/* Authored Courses List */}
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
                <div key={c.id} className="flex items-center justify-between p-4 sm:p-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-slate-900">{c.title}</h4>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          c.isPublished
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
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
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
