"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { LessonData, LearningMaterialItem } from "@/lib/learning";
import { DiscussionQuestionItem } from "@/lib/discussions";
import {
  toggleLessonProgressAction,
  postDiscussionQuestionAction,
  postDiscussionReplyAction,
} from "@/app/learn/[courseSlug]/actions";

interface LearningPlayerClientProps {
  data: LessonData;
  initialDiscussions: DiscussionQuestionItem[];
}

function parseVideoSource(videoRef?: string | null, provider?: string | null) {
  if (!videoRef) return null;
  const trimmed = videoRef.trim();

  // YouTube match: query param v=, short youtu.be/, embed/, or standalone 11-char ID
  const ytMatch =
    trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/))([a-zA-Z0-9_-]{11})/) ||
    (trimmed.length === 11 && /^[a-zA-Z0-9_-]{11}$/.test(trimmed) ? [null, trimmed] : null);

  if (ytMatch) {
    const videoId = ytMatch[1];
    return {
      type: "youtube" as const,
      videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
    };
  }

  // Direct video file
  if (trimmed.match(/\.(mp4|webm|ogg|mov)(\?|$)/i) || provider === "DIRECT") {
    return {
      type: "html5" as const,
      src: trimmed,
    };
  }

  // Fallback iframe for secure external embed providers
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return {
      type: "iframe" as const,
      src: trimmed,
    };
  }

  return null;
}

