"use client";

import { useActionState } from "react";
import Link from "next/link";
import { createCourseAction } from "@/app/instructor/courses/actions";
import { ArrowLeft, BookOpen, AlertCircle, Save } from "lucide-react";

export default function NewCoursePage() {
  const [state, formAction, isPending] = useActionState(createCourseAction, null);

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/instructor"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Instructor Studio
        </Link>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3 border-b pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Create New English Course
              </h1>
              <p className="text-xs text-slate-500">
                Fill in course metadata. You will be able to add modules, lessons, and live classes next.
              </p>
            </div>
          </div>

          {state?.error && (
            <div className="mt-6 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{state.error}</span>
            </div>
          )}

          <form action={formAction} className="mt-6 space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700">Course Title</label>
              <input
                type="text"
                name="title"
                required
                placeholder="e.g. Business English & Professional Email Mastery"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                URL Slug (lowercase, hyphens only)
              </label>
              <input
                type="text"
                name="slug"
                required
                placeholder="e.g. business-english-mastery"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Short Subtitle</label>
              <input
                type="text"
                name="subtitle"
                placeholder="e.g. Communicate effectively in international meetings and workplace emails"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700">Category</label>
                <select
                  name="category"
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="Spoken English">Spoken English</option>
                  <option value="IELTS">IELTS Preparation</option>
                  <option value="Grammar & Writing">Grammar & Writing</option>
                  <option value="Business English">Business English</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">Target Level</label>
                <select
                  name="level"
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="ALL_LEVELS">All Levels</option>
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Fee (BDT)</label>
              <input
                type="number"
                name="price"
                required
                min={0}
                step="50"
                defaultValue={2000}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Description</label>
              <textarea
                name="description"
                rows={4}
                placeholder="Detail what students will learn, weekly live schedules, and required prerequisites..."
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-600 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {isPending ? "Saving Course..." : "Save Draft Course"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
