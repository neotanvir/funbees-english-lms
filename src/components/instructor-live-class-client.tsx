"use client";

import React, { useState, useTransition } from "react";
import { LiveClassItem } from "@/lib/live-classes";
import { createLiveClassAction } from "@/app/instructor/live-classes/actions";

interface InstructorLiveClassClientProps {
  initialClasses: LiveClassItem[];
}

export default function InstructorLiveClassClient({
  initialClasses,
}: InstructorLiveClassClientProps) {
  const [classes, setClasses] = useState<LiveClassItem[]>(initialClasses);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleCreateLiveClass = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(async () => {
      const res = await createLiveClassAction(formData);
      if (res.success) {
        setSuccessMessage("Live class scheduled successfully!");
        const title = formData.get("title") as string;
        const description = (formData.get("description") as string) || "";
        const startTime = formData.get("startTime") as string;
        const endTime = formData.get("endTime") as string;
        const meetingProvider = formData.get("meetingProvider") as LiveClassItem["meetingProvider"];
        const meetingUrl = formData.get("meetingUrl") as string;

        setClasses((prev) => [
          {
            id: `temp_${Date.now()}`,
            courseId: "course_spoken_01",
            courseTitle: "Complete Spoken English & Fluency Accelerator",
            instructorName: "You (Instructor)",
            title,
            description,
            startTime,
            endTime,
            meetingProvider,
            meetingUrl,
            status: "SCHEDULED",
            isEnrolled: true,
          },
          ...prev,
        ]);

        form.reset();
        setTimeout(() => setIsModalOpen(false), 1500);
      } else {
        setErrorMessage(res.error || "Failed to schedule live class.");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Scheduled Live Sessions</h2>
          <p className="text-xs text-slate-400">
            Host high-engagement speaking workshops, group discussions, and pronunciation feedback rounds.
          </p>
        </div>

        <button
          onClick={() => {
            setIsModalOpen(true);
            setErrorMessage(null);
            setSuccessMessage(null);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          <span>Schedule New Live Class</span>
        </button>
      </div>

      {/* Classes Table/Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {classes.map((c) => {
          const start = new Date(c.startTime);
          const end = new Date(c.endTime);

          return (
            <div
              key={c.id}
              className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                  {c.courseTitle}
                </span>
                <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                  {c.status}
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-white leading-snug">{c.title}</h3>
                {c.description && (
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{c.description}</p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-500">Date:</span>
                  <span>{start.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-500">Time:</span>
                  <span>
                    {start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} - {end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-500">Platform:</span>
                  <span className="font-semibold text-indigo-400">{c.meetingProvider}</span>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between gap-3">
                {c.meetingUrl ? (
                  <a
                    href={c.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-semibold border border-slate-700 transition"
                  >
                    Open Host Link &rarr;
                  </a>
                ) : (
                  <span className="text-xs text-slate-500">No meeting URL configured</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">Schedule New Live Session</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                &times;
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                {successMessage}
              </div>
            )}

            <form onSubmit={handleCreateLiveClass} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Associated Course</label>
                <select
                  name="courseId"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  defaultValue="course_spoken_01"
                >
                  <option value="course_spoken_01">Complete Spoken English &amp; Fluency Accelerator</option>
                  <option value="course_ielts_02">IELTS Academic Band 7.5+ Masterclass</option>
                  <option value="course_grammar_03">English Grammar &amp; Writing Foundations</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Session Title</label>
                <input
                  name="title"
                  type="text"
                  placeholder="e.g. Saturday Speaking Clinic &amp; Pronunciation Mock"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Session Description</label>
                <textarea
                  name="description"
                  rows={2}
                  placeholder="Outline topics covered, target exercises, or student prerequisites..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Start Time</label>
                  <input
                    name="startTime"
                    type="datetime-local"
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">End Time</label>
                  <input
                    name="endTime"
                    type="datetime-local"
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Meeting Platform</label>
                <select
                  name="meetingProvider"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  defaultValue="ZOOM"
                >
                  <option value="ZOOM">Zoom Meeting</option>
                  <option value="GOOGLE_MEET">Google Meet</option>
                  <option value="CUSTOM_LINK">Custom Secured Link</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Secure Meeting URL</label>
                <input
                  name="meetingUrl"
                  type="url"
                  placeholder="https://zoom.us/j/... or https://meet.google.com/..."
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Link is encrypted and protected; only enrolled active students can view or access it.
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                >
                  {isPending ? "Scheduling..." : "Save Live Class"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
