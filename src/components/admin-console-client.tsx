"use client";

import React, { useState, useTransition } from "react";
import { Role, CourseStatus } from "@prisma/client";
import {
  AdminTelemetryData,
  AdminCourseItem,
  AdminUserItem,
  AdminRefundItem,
  AdminPaymentItem,
  AdminFinancialSummary,
} from "@/lib/admin";
import {
  moderateCourseAction,
  toggleUserStatusAction,
  updateUserRoleAction,
  processRefundAction,
  confirmPaymentAction,
} from "@/app/admin/actions";

interface AdminConsoleClientProps {
  telemetry: AdminTelemetryData;
  initialCourses: AdminCourseItem[];
  initialUsers: AdminUserItem[];
  initialRefunds: AdminRefundItem[];
  initialPayments: AdminPaymentItem[];
  financialSummary: AdminFinancialSummary;
  auditLogs: Array<{
    id: string;
    action: string;
    resource: string;
    resourceId: string;
    details: string | null;
    createdAt: Date | string;
    user: { name: string; email: string } | null;
  }>;
}

export default function AdminConsoleClient({
  telemetry,
  initialCourses,
  initialUsers,
  initialRefunds,
  initialPayments,
  financialSummary,
  auditLogs,
}: AdminConsoleClientProps) {
  const [activeTab, setActiveTab] = useState<
    "overview" | "courses" | "sales" | "financials" | "users" | "refunds" | "audit"
  >("overview");
  const [courses, setCourses] = useState<AdminCourseItem[]>(initialCourses);
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
  const [refunds, setRefunds] = useState<AdminRefundItem[]>(initialRefunds);
  const [payments, setPayments] = useState<AdminPaymentItem[]>(initialPayments);
  const [financials] = useState<AdminFinancialSummary>(financialSummary);
  const [paymentFilter, setPaymentFilter] = useState<"ALL" | "PENDING" | "COMPLETED">("ALL");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const pendingPaymentsCount = payments.filter((p) => p.status === "PENDING").length;

  const handleConfirmPayment = (paymentId: string) => {
    if (!confirm("Confirm this student's payment and activate course enrollment immediately?")) {
      return;
    }
    startTransition(async () => {
      const res = await confirmPaymentAction(paymentId);
      if (res.success) {
        showToast("Payment verified! Student enrollment successfully activated.");
        setPayments((prev) =>
          prev.map((p) =>
            p.id === paymentId
              ? {
                  ...p,
                  status: "COMPLETED",
                  enrollmentStatus: "ACTIVE",
                  enrollmentId: res.enrollmentId || p.enrollmentId,
                }
              : p
          )
        );
      } else {
        showToast(res.error || "Failed to confirm payment.");
      }
    });
  };

  const handleModerateCourse = (courseId: string, action: "APPROVE" | "REJECT") => {
    const feedback = action === "REJECT" ? prompt("Enter moderation feedback for instructor:") || "Curriculum requires refinement" : undefined;

    startTransition(async () => {
      const res = await moderateCourseAction(courseId, action, feedback);
      if (res.success && res.status) {
        showToast(`Course ${action === "APPROVE" ? "Approved & Published" : "Rejected"}`);
        setCourses((prev) =>
          prev.map((c) =>
            c.id === courseId
              ? {
                  ...c,
                  status: res.status as CourseStatus,
                  isPublished: action === "APPROVE",
                  moderationFeedback: feedback || null,
                }
              : c
          )
        );
      } else {
        showToast(res.error || "Failed to moderate course.");
      }
    });
  };

  const handleToggleUserStatus = (userId: string, currentActive: boolean) => {
    const nextActive = !currentActive;
    startTransition(async () => {
      const res = await toggleUserStatusAction(userId, nextActive);
      if (res.success && res.isActive !== undefined) {
        showToast(res.isActive ? "User access restored." : "User account suspended.");
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, isActive: res.isActive } : u))
        );
      } else {
        showToast(res.error || "Failed to modify user status.");
      }
    });
  };

  const handleRoleChange = (userId: string, newRole: Role) => {
    startTransition(async () => {
      const res = await updateUserRoleAction(userId, newRole);
      if (res.success && res.role) {
        showToast(`Role updated to ${res.role}`);
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role: res.role as Role } : u))
        );
      } else {
        showToast(res.error || "Failed to update role.");
      }
    });
  };

  const handleProcessRefund = (refundId: string, action: "APPROVE" | "REJECT") => {
    const notes = prompt(`Enter notes for ${action.toLowerCase()}ing refund:`) || undefined;
    startTransition(async () => {
      const res = await processRefundAction(refundId, action, notes);
      if (res.success && res.status) {
        showToast(`Refund request ${action === "APPROVE" ? "Approved & Processed" : "Rejected"}`);
        setRefunds((prev) =>
          prev.map((r) =>
            r.id === refundId ? { ...r, status: res.status as any, adminNotes: notes || null } : r
          )
        );
      } else {
        showToast(res.error || "Failed to process refund.");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl border border-amber-500/30 flex items-center gap-3 animate-fade-in">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Navigation Tab Bar */}
      <div className="border-b border-slate-200 bg-white px-4 py-2 rounded-xl flex flex-wrap gap-2 text-xs font-semibold shadow-sm">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2 rounded-lg transition ${
            activeTab === "overview"
              ? "bg-amber-500 text-white shadow"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Overview &amp; Telemetry
        </button>
        <button
          onClick={() => setActiveTab("sales")}
          className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
            activeTab === "sales"
              ? "bg-amber-500 text-white shadow"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Sales &amp; Enrollments
          {pendingPaymentsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] animate-pulse">
              {pendingPaymentsCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("financials")}
          className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
            activeTab === "financials"
              ? "bg-amber-500 text-white shadow"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Udemy-Style Financials
        </button>
        <button
          onClick={() => setActiveTab("courses")}
          className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
            activeTab === "courses"
              ? "bg-amber-500 text-white shadow"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Course Moderation
          {telemetry.pendingReviews > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">
              {telemetry.pendingReviews}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("users")}
          className={`px-4 py-2 rounded-lg transition ${
            activeTab === "users"
              ? "bg-amber-500 text-white shadow"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          User Directory ({users.length})
        </button>
        <button
          onClick={() => setActiveTab("refunds")}
          className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
            activeTab === "refunds"
              ? "bg-amber-500 text-white shadow"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Refund Requests
          {telemetry.pendingRefunds > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px]">
              {telemetry.pendingRefunds}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("audit")}
          className={`px-4 py-2 rounded-lg transition ${
            activeTab === "audit"
              ? "bg-amber-500 text-white shadow"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Audit Trail
        </button>
      </div>

      {/* Tab 1: Overview & Telemetry */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Total Users</span>
              <p className="mt-2 text-2xl font-bold text-slate-900">{telemetry.totalUsers}</p>
              <div className="mt-2 text-[11px] text-slate-400">
                {telemetry.totalStudents} Learners &bull; {telemetry.totalInstructors} Instructors
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Platform Courses</span>
              <p className="mt-2 text-2xl font-bold text-slate-900">{telemetry.totalCourses}</p>
              <div className="mt-2 text-[11px] text-slate-400">
                {telemetry.publishedCourses} Published &bull; {telemetry.pendingReviews} In Review
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Total Revenue (BDT)</span>
              <p className="mt-2 text-2xl font-bold text-emerald-600">
                ৳{telemetry.totalRevenueBDT.toLocaleString("en-BD")}
              </p>
              <div className="mt-2 text-[11px] text-slate-400">
                {telemetry.totalPayments} completed transactions
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Pending Actions</span>
              <p className="mt-2 text-2xl font-bold text-amber-600">
                {telemetry.pendingReviews + telemetry.pendingRefunds}
              </p>
              <div className="mt-2 text-[11px] text-slate-400">
                {telemetry.pendingReviews} courses &bull; {telemetry.pendingRefunds} refunds
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Sales & Enrollments Queue */}
      {activeTab === "sales" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Sales &amp; Enrollment Confirmation Queue
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Inspect inbound student payment records and confirm pending enrollments directly.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Filter:</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
                {(["ALL", "PENDING", "COMPLETED"] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setPaymentFilter(mode)}
                    className={`px-3 py-1 rounded-md transition ${
                      paymentFilter === mode
                        ? "bg-white text-slate-900 shadow-sm font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {mode === "ALL" ? "All Orders" : mode === "PENDING" ? `Pending (${pendingPaymentsCount})` : "Completed"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {payments.filter((p) => paymentFilter === "ALL" || p.status === paymentFilter).length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No orders match the selected filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Student &amp; Institutional ID</th>
                      <th className="px-4 py-3 font-semibold">Course Title</th>
                      <th className="px-4 py-3 font-semibold">Provider / TrxID</th>
                      <th className="px-4 py-3 font-semibold">Amount</th>
                      <th className="px-4 py-3 font-semibold">Payment Status</th>
                      <th className="px-4 py-3 font-semibold">Enrollment Access</th>
                      <th className="px-4 py-3 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {payments
                      .filter((p) => paymentFilter === "ALL" || p.status === paymentFilter)
                      .map((pay) => (
                        <tr key={pay.id} className="hover:bg-slate-50 transition">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{pay.studentName}</div>
                            <div className="text-[11px] text-slate-500">{pay.studentEmail}</div>
                            <div className="mt-1">
                              <span className="font-mono text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">
                                {pay.studentInstitutionalId}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 max-w-[220px]">
                            <div className="font-medium text-slate-900 truncate" title={pay.courseTitle}>
                              {pay.courseTitle}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">/{pay.courseSlug}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-800 uppercase text-[11px]">{pay.provider}</div>
                            <div className="text-[11px] font-mono text-slate-500">
                              {pay.transactionId || pay.paymentGatewayRef || "—"}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                            ৳{pay.amount.toLocaleString("en-BD")}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                pay.status === "COMPLETED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : pay.status === "PENDING"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {pay.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                pay.enrollmentStatus === "ACTIVE"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : pay.enrollmentStatus === "PENDING"
                                  ? "bg-amber-100 text-amber-800"
                                  : pay.enrollmentStatus === "REVOKED"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {pay.enrollmentStatus || "NOT_ENROLLED"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                            {new Date(pay.createdAt).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {pay.status === "PENDING" ? (
                              <button
                                onClick={() => handleConfirmPayment(pay.id)}
                                disabled={isPending}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] shadow-sm transition disabled:opacity-50"
                              >
                                {isPending ? "Confirming..." : "Confirm & Enroll"}
                              </button>
                            ) : (
                              <span className="text-emerald-700 font-semibold text-[11px] inline-flex items-center gap-1">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                Enrolled
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Udemy-Style Financials */}
      {activeTab === "financials" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">
              Udemy-Style Platform Financials &amp; Educator Honorarium
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Automated 70/30 platform revenue split: 70% Educator Honorarium Pool vs. 30% Institute Retained Operating Margin.
            </p>
          </div>

          {/* 4 Executive Metric Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Gross Platform Revenue (মোট প্ল্যাটফর্ম বিক্রয়)</span>
              <p className="mt-2 text-2xl font-black text-slate-900">
                ৳{financials.grossRevenueBDT.toLocaleString("en-BD")}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">100% total cleared learner payments</p>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-5 shadow-sm">
              <span className="text-xs font-semibold text-indigo-700">Instructor Honorarium Pool (শিক্ষক সম্মাননা - 70%)</span>
              <p className="mt-2 text-2xl font-black text-indigo-900">
                ৳{financials.instructorPoolBDT.toLocaleString("en-BD")}
              </p>
              <p className="mt-1 text-[11px] text-indigo-600">70% revenue share reserved for faculty</p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-sm">
              <span className="text-xs font-semibold text-emerald-700">Institute Operating Margin (ইনস্টিটিউট মার্জিন - 30%)</span>
              <p className="mt-2 text-2xl font-black text-emerald-900">
                ৳{financials.instituteMarginBDT.toLocaleString("en-BD")}
              </p>
              <p className="mt-1 text-[11px] text-emerald-600">30% retained for hosting, platform ops, &amp; R&amp;D</p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-5 shadow-sm">
              <span className="text-xs font-semibold text-amber-700">Pending Receivables (অপেক্ষমান পাওনা)</span>
              <p className="mt-2 text-2xl font-black text-amber-900">
                ৳{financials.pendingReceivablesBDT.toLocaleString("en-BD")}
              </p>
              <p className="mt-1 text-[11px] text-amber-600">Unconfirmed manual/bKash/Nagad transactions</p>
            </div>
          </div>

          {/* Instructor Honorarium Breakdown Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Instructor Honorarium &amp; Payout Allocation</h4>
                <p className="text-xs text-slate-500">Transparent per-instructor honorarium calculation based on verified enrollments</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
                Standard 70/30 Model
              </span>
            </div>

            {financials.instructors.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No active instructor earnings records found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Instructor Name</th>
                      <th className="px-4 py-3 font-semibold">Institutional ID</th>
                      <th className="px-4 py-3 font-semibold">Courses</th>
                      <th className="px-4 py-3 font-semibold">Active Learners</th>
                      <th className="px-4 py-3 font-semibold">Gross Sales (BDT)</th>
                      <th className="px-4 py-3 font-semibold text-indigo-700">Honorarium (70%)</th>
                      <th className="px-4 py-3 font-semibold text-emerald-700">Institute Margin (30%)</th>
                      <th className="px-4 py-3 font-semibold text-right">Payout Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {financials.instructors.map((inst) => (
                      <tr key={inst.instructorId} className="hover:bg-slate-50 transition">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{inst.instructorName}</div>
                          <div className="text-[11px] text-slate-500">{inst.instructorEmail}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-[11px] font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded">
                            {inst.institutionalId}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {inst.courseCount} {inst.courseCount === 1 ? "course" : "courses"}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {inst.enrolledStudentsCount} students
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          ৳{inst.totalSalesBDT.toLocaleString("en-BD")}
                        </td>
                        <td className="px-4 py-3 font-black text-indigo-700">
                          ৳{inst.instructorShareBDT.toLocaleString("en-BD")}
                        </td>
                        <td className="px-4 py-3 font-bold text-emerald-700">
                          ৳{inst.instituteMarginBDT.toLocaleString("en-BD")}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Ready for Disbursement
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Course Moderation */}
      {activeTab === "courses" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Course Moderation Queue</h3>
            <span className="text-xs text-slate-500">Review content quality before publishing</span>
          </div>

          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Course Title</th>
                <th className="px-4 py-3 font-semibold">Instructor</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {courses.map((course) => (
                <tr key={course.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{course.title}</td>
                  <td className="px-4 py-3 text-slate-600">{course.instructorName}</td>
                  <td className="px-4 py-3 text-slate-600">{course.category}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">৳{course.price}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        course.status === "PUBLISHED"
                          ? "bg-emerald-100 text-emerald-800"
                          : course.status === "PENDING_REVIEW"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {course.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {course.status !== "PUBLISHED" && (
                      <button
                        onClick={() => handleModerateCourse(course.id, "APPROVE")}
                        disabled={isPending}
                        className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold"
                      >
                        Approve &amp; Publish
                      </button>
                    )}
                    {course.status !== "REJECTED" && (
                      <button
                        onClick={() => handleModerateCourse(course.id, "REJECT")}
                        disabled={isPending}
                        className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold"
                      >
                        Reject
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: User Directory */}
      {activeTab === "users" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Platform User Directory &amp; RBAC</h3>
            <span className="text-xs text-slate-500">Manage user authorization and access state</span>
          </div>

          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Institutional ID</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Enrollments</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{u.name}</td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200 px-2 py-0.5 rounded">
                      {u.institutionalId}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                      disabled={isPending}
                      className="px-2 py-1 rounded border border-slate-300 text-xs bg-white text-slate-800"
                    >
                      <option value="STUDENT">STUDENT</option>
                      <option value="INSTRUCTOR">INSTRUCTOR</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.isActive ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {u.isActive ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.enrolledCount} courses</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleToggleUserStatus(u.id, u.isActive)}
                      disabled={isPending}
                      className={`px-3 py-1 rounded text-[11px] font-semibold ${
                        u.isActive
                          ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                      }`}
                    >
                      {u.isActive ? "Suspend Access" : "Restore Access"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Refund Requests */}
      {activeTab === "refunds" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Financial Refund Moderation</h3>
            <span className="text-xs text-slate-500">Evaluate learner disputes and accidental payments</span>
          </div>

          {refunds.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No refund requests currently pending.
            </div>
          ) : (
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Reason</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {refunds.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">{r.studentName}</td>
                    <td className="px-4 py-3 text-slate-600">{r.courseTitle}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">৳{r.amount}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs">{r.reason}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          r.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : r.status === "PENDING"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {r.status === "PENDING" && (
                        <>
                          <button
                            onClick={() => handleProcessRefund(r.id, "APPROVE")}
                            disabled={isPending}
                            className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold"
                          >
                            Approve Refund
                          </button>
                          <button
                            onClick={() => handleProcessRefund(r.id, "REJECT")}
                            disabled={isPending}
                            className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 5: Security & Audit Trail */}
      {activeTab === "audit" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Security &amp; Operational Audit Trail</h3>
            <span className="text-xs text-slate-500">Immutable server-recorded events</span>
          </div>

          {auditLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No audit log entries recorded yet.
            </div>
          ) : (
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
          )}
        </div>
      )}
    </div>
  );
}
