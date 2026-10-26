import Link from "next/link";
import { requireUser } from "@/lib/auth/server";
import { getLiveClassesForUser, LiveClassItem } from "@/lib/live-classes";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import DashboardHeader from "@/components/dashboard-header";

export const metadata = {
  title: "Live Classes Schedule — FunBees English LMS",
  description: "Join upcoming live interactive speaking and IELTS preparation sessions.",
};

export default async function StudentLiveClassesPage() {
  const user = await requireUser();
  const liveClasses = await getLiveClassesForUser(user);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-8">
        <DashboardHeader
          title="Interactive Live Classes Hub"
          user={user}
          roleBadge="Learner"
        />

        {/* Quick Nav Filter Tabs */}
        <div className="flex items-center gap-4 border-b border-slate-800 pb-3 text-sm">
          <Link
            href="/student"
            className="text-slate-400 hover:text-slate-200 transition"
          >
            My Enrolled Courses
          </Link>
          <span className="text-slate-700">&bull;</span>
          <span className="font-bold text-amber-400 border-b-2 border-amber-500 pb-3 -mb-3">
            Live Classes Schedule ({liveClasses.length})
          </span>
        </div>

        {/* Live Classes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {liveClasses.map((item: LiveClassItem) => {
            const start = new Date(item.startTime);
            const end = new Date(item.endTime);
            const isLive = item.status === "LIVE";

            return (
              <div
                key={item.id}
                className={`p-6 rounded-2xl bg-slate-900 border transition flex flex-col justify-between space-y-4 shadow-xl ${
                  isLive
                    ? "border-rose-500/60 shadow-rose-500/10"
                    : "border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {item.courseTitle}
                    </span>

                    {isLive ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs font-bold animate-pulse">
                        <span className="h-2 w-2 rounded-full bg-rose-500" />
                        LIVE NOW
                      </span>
                    ) : (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 font-medium">
                        {item.status}
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-white leading-snug">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>
                </div>

                {/* Timing & Instructor Meta */}
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">Instructor:</span>
                    <strong className="text-amber-400">{item.instructorName}</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">Scheduled Date:</span>
                    <span>{start.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">Time (Dhaka):</span>
                    <span>
                      {start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} - {end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">Platform:</span>
                    <span className="font-semibold text-slate-200">{item.meetingProvider}</span>
                  </div>
                </div>

                {/* Action CTA */}
                <div>
                  {item.meetingUrl ? (
                    <a
                      href={item.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/10 transition"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                      </svg>
                      <span>Join Live Meeting Room</span>
                    </a>
                  ) : (
                    <div className="space-y-2">
                      <div className="w-full text-center py-2.5 px-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-500 text-xs font-medium">
                        Meeting link locked &bull; Enrolled students only
                      </div>
                      <Link
                        href={`/courses`}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition"
                      >
                        Enroll in Course to Unlock &rarr;
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
