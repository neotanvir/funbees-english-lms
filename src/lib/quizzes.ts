import { prisma } from "@/lib/prisma";

export interface StudentQuizOption {
  id: string;
  text: string;
}

export interface StudentQuizQuestion {
  id: string;
  prompt: string;
  order: number;
  options: StudentQuizOption[];
}

export interface StudentQuizData {
  id: string;
  title: string;
  description: string;
  timeLimitMin: number;
  passScore: number;
  questions: StudentQuizQuestion[];
  latestAttempt?: {
    id: string;
    score: number;
    isPassed: boolean;
    submittedAt: Date | string;
  } | null;
}

export interface QuizSubmissionResult {
  attemptId: string;
  quizId: string;
  score: number;
  isPassed: boolean;
  passScore: number;
  totalQuestions: number;
  correctCount: number;
  feedback: {
    questionId: string;
    prompt: string;
    selectedOptionId: string;
    correctOptionId: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

// Demo fallback quiz repository
interface FullQuizDefinition {
  id: string;
  title: string;
  description: string;
  timeLimitMin: number;
  passScore: number;
  questions: {
    id: string;
    prompt: string;
    explanation: string;
    options: {
      id: string;
      text: string;
      isCorrect: boolean;
    }[];
  }[];
}

const FALLBACK_QUIZZES: Record<string, FullQuizDefinition> = {
  default: {
    id: "quiz_les_01",
    title: "Fluency & Conversation Patterns - Quick Mastery Assessment",
    description: "Evaluate your comprehension of the 3-step Thought-to-Speech framework and common pronunciation adjustments.",
    timeLimitMin: 15,
    passScore: 70,
    questions: [
      {
        id: "q1",
        prompt: "Which of the following is the most effective technique to overcome speaking hesitation?",
        explanation: "The Thought-to-Speech framework emphasizes chunking ideas into short 3-4 word phrases rather than mentally translating full complex sentences.",
        options: [
          { id: "opt_1a", text: "Mentally translating every Bengali sentence into English before uttering", isCorrect: false },
          { id: "opt_1b", text: "Practicing thought chunking in 3-4 word phrases with natural pauses", isCorrect: true },
          { id: "opt_1c", text: "Memorizing a dictionary of 10,000 words without speaking aloud", isCorrect: false },
          { id: "opt_1d", text: "Avoiding speaking until you have a native British or American accent", isCorrect: false },
        ],
      },
      {
        id: "q2",
        prompt: "When Bengali speakers pronounce words starting with /s/ followed by a consonant (e.g. 'school', 'station'), what is the common pronunciation trap to avoid?",
        explanation: "Many Bengali speakers inadvertently insert an intrusive /i/ or /e/ vowel before consonant clusters (e.g., saying 'ischool' instead of /skuːl/).",
        options: [
          { id: "opt_2a", text: "Inserting an intrusive vowel /i/ or /e/ before the cluster (e.g., 'ischool')", isCorrect: true },
          { id: "opt_2b", text: "Whispering the consonant too softly", isCorrect: false },
          { id: "opt_2c", text: "Elongating the vowel at the end of the word", isCorrect: false },
          { id: "opt_2d", text: "Switching to passive voice automatically", isCorrect: false },
        ],
      },
      {
        id: "q3",
        prompt: "Choose the correct sentence showcasing natural discourse markers in spoken English:",
        explanation: "'Well, frankly speaking...' acts as an authentic discourse marker setting conversational expectations naturally.",
        options: [
          { id: "opt_3a", text: "Well, frankly speaking, that approach might deliver better results for our team.", isCorrect: true },
          { id: "opt_3b", text: "Indeed nevertheless notwithstanding we did the job.", isCorrect: false },
          { id: "opt_3c", text: "Mane mane I think that is good.", isCorrect: false },
          { id: "opt_3d", text: "Wherefore thou art speaking kindly today.", isCorrect: false },
        ],
      },
      {
        id: "q4",
        prompt: "What does 'Connected Speech' in spoken English refer to?",
        explanation: "Connected speech refers to how sounds link, blend, or assimilate when words are spoken continuously in natural sentences.",
        options: [
          { id: "opt_4a", text: "Speaking only when connected to high-speed internet", isCorrect: false },
          { id: "opt_4b", text: "How words link and elide smoothly in natural spoken flow", isCorrect: true },
          { id: "opt_4c", text: "Pronouncing every single syllable with equal heavy stress", isCorrect: false },
          { id: "opt_4d", text: "Using conjunctions at the beginning of every single clause", isCorrect: false },
        ],
      },
    ],
  },
};

// Memory store for offline test attempts
const memoryAttemptsStore = new Map<string, QuizSubmissionResult>();

export async function getQuizForStudent(quizId: string, userId?: string): Promise<StudentQuizData | null> {
  let fullQuiz: FullQuizDefinition | null = null;

  try {
    const dbQuiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          orderBy: { order: "asc" },
          include: {
            options: true,
          },
        },
      },
    });

    if (dbQuiz && dbQuiz.questions.length > 0) {
      fullQuiz = {
        id: dbQuiz.id,
        title: dbQuiz.title,
        description: dbQuiz.description || "",
        timeLimitMin: dbQuiz.timeLimitMin,
        passScore: dbQuiz.passScore,
        questions: dbQuiz.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          explanation: q.explanation || "",
          options: q.options.map((opt) => ({
            id: opt.id,
            text: opt.text,
            isCorrect: opt.isCorrect,
          })),
        })),
      };
    }
  } catch {
    // Offline resilience
  }

  if (!fullQuiz) {
    fullQuiz = FALLBACK_QUIZZES[quizId] || FALLBACK_QUIZZES.default;
  }

  // Sanitize quiz questions: STRIP isCorrect SO IT IS NOT VISIBLE TO CLIENT
  const sanitizedQuestions: StudentQuizQuestion[] = fullQuiz.questions.map((q, idx) => ({
    id: q.id,
    prompt: q.prompt,
    order: idx + 1,
    options: q.options.map((opt) => ({
      id: opt.id,
      text: opt.text,
    })),
  }));

  let latestAttempt: StudentQuizData["latestAttempt"] = null;
  if (userId) {
    try {
      const dbAttempt = await prisma.quizAttempt.findFirst({
        where: { quizId: fullQuiz.id, userId },
        orderBy: { submittedAt: "desc" },
      });
      if (dbAttempt) {
        latestAttempt = {
          id: dbAttempt.id,
          score: dbAttempt.score,
          isPassed: dbAttempt.isPassed,
          submittedAt: dbAttempt.submittedAt || dbAttempt.startedAt,
        };
      }
    } catch {
      const stored = memoryAttemptsStore.get(`${userId}:${quizId}`);
      if (stored) {
        latestAttempt = {
          id: stored.attemptId,
          score: stored.score,
          isPassed: stored.isPassed,
          submittedAt: new Date().toISOString(),
        };
      }
    }
  }

  return {
    id: fullQuiz.id,
    title: fullQuiz.title,
    description: fullQuiz.description,
    timeLimitMin: fullQuiz.timeLimitMin,
    passScore: fullQuiz.passScore,
    questions: sanitizedQuestions,
    latestAttempt,
  };
}

