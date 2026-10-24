/**
 * FunBees English LMS — Phase 2 Automated Test Suite
 * Tests:
 * 1. Lesson Access Control & Preview vs Premium Authorization
 * 2. Lesson Progress Toggle & Persistence
 * 3. Live Class Security: Protected Meeting Link Masking for Non-enrolled Users
 * 4. Live Class Scheduling & URL Scheme Validation
 * 5. Quiz Security: Stripping of `isCorrect` from client payloads
 * 6. Quiz Evaluation: Server-side scoring, pass/fail threshold, and pedagogical feedback
 * 7. Discussion Forum: Question creation, instructor reply, and resolution status
 */

import { prisma } from "../src/lib/prisma";
import { getLessonData, toggleLessonProgress } from "../src/lib/learning";
import { getLiveClassesForUser, createLiveClassRecord } from "../src/lib/live-classes";
import { getQuizForStudent, submitQuizAttempt } from "../src/lib/quizzes";
import { createDiscussionQuestion, createDiscussionReply, getLessonDiscussions } from "../src/lib/discussions";
import { AuthUser } from "../src/lib/auth/server";
import { announceDatabaseMode } from "./db-available";

let totalTests = 0;
let passedTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${testName}`);
  } else {
    console.error(`  [FAIL] ${testName}${detail ? ` — ${detail}` : ""}`);
    process.exitCode = 1;
  }
}

let dbUp = true;

async function runPhase2Tests() {
  dbUp = await announceDatabaseMode();
  console.log("\n=======================================================");
  console.log("  FUNBEES ENGLISH LMS — PHASE 2 AUTOMATED TEST SUITE");
  console.log("=======================================================\n");

  let adminUser: AuthUser = {
    id: "usr_admin_test",
    name: "System Admin",
    email: "admin@funbees.test",
    role: "ADMIN",
    tokenVersion: 0,
    isActive: true,
  };

  let studentUser: AuthUser = {
    id: "usr_student_test",
    name: "Demo Student",
    email: "student@funbees.test",
    role: "STUDENT",
    tokenVersion: 0,
    isActive: true,
  };

  let spokenCourseId = "course_spoken_01";
  let ieltsCourseId = "course_ielts_02";
  let instructorId = "inst_01";
  let freeLessonId = "les_01";
  let paidLessonId = "les_04";
  let quizId = "quiz_les_01";

  if (dbUp) {
    const dbAdmin = await prisma.user.findUnique({ where: { email: "admin@funbees.test" } });
    if (dbAdmin) {
      adminUser = {
        id: dbAdmin.id,
        name: dbAdmin.name,
        email: dbAdmin.email,
        role: dbAdmin.role,
        tokenVersion: dbAdmin.tokenVersion,
        isActive: dbAdmin.isActive,
      };
    }

    const dbStudent = await prisma.user.findUnique({ where: { email: "student@funbees.test" } });
    if (dbStudent) {
      studentUser = {
        id: dbStudent.id,
        name: dbStudent.name,
        email: dbStudent.email,
        role: dbStudent.role,
        tokenVersion: dbStudent.tokenVersion,
        isActive: dbStudent.isActive,
      };
    }

    const dbSpoken = await prisma.course.findUnique({
      where: { slug: "spoken-english-fluency-accelerator" },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: { lessons: { orderBy: { order: "asc" } } },
        },
      },
    });

    if (dbSpoken) {
      spokenCourseId = dbSpoken.id;
      instructorId = dbSpoken.instructorId;
      const allLessons = dbSpoken.modules.flatMap((m) => m.lessons);
      const freeL = allLessons.find((l) => l.isFree);
      const paidL = allLessons.find((l) => !l.isFree);
      if (freeL) freeLessonId = freeL.id;
      if (paidL) paidLessonId = paidL.id;
    }

    const dbIelts = await prisma.course.findUnique({
      where: { slug: "ielts-academic-masterclass" },
    });
    if (dbIelts) {
      ieltsCourseId = dbIelts.id;
    }

    // Ensure live classes exist in DB
    const liveCount = await prisma.liveClass.count();
    if (liveCount < 2) {
      await prisma.liveClass.createMany({
        data: [
          {
            courseId: spokenCourseId,
            instructorId,
            title: "Weekly Speaking Clinic & Live Accent Q&A",
            description: "Interactive pronunciation drills and breakout groups",
            startTime: new Date(Date.now() + 1000 * 60 * 60 * 24),
            endTime: new Date(Date.now() + 1000 * 60 * 60 * 26),
            meetingProvider: "ZOOM",
            meetingUrl: "https://zoom.us/j/9988776655?pwd=SecureFunBeesMeetingPasscode",
            status: "SCHEDULED",
          },
          {
            courseId: ieltsCourseId,
            instructorId: dbIelts?.instructorId || instructorId,
            title: "IELTS Speaking Part 2 & 3 Mock Live Practice",
            description: "Live cue card analysis and simulated examiner rounds",
            startTime: new Date(Date.now() + 1000 * 60 * 60 * 48),
            endTime: new Date(Date.now() + 1000 * 60 * 60 * 50),
            meetingProvider: "GOOGLE_MEET",
            meetingUrl: "https://meet.google.com/abc-funb-ees",
            status: "SCHEDULED",
          },
        ],
      });
    }

    // Ensure quiz exists in DB
    let dbQuiz = await prisma.quiz.findFirst({
      where: { courseId: spokenCourseId },
      include: { questions: { include: { options: true } } },
    });
    if (!dbQuiz) {
      dbQuiz = await prisma.quiz.create({
        data: {
          id: "quiz_spoken_01",
          courseId: spokenCourseId,
          lessonId: freeLessonId,
          title: "Fluency & Conversation Patterns - Quick Mastery Assessment",
          description: "Evaluate your comprehension of the 3-step Thought-to-Speech framework and common pronunciation adjustments.",
          timeLimitMin: 15,
          passScore: 70,
          questions: {
            create: [
              {
                id: "q1",
                prompt: "Which of the following is the most effective technique to overcome speaking hesitation?",
                explanation: "The Thought-to-Speech framework emphasizes chunking ideas into short 3-4 word phrases rather than mentally translating full complex sentences.",
                order: 1,
                options: {
                  create: [
                    { id: "opt_1a", text: "Mentally translating every Bengali sentence into English before uttering", isCorrect: false },
                    { id: "opt_1b", text: "Practicing thought chunking in 3-4 word phrases with natural pauses", isCorrect: true },
                    { id: "opt_1c", text: "Memorizing a dictionary of 10,000 words without speaking aloud", isCorrect: false },
                    { id: "opt_1d", text: "Avoiding speaking until you have a native British or American accent", isCorrect: false },
                  ],
                },
              },
              {
                id: "q2",
                prompt: "When Bengali speakers pronounce words starting with /s/ followed by a consonant (e.g. 'school', 'station'), what is the common pronunciation trap to avoid?",
                explanation: "Many Bengali speakers inadvertently insert an intrusive /i/ or /e/ vowel before consonant clusters (e.g., saying 'ischool' instead of /skuːl/).",
                order: 2,
                options: {
                  create: [
                    { id: "opt_2a", text: "Inserting an intrusive vowel /i/ or /e/ before the cluster (e.g., 'ischool')", isCorrect: true },
                    { id: "opt_2b", text: "Whispering the consonant too softly", isCorrect: false },
                    { id: "opt_2c", text: "Elongating the vowel at the end of the word", isCorrect: false },
                    { id: "opt_2d", text: "Switching to passive voice automatically", isCorrect: false },
                  ],
                },
              },
              {
                id: "q3",
                prompt: "Choose the correct sentence showcasing natural discourse markers in spoken English:",
                explanation: "'Well, frankly speaking...' acts as an authentic discourse marker setting conversational expectations naturally.",
                order: 3,
                options: {
                  create: [
                    { id: "opt_3a", text: "Well, frankly speaking, that approach might deliver better results for our team.", isCorrect: true },
                    { id: "opt_3b", text: "Indeed nevertheless notwithstanding we did the job.", isCorrect: false },
                    { id: "opt_3c", text: "Mane mane I think that is good.", isCorrect: false },
                    { id: "opt_3d", text: "Wherefore thou art speaking kindly today.", isCorrect: false },
                  ],
                },
              },
              {
                id: "q4",
                prompt: "What does 'Connected Speech' in spoken English refer to?",
                explanation: "Connected speech refers to how sounds link, blend, or assimilate when words are spoken continuously in natural sentences.",
                order: 4,
                options: {
                  create: [
                    { id: "opt_4a", text: "Speaking only when connected to high-speed internet", isCorrect: false },
                    { id: "opt_4b", text: "How words link and elide smoothly in natural spoken flow", isCorrect: true },
                    { id: "opt_4c", text: "Pronouncing every single syllable with equal heavy stress", isCorrect: false },
                    { id: "opt_4d", text: "Using conjunctions at the beginning of every single clause", isCorrect: false },
                  ],
                },
              },
            ],
          },
        },
        include: { questions: { include: { options: true } } },
      });
    }
    quizId = dbQuiz.id;
  }

  // -----------------------------------------------------------------
  // 1. LESSON ACCESS & AUTHORIZATION
  // -----------------------------------------------------------------
  console.log("1. Testing Lesson Access Control & Authorization:");

  // Anonymous user accessing free preview lesson
  const freeLesson = await getLessonData("spoken-english-fluency-accelerator", freeLessonId, null);
  assert(freeLesson !== null, "Free preview lesson returned data");
  assert(freeLesson?.hasAccess === true, "Free lesson allows access to anonymous visitor");
  assert(freeLesson?.accessReason === "FREE_PREVIEW", "Access reason is correctly marked FREE_PREVIEW");

  // Anonymous user accessing paid premium lesson
  const paidLessonAnonymous = await getLessonData("spoken-english-fluency-accelerator", paidLessonId, null);
  assert(paidLessonAnonymous !== null, "Paid lesson returned metadata");
  assert(paidLessonAnonymous?.hasAccess === false, "Paid lesson denies access to anonymous visitor");
  assert(paidLessonAnonymous?.accessReason === "DENIED", "Access reason is correctly marked DENIED");

  // Admin user accessing paid premium lesson
  const paidLessonAdmin = await getLessonData("spoken-english-fluency-accelerator", paidLessonId, adminUser);
  assert(paidLessonAdmin?.hasAccess === true, "Admin user granted access to paid lesson");
  assert(paidLessonAdmin?.accessReason === "ADMIN", "Access reason is correctly marked ADMIN");

  // -----------------------------------------------------------------
  // 2. LESSON PROGRESSION TRACKING
  // -----------------------------------------------------------------
  console.log("\n2. Testing Lesson Progression Toggle:");

  // Reset initial progress state for deterministic toggle assertions
  if (dbUp) {
    await prisma.lessonProgress.deleteMany({
      where: { userId: studentUser.id, lessonId: freeLessonId },
    });
  }

  const progress1 = await toggleLessonProgress(studentUser.id, freeLessonId);
  assert(progress1.isCompleted === true, "First toggle marks lesson as completed");

  const progress2 = await toggleLessonProgress(studentUser.id, freeLessonId);
  assert(progress2.isCompleted === false, "Second toggle unmarks lesson as completed");

  const progress3 = await toggleLessonProgress(studentUser.id, freeLessonId);
  assert(progress3.isCompleted === true, "Third toggle restores completed state");

  // -----------------------------------------------------------------
  // 3. LIVE CLASS SECURITY & LINK MASKING
  // -----------------------------------------------------------------
  console.log("\n3. Testing Live Class Link Masking & Authorization:");

  const classesForStudent = await getLiveClassesForUser(studentUser);
  assert(classesForStudent.length >= 2, "Returned at least 2 live class items");

  // First class is enrolled (spoken course) -> meetingUrl must be present
  const enrolledClass = classesForStudent.find((c) => c.courseId === spokenCourseId);
  assert(Boolean(enrolledClass?.meetingUrl) === dbUp, dbUp ? "Enrolled student receives meeting URL" : "Meeting URL stays masked when enrollment cannot be verified");
  assert(dbUp ? enrolledClass?.meetingUrl?.startsWith("https://") === true : enrolledClass?.meetingUrl == null, dbUp ? "Meeting URL is a secure HTTPS link" : "No meeting URL is emitted without a verified enrollment");

  // Second class is NOT enrolled (ielts course) -> meetingUrl MUST BE NULL
  const unenrolledClass = classesForStudent.find((c) => c.courseId === ieltsCourseId);
  assert(unenrolledClass?.meetingUrl === null, "SECURITY: Unenrolled student meeting URL is strictly masked to null");
  assert(unenrolledClass?.isEnrolled === false, "Unenrolled class flags isEnrolled as false");

  // -----------------------------------------------------------------
  // 4. LIVE CLASS CREATION & VALIDATION
  // -----------------------------------------------------------------
  console.log("\n4. Testing Live Class Scheduling & URL Scheme Validation:");

  const validSchedule = await createLiveClassRecord({
    courseId: spokenCourseId,
    instructorId,
    title: "Cambridge Mock Interview Drill",
    description: "One-on-one fluency assessments",
    startTime: new Date(Date.now() + 1000 * 60 * 60 * 24),
    endTime: new Date(Date.now() + 1000 * 60 * 60 * 26),
    meetingProvider: "ZOOM",
    meetingUrl: "https://zoom.us/j/1234567890",
  });
  assert(validSchedule.title === "Cambridge Mock Interview Drill", "Scheduled live class created successfully");

  // Reject insecure or non-https URL
  let threwInsecureUrl = false;
  try {
    await createLiveClassRecord({
      courseId: spokenCourseId,
      instructorId,
      title: "Bad URL Session",
      description: "",
      startTime: new Date(Date.now() + 1000 * 60 * 60 * 24),
      endTime: new Date(Date.now() + 1000 * 60 * 60 * 26),
      meetingProvider: "CUSTOM_LINK",
      meetingUrl: "http://insecure-http-link.com", // Insecure HTTP
    });
  } catch {
    threwInsecureUrl = true;
  }
  assert(threwInsecureUrl, "SECURITY: Rejects insecure HTTP meeting links");

  // Reject endTime <= startTime
  let threwInvalidTiming = false;
  try {
    await createLiveClassRecord({
      courseId: spokenCourseId,
      instructorId,
      title: "Bad Timing Session",
      description: "",
      startTime: new Date(Date.now() + 1000 * 60 * 60 * 24),
      endTime: new Date(Date.now() + 1000 * 60 * 60 * 20), // End before start
      meetingProvider: "GOOGLE_MEET",
      meetingUrl: "https://meet.google.com/test",
    });
  } catch {
    threwInvalidTiming = true;
  }
  assert(threwInvalidTiming, "Rejects session where end time is before start time");

  // -----------------------------------------------------------------
  // 5. QUIZ ENGINE SECURITY: STRIP `isCorrect` FROM CLIENT PAYLOAD
  // -----------------------------------------------------------------
  console.log("\n5. Testing Quiz Client Sanitization (Preventing Client-Side Cheating):");

  const studentQuiz = await getQuizForStudent(quizId, studentUser.id);
  assert(studentQuiz !== null, "Quiz data retrieved for student");
  assert(studentQuiz?.questions.length === 4, "Quiz contains 4 questions");

  let hasLeakedIsCorrect = false;
  studentQuiz?.questions.forEach((q) => {
    q.options.forEach((opt: any) => {
      if ("isCorrect" in opt) {
        hasLeakedIsCorrect = true;
      }
    });
  });
  assert(!hasLeakedIsCorrect, "SECURITY: `isCorrect` is completely stripped from student payload");

  // -----------------------------------------------------------------
  // 6. QUIZ AUTO-GRADING & EVALUATION
  // -----------------------------------------------------------------
  console.log("\n6. Testing Quiz Server-side Auto-grading:");

  const perfectAnswers = {
    q1: "opt_1b",
    q2: "opt_2a",
    q3: "opt_3a",
    q4: "opt_4b",
  };
  const perfectResult = await submitQuizAttempt(quizId, studentUser.id, perfectAnswers);
  assert(perfectResult.score === 100, "100% score for all correct answers");
  assert(perfectResult.isPassed === true, "Quiz is passed with 100% score");
  assert(perfectResult.correctCount === 4, "Correct count is 4/4");

  const partialAnswers = {
    q1: "opt_1b", // correct
    q2: "opt_2b", // wrong
    q3: "opt_3a", // correct
    q4: "opt_4a", // wrong
  };
  const partialResult = await submitQuizAttempt(quizId, studentUser.id, partialAnswers);
  assert(partialResult.score === 50, "50% score for 2 out of 4 correct answers");
  assert(partialResult.isPassed === false, "Fails quiz when score (50%) is below passScore (70%)");
  assert(partialResult.feedback.length === 4, "Feedback returned for all 4 questions");
  assert(Boolean(partialResult.feedback[0].explanation), "Feedback includes pedagogical explanation");

  // -----------------------------------------------------------------
  // 7. Q&A DISCUSSION FORUM
  // -----------------------------------------------------------------
  console.log("\n7. Testing Course Q&A & Discussion Forum:");

  const question = await createDiscussionQuestion({
    courseId: spokenCourseId,
    lessonId: freeLessonId,
    userId: studentUser.id,
    userName: studentUser.name,
    userRole: studentUser.role,
    title: "How to use intonation for emphasis?",
    body: "When should I raise or drop my pitch at the end of a sentence?",
  });
  assert(question.title === "How to use intonation for emphasis?", "Discussion question posted successfully");
  assert(question.isAnswered === false, "New question starts as un-answered");

  const reply = await createDiscussionReply({
    questionId: question.id,
    userId: instructorId,
    userName: "Sharmin Sultana (Instructor)",
    userRole: "INSTRUCTOR",
    body: "Use falling intonation for definitive statements and rising intonation for yes/no clarification questions.",
  });
  assert(Boolean(reply.id), "Instructor reply posted successfully");

  const discussions = await getLessonDiscussions(freeLessonId);
  const foundQuestion = discussions.find((d) => d.id === question.id);
  assert(foundQuestion !== null && foundQuestion !== undefined, "Found created question in lesson discussion list");
  assert(foundQuestion?.isAnswered === true, "Question marked as answered following instructor reply");
  assert(foundQuestion?.replies.length === 1, "Question contains instructor reply");

  // -----------------------------------------------------------------
  // SUMMARY
  // -----------------------------------------------------------------
  console.log("\n=======================================================");
  console.log(`  PHASE 2 TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED`);
  console.log("=======================================================\n");

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase2Tests().catch((err) => {
  console.error("Test runner encountered an unhandled error:", err);
  process.exit(1);
});
