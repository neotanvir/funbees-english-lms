"use client";

import React, { useState, useTransition } from "react";
import { Role, CourseStatus } from "@prisma/client";
import {
  AdminTelemetryData,
  AdminCourseItem,
  AdminUserItem,
  AdminRefundItem,
} from "@/lib/admin";
import {
  moderateCourseAction,
  toggleUserStatusAction,
  updateUserRoleAction,
  processRefundAction,
} from "@/app/admin/actions";

interface AdminConsoleClientProps {
  telemetry: AdminTelemetryData;
  initialCourses: AdminCourseItem[];
  initialUsers: AdminUserItem[];
  initialRefunds: AdminRefundItem[];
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
  auditLogs,
}: AdminConsoleClientProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "courses" | "users" | "refunds" | "audit">("overview");
  const [courses, setCourses] = useState<AdminCourseItem[]>(initialCourses);
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
  const [refunds, setRefunds] = useState<AdminRefundItem[]>(initialRefunds);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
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
