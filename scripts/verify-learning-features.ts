/**
 * FunBees English LMS — End-to-End Verification of Learning Features
 *
 * Exercises all 5 core learning lifecycle features against the local seeded DB:
 * 1. Lesson Progress: Toggle complete -> unmark -> remark -> verify DB state.
 * 2. Quiz Engine: Submit quiz attempt as student@funbees.test, score calculation, pass/fail status, and QuizAttempt in DB.
 * 3. Discussion Forum: Post question as student, verify appearance, reply as instructor, verify isAnswered: true.
 * 4. Live Classes Link Masking: Enrolled student gets meeting URL, unenrolled & anonymous get strictly null.
 * 5. Certificate Eligibility & Verification: 100% completion check, eligibility assertion, certificate issuance, and cryptographic verification.
 */

import { prisma } from "../src/lib/prisma";
import { toggleLessonProgress, getLessonData } from "../src/lib/learning";
import { getQuizForStudent, submitQuizAttempt } from "../src/lib/quizzes";
import {
  createDiscussionQuestion,
  createDiscussionReply,
  getLessonDiscussions,
} from "../src/lib/discussions";
import { getLiveClassesForUser } from "../src/lib/live-classes";
import {
  checkCertificateEligibility,
  issueCertificate,
  verifyCertificateById,
} from "../src/lib/certificates";
import { AuthUser } from "../src/lib/auth/server";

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

