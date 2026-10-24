import { Role } from "@prisma/client";
import { requireUser } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import { DashboardHeader } from "@/components/dashboard-header";
import { Users, GraduationCap, BookOpen, CreditCard, ShieldCheck } from "lucide-react";

export default async function AdminDashboardPage() {
  const user = await requireUser([Role.ADMIN]);

  let totalUsers = 0;
  let totalCourses = 0;
  let totalPayments = 0;
  let auditLogs: Array<{
    id: string;
    action: string;
    resource: string;
    resourceId: string;
    details: string | null;
    createdAt: Date;
    user: { name: string; email: string } | null;
  }> = [];

  try {
    totalUsers = await prisma.user.count();
    totalCourses = await prisma.course.count();
    totalPayments = await prisma.payment.count();
    auditLogs = await prisma.auditLog.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
      },
    });
  } catch {
    // Graceful offline fallback
    totalUsers = 1;
    totalCourses = 0;
    totalPayments = 0;
    auditLogs = [];
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardHeader title="Super Admin Console" user={user} roleBadge="Platform Admin" />

      <main className="container mx-auto px-4 py-8 sm:px-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Platform Administration & Operations
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Control multi-instructor permissions, course moderation queues, financial audits, and security telemetry.
          </p>
        </div>

        {/* Platform Telemetry Row */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Users className="h-4 w-4 text-blue-500" />
              Total Registered Users
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalUsers}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <BookOpen className="h-4 w-4 text-amber-500" />
              Platform Courses
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalCourses}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <CreditCard className="h-4 w-4 text-emerald-500" />
              Processed Transactions
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalPayments}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <ShieldCheck className="h-4 w-4 text-purple-500" />
              Audit Log Events
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{auditLogs.length}</p>
          </div>
        </div>

        {/* Recent Audit Logs Section */}
        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Security & Operational Audit Trail</h3>
            <span className="text-xs text-slate-500">Server verified events</span>
          </div>

          {auditLogs.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              No audit log entries recorded yet. High-impact operations (role changes, payment approvals) will be logged here.
            </div>
          ) : (
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Resource</th>
                    <th className="px-4 py-3 font-semibold">Initiated By</th>
                    <th className="px-4 py-3 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">{log.action}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {log.resource} ({log.resourceId})
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {log.user ? `${log.user.name} (${log.user.email})` : "System"}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
