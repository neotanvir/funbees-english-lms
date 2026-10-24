"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { StudentQuizData, QuizSubmissionResult } from "@/lib/quizzes";
import { submitQuizAction } from "@/app/quizzes/[quizId]/actions";

interface QuizClientProps {
  quiz: StudentQuizData;
  isAuthenticated?: boolean;
}

export default function QuizClient({ quiz, isAuthenticated = true }: QuizClientProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizSubmissionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSelectOption = (questionId: string, optionId: string) => {
    if (result) return; // Prevent changing after submission
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const answeredCount = Object.keys(selectedAnswers).length;
  const totalQuestions = quiz.questions.length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (answeredCount === 0) {
      setErrorMessage("Please answer at least one question before submitting.");
      return;
    }

    setErrorMessage(null);
    startTransition(async () => {
      const res = await submitQuizAction(quiz.id, selectedAnswers);
      if (res.success && res.result) {
        setResult(res.result);
      } else {
        setErrorMessage(res.error || "Failed to submit assessment.");
      }
    });
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header Card */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs uppercase tracking-wider font-bold text-amber-400">
            Interactive English Assessment
          </span>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span>Pass Threshold: <strong className="text-emerald-400">{quiz.passScore}%</strong></span>
            <span>&bull;</span>
            <span>Time Allowed: <strong className="text-slate-300">{quiz.timeLimitMin} min</strong></span>
          </div>
        </div>

        <h1 className="text-2xl font-extrabold text-white tracking-tight">{quiz.title}</h1>
        {quiz.description && (
          <p className="text-sm text-slate-300 leading-relaxed">{quiz.description}</p>
        )}

        {/* Progress Bar */}
        {!result && (
          <div className="pt-2 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Answered: {answeredCount} of {totalQuestions} questions</span>
              <span>{Math.round((answeredCount / (totalQuestions || 1)) * 100)}% Complete</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${(answeredCount / (totalQuestions || 1)) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-3">
          <svg className="w-5 h-5 shrink-0 text-rose-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Result Score Banner */}
      {result && (
        <div
          className={`p-6 rounded-2xl border shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6 ${
            result.isPassed
              ? "bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border-emerald-500/40"
              : "bg-gradient-to-br from-rose-950/40 via-slate-900 to-slate-950 border-rose-500/40"
          }`}
        >
          <div className="space-y-1 text-center sm:text-left">
            <span
              className={`text-xs uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-full inline-block ${
                result.isPassed
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                  : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
              }`}
            >
              {result.isPassed ? "PASSED WITH DISTINCTION" : "NEEDS PRACTICE"}
            </span>
            <h2 className="text-2xl font-bold text-white">
              {result.isPassed
                ? "Congratulations! Outstanding Fluency Comprehension!"
                : "Good attempt! Review the explanations below and retake."}
            </h2>
            <p className="text-xs text-slate-400">
              You scored {result.correctCount} out of {result.totalQuestions} questions correctly.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-center px-4 py-2 rounded-xl bg-slate-900/80 border border-slate-700">
              <span className="text-3xl font-extrabold text-amber-400">{result.score}%</span>
              <span className="block text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                Your Score
              </span>
            </div>
            <button
              onClick={handleRetake}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-600 transition"
            >
              Retake Quiz
            </button>
          </div>
        </div>
      )}

      {/* Questions Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {quiz.questions.map((q, idx) => {
          const selectedOption = selectedAnswers[q.id];
          const feedback = result?.feedback.find((f) => f.questionId === q.id);

          return (
            <div
              key={q.id}
              className={`p-6 rounded-2xl bg-slate-900/60 border transition ${
                feedback
                  ? feedback.isCorrect
                    ? "border-emerald-500/50 bg-emerald-950/10"
                    : "border-rose-500/50 bg-rose-950/10"
                  : "border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30 font-bold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <h3 className="text-base font-semibold text-white leading-snug">{q.prompt}</h3>
                </div>

                {feedback && (
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${
                      feedback.isCorrect
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-rose-500/20 text-rose-300"
                    }`}
                  >
                    {feedback.isCorrect ? "+1 Correct" : "0 Incorrect"}
                  </span>
                )}
              </div>

              {/* Options */}
              <div className="space-y-2.5 pl-10">
                {q.options.map((opt) => {
                  const isChecked = selectedOption === opt.id;
                  let optionClass =
                    "p-3.5 rounded-xl border text-sm font-medium transition cursor-pointer flex items-center justify-between ";

                  if (feedback) {
                    if (opt.id === feedback.correctOptionId) {
                      optionClass += "bg-emerald-900/30 border-emerald-500 text-emerald-200 font-semibold";
                    } else if (isChecked && !feedback.isCorrect) {
                      optionClass += "bg-rose-900/30 border-rose-500 text-rose-200 line-through";
                    } else {
                      optionClass += "bg-slate-950/40 border-slate-800 text-slate-500 opacity-60";
                    }
                  } else {
                    if (isChecked) {
                      optionClass += "bg-amber-500/10 border-amber-500 text-white font-semibold";
                    } else {
                      optionClass += "bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900";
                    }
                  }

                  return (
                    <div
                      key={opt.id}
                      onClick={() => handleSelectOption(q.id, opt.id)}
                      className={optionClass}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] ${
                            isChecked
                              ? "border-amber-400 bg-amber-400 text-slate-950"
                              : "border-slate-600 bg-transparent"
                          }`}
                        >
                          {isChecked && "✓"}
                        </div>
                        <span>{opt.text}</span>
                      </div>

                      {feedback && opt.id === feedback.correctOptionId && (
                        <span className="text-xs text-emerald-400 font-bold shrink-0">Correct Answer</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Detailed Explanation */}
              {feedback && feedback.explanation && (
                <div className="mt-4 ml-10 p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                  <span className="font-bold text-amber-400 uppercase tracking-wider text-[10px]">
                    Pedagogical Explanation:
                  </span>
                  <p className="text-slate-300 leading-relaxed">{feedback.explanation}</p>
                </div>
              )}
            </div>
          );
        })}

        {/* Submit Actions */}
        {!result && (
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <Link
              href="/courses"
              className="text-xs text-slate-400 hover:text-slate-200 underline"
            >
              &larr; Exit Assessment
            </Link>

            <button
              type="submit"
              disabled={isPending || answeredCount === 0}
              className="px-8 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm shadow-xl shadow-amber-500/20 transition flex items-center gap-2"
            >
              {isPending ? (
                <>
                  <span className="h-4 w-4 rounded-full border-2 border-slate-950 border-t-transparent animate-spin" />
                  <span>Evaluating Answers...</span>
                </>
              ) : (
                <>
                  <span>Submit Assessment</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                </>
              )}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