async function main() {
  console.log("\n=======================================================");
  console.log("  FUNBEES LMS — END-TO-END LEARNING FEATURES PROOF");
  console.log("=======================================================\n");

  // 0. Load test accounts & target course
  console.log("-> Initializing test entities from database...");
  const student = await prisma.user.findUnique({
    where: { email: "student@funbees.test" },
  });
  if (!student) {
    throw new Error("Student account (student@funbees.test) not found. Run npm run db:seed first.");
  }

  const instructor = await prisma.user.findUnique({
    where: { email: "tanvir.instructor@funbees.test" },
  });
  if (!instructor) {
    throw new Error("Instructor account (tanvir.instructor@funbees.test) not found.");
  }

  const course = await prisma.course.findUnique({
    where: { slug: "spoken-english-fluency-accelerator" },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" } } },
      },
    },
  });
  if (!course || course.modules.length === 0) {
    throw new Error("Target course spoken-english-fluency-accelerator not found.");
  }

  const allLessons = course.modules.flatMap((m) => m.lessons);
  const firstLesson = allLessons[0];
  if (!firstLesson) {
    throw new Error("No lessons found in target course.");
  }

  console.log(`   Student: ${student.email} (${student.id})`);
  console.log(`   Instructor: ${instructor.email} (${instructor.id})`);
  console.log(`   Course: ${course.title} (${course.modules.length} modules, ${allLessons.length} lessons)\n`);

  // =========================================================================
  // FEATURE 1: LESSON PROGRESS TOGGLE & PERSISTENCE
  // =========================================================================
  console.log("--- FEATURE 1: Lesson Progress Tracking ---");

  // Ensure clean starting state for first lesson
  await prisma.lessonProgress.deleteMany({
    where: { userId: student.id, lessonId: firstLesson.id },
  });

  // Toggle 1: Mark complete
  const toggle1 = await toggleLessonProgress(student.id, firstLesson.id);
  assert(toggle1.isCompleted === true, "toggleLessonProgress marks lesson as completed");

  const dbProgress1 = await prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId: student.id, lessonId: firstLesson.id } },
  });
  assert(
    dbProgress1 !== null && dbProgress1.isCompleted === true,
    "LessonProgress row persisted in DB with isCompleted=true"
  );

  // Toggle 2: Unmark
  const toggle2 = await toggleLessonProgress(student.id, firstLesson.id);
  assert(toggle2.isCompleted === false, "toggleLessonProgress unmarks lesson on second toggle");

  const dbProgress2 = await prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId: student.id, lessonId: firstLesson.id } },
  });
  assert(
    dbProgress2 !== null && dbProgress2.isCompleted === false,
    "LessonProgress row updated in DB with isCompleted=false"
  );

  // Toggle 3: Remark complete
  const toggle3 = await toggleLessonProgress(student.id, firstLesson.id);
  assert(toggle3.isCompleted === true, "toggleLessonProgress remarks lesson complete on third toggle");

  const studentAuth: AuthUser = {
    id: student.id,
    email: student.email,
    name: student.name,
    role: student.role as any,
    tokenVersion: 0,
    isActive: true,
  };
  const lessonData = await getLessonData(course.slug, firstLesson.id, studentAuth);
  assert(
    lessonData !== null && lessonData.isCompleted === true,
    "getLessonData reflects lesson isCompleted=true for signed-in student"
  );
  console.log();

  // =========================================================================
  // FEATURE 2: QUIZ ENGINE
  // =========================================================================
  console.log("--- FEATURE 2: Quiz Engine & Evaluation ---");

  // Retrieve quiz from DB
  let quiz = await prisma.quiz.findFirst({
    where: { courseId: course.id },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: { options: true },
      },
    },
  });

  // If no DB quiz exists, retrieve default
  const studentQuiz = await getQuizForStudent(quiz?.id || "quiz_spoken_01", student.id);
  assert(studentQuiz !== null, "getQuizForStudent returns valid quiz payload");
  assert(
    studentQuiz?.questions.every((q) => (q.options as any).every((o: any) => o.isCorrect === undefined)),
    "getQuizForStudent strips isCorrect from questions (no client cheating leak)"
  );

  const quizId = studentQuiz?.id || "quiz_spoken_01";

  // Build passing answer set
  let passingAnswers: Record<string, string> = {};
  if (quiz && quiz.questions.length > 0) {
    for (const q of quiz.questions) {
      const correctOpt = q.options.find((o) => o.isCorrect);
      if (correctOpt) {
        passingAnswers[q.id] = correctOpt.id;
      }
    }
  } else {
    passingAnswers = { q1: "opt_1b", q2: "opt_2a", q3: "opt_3a", q4: "opt_4b" };
  }

  // Submit passing quiz
  const passResult = await submitQuizAttempt(quizId, student.id, passingAnswers);
  assert(passResult.score === 100, `Quiz score is 100% for all correct answers (received: ${passResult.score})`);
  assert(passResult.isPassed === true, "Quiz evaluation sets isPassed=true");
  assert(passResult.correctCount === passResult.totalQuestions, "Quiz correct count matches total questions");

  // Verify QuizAttempt persisted in DB
  const dbAttempt = await prisma.quizAttempt.findUnique({
    where: { id: passResult.attemptId },
    include: { answers: true },
  });
  assert(dbAttempt !== null, "QuizAttempt row successfully persisted in DB");
  assert(dbAttempt?.score === 100, "DB QuizAttempt record retains score=100");
  assert(dbAttempt?.isPassed === true, "DB QuizAttempt record retains isPassed=true");

  // Submit failing quiz attempt (all wrong answers)
  let failingAnswers: Record<string, string> = {};
  if (quiz && quiz.questions.length > 0) {
    for (const q of quiz.questions) {
      const wrongOpt = q.options.find((o) => !o.isCorrect);
      if (wrongOpt) {
        failingAnswers[q.id] = wrongOpt.id;
      }
    }
  } else {
    failingAnswers = { q1: "opt_1a", q2: "opt_2b", q3: "opt_3b", q4: "opt_4a" };
  }

  const failResult = await submitQuizAttempt(quizId, student.id, failingAnswers);
  assert(failResult.score < passResult.passScore, `Failing quiz attempt scores below pass threshold (${failResult.score}%)`);
  assert(failResult.isPassed === false, "Failing quiz attempt sets isPassed=false");
  console.log();

  // =========================================================================
  // FEATURE 3: DISCUSSION FORUM & INSTRUCTOR RESOLUTION
  // =========================================================================
  console.log("--- FEATURE 3: Discussion Forum & Instructor Resolution ---");

  const questionTitle = `Question on Lesson Rhythm (${Date.now()})`;
  const questionBody = "How many seconds should I hold a dramatic pause during the climax of an executive presentation?";

  const newQuestion = await createDiscussionQuestion({
    courseId: course.id,
    lessonId: firstLesson.id,
    userId: student.id,
    userName: student.name,
    userRole: student.role,
    title: questionTitle,
    body: questionBody,
  });

  assert(Boolean(newQuestion.id), "createDiscussionQuestion successfully creates question");
  assert(newQuestion.isAnswered === false, "New discussion question defaults to isAnswered=false");

  const initialDiscussions = await getLessonDiscussions(firstLesson.id);
  const foundQ = initialDiscussions.find((d) => d.id === newQuestion.id);
  assert(foundQ !== undefined, "getLessonDiscussions returns newly posted student question");
  assert(foundQ?.replies.length === 0, "Question initially has 0 replies");

  // Instructor replies to the question
  const replyBody = "Aim for a deliberate 1.5 to 2.0-second silence. Ground your heels and maintain eye contact.";
  const newReply = await createDiscussionReply({
    questionId: newQuestion.id,
    userId: instructor.id,
    userName: instructor.name,
    userRole: instructor.role,
    body: replyBody,
  });

  assert(Boolean(newReply.id), "createDiscussionReply successfully records instructor reply");

  const updatedDiscussions = await getLessonDiscussions(firstLesson.id);
  const resolvedQ = updatedDiscussions.find((d) => d.id === newQuestion.id);
  assert(resolvedQ !== undefined && resolvedQ.isAnswered === true, "Instructor reply automatically marks question as isAnswered=true");
  assert(resolvedQ?.replies.length === 1, "Question now contains the instructor's reply");
  assert(
    resolvedQ?.replies[0]?.body === replyBody,
    "Reply text is accurately saved and retrieved"
  );

  const dbQuestion = await prisma.discussionQuestion.findUnique({
    where: { id: newQuestion.id },
  });
  assert(dbQuestion?.isAnswered === true, "DiscussionQuestion row in DB has isAnswered=true");
  console.log();

  // =========================================================================
  // FEATURE 4: LIVE CLASSES LINK MASKING (ENROLLED VS UNENROLLED)
  // =========================================================================
  console.log("--- FEATURE 4: Live Classes Link Masking ---");

  // Ensure an active live class exists for this course
  let liveClass = await prisma.liveClass.findFirst({
    where: { courseId: course.id },
  });
  if (!liveClass) {
    liveClass = await prisma.liveClass.create({
      data: {
        courseId: course.id,
        instructorId: instructor.id,
        title: "Spoken English Weekly Clinic",
        description: "Live interactive accent reduction and hesitation drills",
        startTime: new Date(Date.now() + 86400000),
        endTime: new Date(Date.now() + 90000000),
        meetingProvider: "ZOOM",
        meetingUrl: "https://zoom.us/j/9988776655?pwd=SecureFunBeesMeetingPasscode",
        status: "SCHEDULED",
      },
    });
  }

  // 1. Enrolled Student
  const enrolledStudentClasses = await getLiveClassesForUser(studentAuth);
  const studentTargetClass = enrolledStudentClasses.find((c) => c.id === liveClass.id);
  assert(
    studentTargetClass !== undefined && studentTargetClass.isEnrolled === true,
    "Enrolled student is marked as isEnrolled=true for their enrolled course class"
  );
  assert(
    studentTargetClass?.meetingUrl !== null && studentTargetClass?.meetingUrl.startsWith("https://"),
    "Enrolled student receives unmasked meeting URL"
  );

  // 2. Unenrolled Student
  const unenrolledStudentAuth: AuthUser = {
    id: "usr_unenrolled_test_99",
    email: "unenrolled.guest@funbees.test",
    name: "Unenrolled Guest",
    role: "STUDENT",
    tokenVersion: 0,
    isActive: true,
  };
  const unenrolledClasses = await getLiveClassesForUser(unenrolledStudentAuth);
  const unenrolledTargetClass = unenrolledClasses.find((c) => c.id === liveClass.id);
  assert(
    unenrolledTargetClass !== undefined && unenrolledTargetClass.isEnrolled === false,
    "Unenrolled student is marked as isEnrolled=false"
  );
  assert(
    unenrolledTargetClass?.meetingUrl === null,
    "Unenrolled student meetingUrl is strictly masked to null"
  );

  // 3. Anonymous Visitor
  const anonymousClasses = await getLiveClassesForUser(null);
  const anonTargetClass = anonymousClasses.find((c) => c.id === liveClass.id);
  assert(
    anonTargetClass !== undefined && anonTargetClass.meetingUrl === null,
    "Anonymous unauthenticated visitor meetingUrl is strictly masked to null"
  );
  console.log();

  // =========================================================================
  // FEATURE 5: CERTIFICATE ELIGIBILITY, ISSUANCE & CHECKSUM VERIFICATION
  // =========================================================================
  console.log("--- FEATURE 5: Certificate Eligibility & Verification ---");

  // Step A: Check eligibility when NOT all lessons are completed
  // Delete all student progress first to test ineligible state
  await prisma.lessonProgress.deleteMany({
    where: { userId: student.id, lessonId: { in: allLessons.map((l) => l.id) } },
  });

  const ineligibleCheck = await checkCertificateEligibility(student.id, course.slug);
  assert(
    ineligibleCheck.isEligible === false,
    `Student with 0% progress is not eligible (isEligible=false, ${ineligibleCheck.completionPercentage}%)`
  );

  // Step B: Mark 100% of curriculum lessons completed
  console.log(`   Marking all ${allLessons.length} lessons complete for Demo Student...`);
  for (const les of allLessons) {
    await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: student.id, lessonId: les.id } },
      update: { isCompleted: true, completedAt: new Date() },
      create: { userId: student.id, lessonId: les.id, isCompleted: true, completedAt: new Date() },
    });
  }

  // Step C: Verify eligible
  const eligibleCheck = await checkCertificateEligibility(student.id, course.slug);
  assert(
    eligibleCheck.isEligible === true,
    "checkCertificateEligibility returns isEligible=true after 100% lessons completed"
  );
  assert(
    eligibleCheck.completionPercentage === 100,
    "checkCertificateEligibility reports 100% completion"
  );
  assert(
    eligibleCheck.completedLessons === allLessons.length,
    `Completed lessons (${eligibleCheck.completedLessons}) equals total lessons (${allLessons.length})`
  );

  // Step D: Issue Certificate
  const cert = await issueCertificate(student.id, student.name, course.slug);
  assert(Boolean(cert.id && cert.id.startsWith("FB-CERT-2026-")), `Issued certificate with valid ID format (${cert.id})`);
  assert(Boolean(cert.credentialCode && cert.credentialCode.length === 16), `Certificate has 16-character SHA-256 checksum (${cert.credentialCode})`);
  assert(cert.isVerified === true, "Issued certificate is initially marked isVerified=true");

  // Verify AuditLog record in DB
  const certAuditLog = await prisma.auditLog.findFirst({
    where: { resourceId: cert.id, action: "CERTIFICATE_ISSUED" },
  });
  assert(certAuditLog !== null, "Certificate issuance persisted to AuditLog in database");

  // Step E: Query verifyCertificateById
  const verifiedCert = await verifyCertificateById(cert.id);
  assert(verifiedCert !== null, "verifyCertificateById retrieves the issued certificate");
  assert(verifiedCert?.isVerified === true, "verifyCertificateById verifies authentic checksum integrity");
  assert(verifiedCert?.studentName === student.name, "Verified certificate retains authentic student name");
  assert(verifiedCert?.credentialCode === cert.credentialCode, "Verified certificate checksum matches issued checksum");

  // Step F: Test forgery / tampered certificate ID rejection
  const fakeCert = await verifyCertificateById("FB-CERT-FAKE-FORGED-0000");
  assert(fakeCert === null, "verifyCertificateById strictly returns null for invalid / tampered IDs");
  console.log();

  // =========================================================================
  // SUMMARY
  // =========================================================================
  console.log("=======================================================");
  console.log(`  VERIFICATION RESULTS: ${passedTests}/${totalTests} PASS`);
  console.log("=======================================================\n");

  if (passedTests !== totalTests) {
    process.exitCode = 1;
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error("Fatal error during learning features verification:", err);
    await prisma.$disconnect();
    process.exit(1);
  });
