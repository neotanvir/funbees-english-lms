import Link from "next/link";
import { Role } from "@prisma/client";
import { requireUser } from "@/lib/auth/server";
import { getLiveClassesForUser } from "@/lib/live-classes";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import DashboardHeader from "@/components/dashboard-header";
import InstructorLiveClassClient from "@/components/instructor-live-class-client";

export const metadata = {
  title: "Instructor Live Class Studio — FunBees English LMS",
  description: "Schedule, host, and manage real-time video classrooms for your enrolled students.",
};

export default async function InstructorLiveClassesPage() {
  const user = await requireUser([Role.INSTRUCTOR, Role.ADMIN]);

  const liveClasses = await getLiveClassesForUser(user);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-8">
        <DashboardHeader
          title="Instructor Live Class Studio"
          user={user}
          roleBadge="Instructor"
        />

        {/* Quick Nav Filter Tabs */}
        <div className="flex items-center gap-4 border-b border-slate-800 pb-3 text-sm">
          <Link
            href="/instructor"
            className="text-slate-400 hover:text-slate-200 transition"
          >
            My Courses &amp; Curriculum
          </Link>
          <span className="text-slate-700">&bull;</span>
          <span className="font-bold text-amber-400 border-b-2 border-amber-500 pb-3 -mb-3">
            Live Class Sessions
          </span>
        </div>

        <InstructorLiveClassClient initialClasses={liveClasses} />
      </main>

      <Footer />
    </div>
  );
}