export async function submitQuizAttempt(
  quizId: string,
  userId: string,
  answers: Record<string, string>
): Promise<QuizSubmissionResult> {
  let fullQuiz: FullQuizDefinition | null = null;

  try {
    const dbQuiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          orderBy: { order: "asc" },
          include: { options: true },
        },
      },
    });

    if (dbQuiz && dbQuiz.questions.length > 0) {
      fullQuiz = {
        id: dbQuiz.id,
        title: dbQuiz.title,
        description: dbQuiz.description || "",
        timeLimitMin: dbQuiz.timeLimitMin,
        passScore: dbQuiz.passScore,
        questions: dbQuiz.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          explanation: q.explanation || "",
          options: q.options.map((opt) => ({
            id: opt.id,
            text: opt.text,
            isCorrect: opt.isCorrect,
          })),
        })),
      };
    }
  } catch {
    // Offline resilience
  }

  if (!fullQuiz) {
    fullQuiz = FALLBACK_QUIZZES[quizId] || FALLBACK_QUIZZES.default;
  }

  let correctCount = 0;
  const feedback = fullQuiz.questions.map((q) => {
    const selectedOptionId = answers[q.id] || "";
    const correctOption = q.options.find((opt) => opt.isCorrect);
    const isCorrect = Boolean(correctOption && correctOption.id === selectedOptionId);

    if (isCorrect) {
      correctCount += 1;
    }

    return {
      questionId: q.id,
      prompt: q.prompt,
      selectedOptionId,
      correctOptionId: correctOption?.id || "",
      isCorrect,
      explanation: q.explanation,
    };
  });

  const totalQuestions = fullQuiz.questions.length;
  const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const isPassed = score >= fullQuiz.passScore;
  const attemptId = `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const result: QuizSubmissionResult = {
    attemptId,
    quizId: fullQuiz.id,
    score,
    isPassed,
    passScore: fullQuiz.passScore,
    totalQuestions,
    correctCount,
    feedback,
  };

  // Try DB persistence
  try {
    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: fullQuiz.id,
        userId,
        score,
        isPassed,
        submittedAt: new Date(),
        answers: {
          create: feedback
            .filter((f) => f.selectedOptionId)
            .map((f) => ({
              questionId: f.questionId,
              selectedOptionId: f.selectedOptionId,
            })),
        },
      },
    });
    result.attemptId = attempt.id;
  } catch {
    // Save to memory store for offline testing
    memoryAttemptsStore.set(`${userId}:${quizId}`, result);
  }

  return result;
}
