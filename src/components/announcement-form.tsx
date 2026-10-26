"use client";

import { useActionState, useEffect, useRef } from "react";
import { postAnnouncementAction, AnnouncementActionResult } from "@/app/instructor/announcements-action";
import { Megaphone, CheckCircle2, AlertCircle } from "lucide-react";

interface CourseOption {
  id: string;
  title: string;
}

interface AnnouncementFormProps {
  courses: CourseOption[];
}

export function AnnouncementForm({ courses }: AnnouncementFormProps) {
  const [state, formAction, isPending] = useActionState<AnnouncementActionResult | null, FormData>(
    postAnnouncementAction,
    null
  );

  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success && formRef.current) {
      formRef.current.reset();
    }
  }, [state]);

  if (courses.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
        You do not have any published courses to post announcements to.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          <Megaphone className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-900">Post Course Announcement</h3>
          <p className="text-xs text-slate-500">
            Broadcast an update directly to all actively enrolled students in your course.
          </p>
        </div>
      </div>

      {state?.error && (
        <div
          role="alert"
          aria-live="polite"
          className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {state?.success && state.message && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}

      <form ref={formRef} action={formAction} className="space-y-4">
        <div>
          <label htmlFor="announcement-course" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
            Target Course
          </label>
          <select
            id="announcement-course"
            name="courseId"
            required
            aria-required="true"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="announcement-title" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
            Announcement Title
          </label>
          <input
            id="announcement-title"
            name="title"
            type="text"
            required
            aria-required="true"
            placeholder="e.g. Schedule Update: Live Session Rescheduled to 8:00 PM"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          />
        </div>

        <div>
          <label htmlFor="announcement-content" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
            Announcement Message
          </label>
          <textarea
            id="announcement-content"
            name="content"
            rows={3}
            required
            aria-required="true"
            placeholder="Share important updates, lesson preparation notes, or study tips with your enrolled students..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50"
        >
          {isPending ? "Broadcasting..." : "Broadcast Announcement"}
        </button>
      </form>
    </div>
  );
}
