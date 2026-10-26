import { Role } from "@prisma/client";
import { requireUser } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import { DashboardHeader } from "@/components/dashboard-header";
import {
  getAdminTelemetry,
  getAdminCourses,
  getAdminUsers,
  getAdminRefunds,
  getAdminPayments,
  getAdminFinancialSummary,
} from "@/lib/admin";
import AdminConsoleClient from "@/components/admin-console-client";

export const metadata = {
  title: "Super Admin Console — FunBees English LMS",
  description: "Platform administration: manage courses, users, sales confirmation, and financial telemetry.",
};

export default async function AdminDashboardPage() {
  const user = await requireUser([Role.ADMIN]);

  const [telemetry, courses, users, refunds, payments, financialSummary] = await Promise.all([
    getAdminTelemetry(),
    getAdminCourses(),
    getAdminUsers(),
    getAdminRefunds(),
    getAdminPayments(),
    getAdminFinancialSummary(),
  ]);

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
    auditLogs = await prisma.auditLog.findMany({
      take: 15,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
      },
    });
  } catch {
    auditLogs = [];
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardHeader title="Super Admin Console" user={user} roleBadge="Platform Admin" />

      <main className="container mx-auto px-4 py-8 sm:px-6 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Platform Administration &amp; Operations
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Control multi-instructor permissions, course moderation queues, financial audits, and security telemetry.
          </p>
        </div>

        <AdminConsoleClient
          telemetry={telemetry}
          initialCourses={courses}
          initialUsers={users}
          initialRefunds={refunds}
          initialPayments={payments}
          financialSummary={financialSummary}
          auditLogs={auditLogs}
        />
      </main>
    </div>
  );
}
