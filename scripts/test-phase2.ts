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

  const mockAdminUser: AuthUser = {
    id: "usr_admin_test",
    name: "System Admin",
    email: "admin@funbees.test",
    role: "ADMIN",
    tokenVersion: 0,
    isActive: true,
  };

  const mockStudentUser: AuthUser = {
    id: "usr_student_test",
    name: "Rifat Hasan",
    email: "rifat@funbees.test",
    role: "STUDENT",
    tokenVersion: 0,
    isActive: true,
  };

  // -----------------------------------------------------------------
  // 1. LESSON ACCESS & AUTHORIZATION
  // -----------------------------------------------------------------
  console.log("1. Testing Lesson Access Control & Authorization:");

  // Anonymous user accessing free preview lesson (les_01)
  const freeLesson = await getLessonData("spoken-english-fluency-accelerator", "les_01", null);
  assert(freeLesson !== null, "Free preview lesson returned data");
  assert(freeLesson?.hasAccess === true, "Free lesson allows access to anonymous visitor");
  assert(freeLesson?.accessReason === "FREE_PREVIEW", "Access reason is correctly marked FREE_PREVIEW");

  // Anonymous user accessing paid premium lesson (les_04)
  const paidLessonAnonymous = await getLessonData("spoken-english-fluency-accelerator", "les_04", null);
  assert(paidLessonAnonymous !== null, "Paid lesson returned metadata");
  assert(paidLessonAnonymous?.hasAccess === false, "Paid lesson denies access to anonymous visitor");
  assert(paidLessonAnonymous?.accessReason === "DENIED", "Access reason is correctly marked DENIED");

  // Admin user accessing paid premium lesson
  const paidLessonAdmin = await getLessonData("spoken-english-fluency-accelerator", "les_04", mockAdminUser);
  assert(paidLessonAdmin?.hasAccess === true, "Admin user granted access to paid lesson");
  assert(paidLessonAdmin?.accessReason === "ADMIN", "Access reason is correctly marked ADMIN");

  // -----------------------------------------------------------------
  // 2. LESSON PROGRESSION TRACKING
  // -----------------------------------------------------------------
  console.log("\n2. Testing Lesson Progression Toggle:");

  const progress1 = await toggleLessonProgress(mockStudentUser.id, "les_01");
  assert(progress1.isCompleted === true, "First toggle marks lesson as completed");

  const progress2 = await toggleLessonProgress(mockStudentUser.id, "les_01");
  assert(progress2.isCompleted === false, "Second toggle unmarks lesson as completed");

  const progress3 = await toggleLessonProgress(mockStudentUser.id, "les_01");
  assert(progress3.isCompleted === true, "Third toggle restores completed state");

  // -----------------------------------------------------------------
  // 3. LIVE CLASS SECURITY & LINK MASKING
  // -----------------------------------------------------------------
  console.log("\n3. Testing Live Class Link Masking & Authorization:");

  const classesForStudent = await getLiveClassesForUser(mockStudentUser);
  assert(classesForStudent.length >= 2, "Returned at least 2 live class items");

  // First class is enrolled (course_spoken_01) -> meetingUrl must be present
  const enrolledClass = classesForStudent.find((c) => c.courseId === "course_spoken_01");
  assert(Boolean(enrolledClass?.meetingUrl) === dbUp, dbUp ? "Enrolled student receives meeting URL" : "Meeting URL stays masked when enrollment cannot be verified");
  assert(dbUp ? enrolledClass?.meetingUrl?.startsWith("https://") === true : enrolledClass?.meetingUrl == null, dbUp ? "Meeting URL is a secure HTTPS link" : "No meeting URL is emitted without a verified enrollment");

  // Second class is NOT enrolled (course_ielts_02) -> meetingUrl MUST BE NULL
  const unenrolledClass = classesForStudent.find((c) => c.courseId === "course_ielts_02");
  assert(unenrolledClass?.meetingUrl === null, "SECURITY: Unenrolled student meeting URL is strictly masked to null");
  assert(unenrolledClass?.isEnrolled === false, "Unenrolled class flags isEnrolled as false");

  // -----------------------------------------------------------------
  // 4. LIVE CLASS CREATION & VALIDATION
  // -----------------------------------------------------------------
  console.log("\n4. Testing Live Class Scheduling & URL Scheme Validation:");

  const validSchedule = await createLiveClassRecord({
    courseId: "course_spoken_01",
    instructorId: "inst_01",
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
      courseId: "course_spoken_01",
      instructorId: "inst_01",
      title: "Bad URL Session",
      description: "",
      startTime: new Date(Date.now() + 1000 * 60 * 60 * 24),
      endTime: new Date(Date.now() + 1000 * 60 * 60 * 26),
      meetingProvider: "CUSTOM_LINK",
      meetingUrl: "http://insecure-http-link.com", // Insecure HTTP
    });
  } catch (err: unknown) {
    threwInsecureUrl = true;
  }
  assert(threwInsecureUrl, "SECURITY: Rejects insecure HTTP meeting links");

  // Reject endTime <= startTime
  let threwInvalidTiming = false;
  try {
    await createLiveClassRecord({
      courseId: "course_spoken_01",
      instructorId: "inst_01",
      title: "Bad Timing Session",
      description: "",
      startTime: new Date(Date.now() + 1000 * 60 * 60 * 24),
      endTime: new Date(Date.now() + 1000 * 60 * 60 * 20), // End before start
      meetingProvider: "GOOGLE_MEET",
      meetingUrl: "https://meet.google.com/test",
    });
  } catch (err: unknown) {
    threwInvalidTiming = true;
  }
  assert(threwInvalidTiming, "Rejects session where end time is before start time");

  // -----------------------------------------------------------------
  // 5. QUIZ ENGINE SECURITY: STRIP `isCorrect` FROM CLIENT PAYLOAD
  // -----------------------------------------------------------------
  console.log("\n5. Testing Quiz Client Sanitization (Preventing Client-Side Cheating):");

  const studentQuiz = await getQuizForStudent("quiz_les_01", mockStudentUser.id);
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

  // Submit perfect answers (q1 -> opt_1b, q2 -> opt_2a, q3 -> opt_3a, q4 -> opt_4b)
  const perfectAnswers = {
    q1: "opt_1b",
    q2: "opt_2a",
    q3: "opt_3a",
    q4: "opt_4b",
  };
  const perfectResult = await submitQuizAttempt("quiz_les_01", mockStudentUser.id, perfectAnswers);
  assert(perfectResult.score === 100, "100% score for all correct answers");
  assert(perfectResult.isPassed === true, "Quiz is passed with 100% score");
  assert(perfectResult.correctCount === 4, "Correct count is 4/4");

  // Submit 50% answers (2 correct, 2 wrong)
  const partialAnswers = {
    q1: "opt_1b", // correct
    q2: "opt_2b", // wrong
    q3: "opt_3a", // correct
    q4: "opt_4a", // wrong
  };
  const partialResult = await submitQuizAttempt("quiz_les_01", mockStudentUser.id, partialAnswers);
  assert(partialResult.score === 50, "50% score for 2 out of 4 correct answers");
  assert(partialResult.isPassed === false, "Fails quiz when score (50%) is below passScore (70%)");
  assert(partialResult.feedback.length === 4, "Feedback returned for all 4 questions");
  assert(Boolean(partialResult.feedback[0].explanation), "Feedback includes pedagogical explanation");

  // -----------------------------------------------------------------
  // 7. Q&A DISCUSSION FORUM
  // -----------------------------------------------------------------
  console.log("\n7. Testing Course Q&A & Discussion Forum:");

  const question = await createDiscussionQuestion({
    courseId: "course_spoken_01",
    lessonId: "les_01",
    userId: mockStudentUser.id,
    userName: mockStudentUser.name,
    userRole: mockStudentUser.role,
    title: "How to use intonation for emphasis?",
    body: "When should I raise or drop my pitch at the end of a sentence?",
  });
  assert(question.title === "How to use intonation for emphasis?", "Discussion question posted successfully");
  assert(question.isAnswered === false, "New question starts as un-answered");

  const reply = await createDiscussionReply({
    questionId: question.id,
    userId: "inst_01",
    userName: "Sharmin Sultana (Instructor)",
    userRole: "INSTRUCTOR",
    body: "Use falling intonation for definitive statements and rising intonation for yes/no clarification questions.",
  });
  assert(Boolean(reply.id), "Instructor reply posted successfully");

  const discussions = await getLessonDiscussions("les_01");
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