export default function LearningPlayerClient({
  data,
  initialDiscussions,
}: LearningPlayerClientProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "resources" | "quiz" | "qa">("overview");
  const [isCompleted, setIsCompleted] = useState(data.isCompleted);
  const [isPending, startTransition] = useTransition();
  const [discussions, setDiscussions] = useState<DiscussionQuestionItem[]>(initialDiscussions);
  const [replyInputOpen, setReplyInputOpen] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const videoSource = parseVideoSource(data.lesson.videoRef, data.lesson.videoProvider);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleToggleComplete = () => {
    startTransition(async () => {
      const res = await toggleLessonProgressAction(data.course.slug, data.lesson.id);
      if (res.success && res.isCompleted !== undefined) {
        setIsCompleted(res.isCompleted);
        showToast(
          res.isCompleted
            ? "Lesson marked as complete! Keep up the momentum!"
            : "Lesson marked as incomplete."
        );
      } else if (res.error) {
        showToast(res.error);
      }
    });
  };

  const handleCreateQuestion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await postDiscussionQuestionAction(
        data.course.slug,
        data.lesson.id,
        data.course.id,
        formData
      );
      if (res.success) {
        showToast("Your question was posted successfully!");
        form.reset();
        // Optimistic append
        const title = formData.get("title") as string;
        const body = formData.get("body") as string;
        setDiscussions((prev) => [
          {
            id: `temp_${Date.now()}`,
            courseId: data.course.id,
            lessonId: data.lesson.id,
            authorName: "You",
            authorRole: "STUDENT",
            title,
            body,
            isAnswered: false,
            createdAt: new Date().toISOString(),
            replies: [],
          },
          ...prev,
        ]);
      } else {
        showToast(res.error || "Failed to post question.");
      }
    });
  };

  const handleCreateReply = async (questionId: string, e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await postDiscussionReplyAction(
        data.course.slug,
        data.lesson.id,
        questionId,
        formData
      );
      if (res.success) {
        showToast("Reply posted!");
        const body = formData.get("body") as string;
        form.reset();
        setReplyInputOpen((prev) => ({ ...prev, [questionId]: false }));
        setDiscussions((prev) =>
          prev.map((q) => {
            if (q.id === questionId) {
              return {
                ...q,
                replies: [
                  ...q.replies,
                  {
                    id: `temp_rep_${Date.now()}`,
                    authorName: "You",
                    authorRole: "STUDENT",
                    body,
                    createdAt: new Date().toISOString(),
                  },
                ],
              };
            }
            return q;
          })
        );
      } else {
        showToast(res.error || "Failed to post reply.");
      }
    });
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl border border-amber-500/30 flex items-center gap-3 animate-fade-in">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Main Learning Stage */}
      <div className="flex-1 space-y-6">
        {/* Video Player Box */}
        <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-xl flex items-center justify-center">
          {videoSource ? (
            videoSource.type === "youtube" ? (
              <iframe
                src={videoSource.embedUrl}
                title={data.lesson.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : videoSource.type === "html5" ? (
              <video
                controls
                src={videoSource.src}
                className="w-full h-full object-contain"
                preload="metadata"
              >
                Your browser does not support the video tag.
              </video>
            ) : (
              <iframe
                src={videoSource.src}
                title={data.lesson.title}
                className="w-full h-full border-0"
                allowFullScreen
              />
            )
          ) : (
            <div className="text-center p-8 text-slate-400">
              <p className="text-sm">No video stream linked for this lesson.</p>
            </div>
          )}
        </div>

        {/* Action Bar (Mark complete & Navigation) */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center gap-3">
            <button
              onClick={handleToggleComplete}
              disabled={isPending}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all shadow-md ${
                isCompleted
                  ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30"
                  : "bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold hover:shadow-amber-500/20"
              }`}
            >
              {isCompleted ? (
                <>
                  <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Completed &bull; Click to Unmark</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Mark as Complete</span>
                </>
              )}
            </button>

            {data.lesson.isFree && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                Free Preview Lesson
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {data.prevLesson && (
              <Link
                href={`/learn/${data.course.slug}/${data.prevLesson.id}`}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition"
              >
                &larr; Previous Lesson
              </Link>
            )}
            {data.nextLesson && (
              <Link
                href={`/learn/${data.course.slug}/${data.nextLesson.id}`}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium shadow-md transition"
              >
                Next Lesson &rarr;
              </Link>
            )}
          </div>
        </div>

        {/* Tab Controls */}
        <div className="border-b border-slate-800 flex gap-2">
          <button
            onClick={() => setActiveTab("overview")}
            className={`pb-3 px-4 text-sm font-semibold border-b-2 transition ${
              activeTab === "overview"
                ? "border-amber-500 text-amber-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Overview &amp; Notes
          </button>
          <button
            onClick={() => setActiveTab("resources")}
            className={`pb-3 px-4 text-sm font-semibold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === "resources"
                ? "border-amber-500 text-amber-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Resources &amp; Downloads
            <span className="px-1.5 py-0.5 text-xs rounded-full bg-slate-800 text-slate-300">
              {data.materials.length}
            </span>
          </button>
          {data.quiz && (
            <button
              onClick={() => setActiveTab("quiz")}
              className={`pb-3 px-4 text-sm font-semibold border-b-2 transition flex items-center gap-1.5 ${
                activeTab === "quiz"
                  ? "border-amber-500 text-amber-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              Lesson Assessment
              <span className="px-1.5 py-0.5 text-xs rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                MCQ
              </span>
            </button>
          )}
          <button
            onClick={() => setActiveTab("qa")}
            className={`pb-3 px-4 text-sm font-semibold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === "qa"
                ? "border-amber-500 text-amber-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Q&amp;A Discussion
            <span className="px-1.5 py-0.5 text-xs rounded-full bg-indigo-500/20 text-indigo-300">
              {discussions.length}
            </span>
          </button>
        </div>

        {/* Tab Content Display */}
        <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 min-h-[300px]">
          {activeTab === "overview" && (
            <div className="prose prose-invert max-w-none space-y-4 text-slate-300 text-sm leading-relaxed whitespace-pre-line">
              {data.lesson.content}
            </div>
          )}

          {activeTab === "resources" && (
            <div className="space-y-4">
              <h4 className="text-base font-semibold text-white">Downloadable Learning Materials</h4>
              <p className="text-sm text-slate-400">
                These worksheets and audio files are curated by the course instructor to supplement your speaking practice.
              </p>
              <div className="grid gap-3 pt-2">
                {data.materials.map((mat: LearningMaterialItem) => (
                  <div
                    key={mat.id}
                    className="flex items-center justify-between p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-800 flex items-center justify-center font-bold text-xs uppercase">
                        {mat.fileType.includes("pdf") ? "PDF" : "MP3"}
                      </div>
                      <div>
                        <h5 className="text-sm font-semibold text-slate-200">{mat.title}</h5>
                        <p className="text-xs text-slate-500">
                          {mat.fileType} &bull; {(mat.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB
                        </p>
                      </div>
                    </div>
                    <a
                      href={mat.fileUrl}
                      download
                      className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-semibold border border-slate-700 transition inline-flex items-center gap-1.5"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Download
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "quiz" && data.quiz && (
            <div className="p-6 rounded-xl bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-950 border border-indigo-900/50 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-amber-400">Knowledge Checkpoint</span>
                  <h4 className="text-lg font-bold text-white mt-1">{data.quiz.title}</h4>
                  <p className="text-sm text-slate-400 mt-1">
                    Pass score: <strong className="text-emerald-400">{data.quiz.passScore}%</strong> &bull; Time limit: <strong className="text-slate-300">{data.quiz.timeLimitMin} minutes</strong>
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center font-bold">
                  MCQ
                </div>
              </div>

              <p className="text-sm text-slate-300">
                Test your mastery of this lesson&apos;s key concepts before moving on. All answers are evaluated with immediate feedback and detailed explanations.
              </p>

              <div className="pt-2">
                <Link
                  href={`/quizzes/${data.quiz.id}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition"
                >
                  <span>Launch Assessment Quiz</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </Link>
              </div>
            </div>
          )}

          {activeTab === "qa" && (
            <div className="space-y-6">
              {/* Question Form */}
              <form onSubmit={handleCreateQuestion} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                <h5 className="text-sm font-bold text-slate-200">Ask a Question About This Lesson</h5>
                <input
                  name="title"
                  type="text"
                  placeholder="Summarize your question (e.g. How to pronounce /θ/ in 'thought'?)"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm focus:border-amber-500 focus:outline-none"
                />
                <textarea
                  name="body"
                  rows={3}
                  placeholder="Provide details or paste the exact sentence you are struggling with..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm focus:border-amber-500 focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow transition"
                  >
                    Post Question
                  </button>
                </div>
              </form>

              {/* Discussions List */}
              <div className="space-y-4">
                {discussions.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-6">
                    No questions asked yet. Be the first to start a conversation!
                  </p>
                ) : (
                  discussions.map((q) => (
                    <div key={q.id} className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-slate-200">{q.authorName}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                            {q.authorRole}
                          </span>
                        </div>
                        {q.isAnswered && (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 font-medium">
                            <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Answered
                          </span>
                        )}
                      </div>

                      <h5 className="font-semibold text-slate-100 text-sm">{q.title}</h5>
                      <p className="text-xs text-slate-300 leading-relaxed">{q.body}</p>

                      {/* Replies */}
                      {q.replies.length > 0 && (
                        <div className="ml-4 pl-4 border-l-2 border-indigo-500/30 space-y-2 pt-1">
                          {q.replies.map((r) => (
                            <div key={r.id} className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-xs space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-amber-400">{r.authorName}</span>
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-300 font-mono">
                                  {r.authorRole}
                                </span>
                              </div>
                              <p className="text-slate-300">{r.body}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Reply Toggle */}
                      <div className="pt-1 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setReplyInputOpen((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                          className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                        >
                          {replyInputOpen[q.id] ? "Cancel" : "Reply to thread"}
                        </button>
                      </div>

                      {replyInputOpen[q.id] && (
                        <form onSubmit={(e) => handleCreateReply(q.id, e)} className="pt-2 flex gap-2">
                          <input
                            name="body"
                            type="text"
                            placeholder="Write your reply..."
                            required
                            className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
                          />
                          <button
                            type="submit"
                            disabled={isPending}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                          >
                            Send
                          </button>
                        </form>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Curriculum Sidebar */}
      <div className="w-full lg:w-80 space-y-4">
        {/* Course Progress Card */}
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Course Progress</span>
            <span className="font-bold text-amber-400">{data.completionPercentage}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-500"
              style={{ width: `${data.completionPercentage}%` }}
            />
          </div>
        </div>

        {/* Modules & Lessons Accordion */}
        <div className="rounded-2xl bg-slate-900/40 border border-slate-800 p-3 space-y-3">
          <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400 px-2 pt-1">
            Curriculum Outline
          </h4>

          <div className="space-y-3">
            {data.modules.map((mod) => (
              <div key={mod.id} className="rounded-xl bg-slate-950/40 border border-slate-800/80 overflow-hidden">
                <div className="p-3 bg-slate-900/60 font-semibold text-xs text-slate-300">
                  {mod.title}
                </div>
                <div className="divide-y divide-slate-800/50">
                  {mod.lessons.map((les) => {
                    const isCurrent = les.id === data.lesson.id;
                    return (
                      <Link
                        key={les.id}
                        href={`/learn/${data.course.slug}/${les.id}`}
                        className={`flex items-center justify-between p-3 text-xs transition group ${
                          isCurrent
                            ? "bg-amber-500/10 text-amber-400 border-l-2 border-amber-500"
                            : "hover:bg-slate-800/40 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 flex-1 pr-2">
                          {les.isCompleted ? (
                            <svg className="w-4 h-4 text-emerald-400 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                          ) : (
                            <div className={`w-3.5 h-3.5 rounded-full border shrink-0 ${isCurrent ? "border-amber-400 bg-amber-400/20" : "border-slate-600"}`} />
                          )}
                          <span className={`line-clamp-1 ${isCurrent ? "font-bold text-white" : ""}`}>
                            {les.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 text-[10px] text-slate-500">
                          {les.isFree && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                              Free
                            </span>
                          )}
                          <span>{Math.round(les.durationSec / 60)}m</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
