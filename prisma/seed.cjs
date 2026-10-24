/**
 * FunBees English LMS - staging seed.
 *
 * Mirrors FALLBACK_DEMO_COURSES (src/lib/courses.ts) as real rows so the catalog
 * is database-backed instead of serving the offline fallback. src/lib/courses.ts
 * only falls back when the query returns zero courses, so seeding is what flips it.
 *
 * Plain CommonJS on purpose: the host installs with --omit=dev, so tsx is absent.
 *   node prisma/seed.cjs
 *
 * Idempotent. Users and courses are upserted on their unique keys, and a course
 * that already has modules keeps its curriculum, so lesson progress survives.
 */

const { PrismaClient } = require("@prisma/client");
const { scrypt, randomBytes } = require("crypto");
const { promisify } = require("util");
const { writeFileSync } = require("fs");
const path = require("path");

const scryptAsync = promisify(scrypt);
const prisma = new PrismaClient();

// Must match src/lib/auth/password.ts exactly, or seeded users cannot sign in.
const KEY_LENGTH = 64;
async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt}:${derivedKey.toString("hex")}`;
}

// Four lessons per module, following one pedagogical pattern so every lesson
// title stays meaningful without hand-writing 76 of them.
const LESSON_PATTERN = [
  { suffix: "Core Concepts", duration: 720, isFree: false },
  { suffix: "Guided Practice", duration: 900, isFree: false },
  { suffix: "Common Mistakes", duration: 660, isFree: false },
  { suffix: "Applied Drill", duration: 840, isFree: false },
];

const INSTRUCTORS = [
  {
    email: "tanvir.instructor@funbees.test",
    name: "Tanvir Ahmad",
    headline: "Cambridge Certified Spoken English Trainer",
    bio: "Twelve years coaching hesitant speakers into confident conversationalists.",
  },
  {
    email: "sharmin.instructor@funbees.test",
    name: "Sharmin Sultana",
    headline: "IELTS 8.5 - Academic & General Trainer",
    bio: "Former examiner-trained tutor specialising in Band 7.5+ Writing and Speaking.",
  },
  {
    email: "rafiqul.instructor@funbees.test",
    name: "Rafiqul Islam",
    headline: "Grammar & Professional Writing Specialist",
    bio: "Teaches grammar through writing that learners actually need at work.",
  },
];

const COURSES = [
  {
    slug: "spoken-english-fluency-accelerator",
    title: "Complete Spoken English & Fluency Accelerator",
    subtitle:
      "Overcome speaking hesitation, master daily conversational patterns, and build native-like accent confidence.",
    description:
      "A six-module programme that moves you from rehearsed sentences to spontaneous speech. Each module pairs listening models with guided speaking drills and weekly live practice.",
    category: "Spoken English",
    level: "ALL_LEVELS",
    price: "2500.00",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800&q=80",
    instructorEmail: "tanvir.instructor@funbees.test",
    modules: [
      "Foundations of Fluency",
      "Everyday Conversation Patterns",
      "Pronunciation & Accent Confidence",
      "Thinking in English",
      "Workplace & Social Fluency",
      "Spontaneous Speaking Mastery",
    ],
  },
  {
    slug: "ielts-academic-masterclass",
    title: "IELTS Academic Band 7.5+ Masterclass",
    subtitle:
      "Proven strategies for Listening, Reading, Task 2 Writing templates, and high-scoring Speaking cues.",
    description:
      "Eight modules covering every IELTS Academic section, with scoring rubrics explained, template banks for Task 1 and Task 2, and full-length timed practice.",
    category: "IELTS",
    level: "ADVANCED",
    price: "4500.00",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&q=80",
    instructorEmail: "sharmin.instructor@funbees.test",
    modules: [
      "Understanding the IELTS Band Descriptors",
      "Listening: Prediction & Signposting",
      "Reading: Skimming, Scanning, Matching",
      "Writing Task 1: Data Description",
      "Writing Task 2: Argument Templates",
      "Speaking Part 1 & 2 Fluency",
      "Speaking Part 3 Abstract Discussion",
      "Full Mock Test & Review",
    ],
  },
  {
    slug: "grammar-writing-foundations",
    title: "English Grammar & Writing Foundations",
    subtitle:
      "From tense clarity and prepositions to formal email structuring and professional essay composition.",
    description:
      "Five modules that rebuild grammar from the ground up and apply it immediately to emails, reports, and essays used in Bangladeshi workplaces and universities.",
    category: "Grammar & Writing",
    level: "BEGINNER",
    price: "1800.00",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&q=80",
    instructorEmail: "rafiqul.instructor@funbees.test",
    modules: [
      "Tense Clarity & Verb Forms",
      "Articles, Prepositions & Agreement",
      "Sentence Structure & Punctuation",
      "Formal Email & Letter Writing",
      "Professional Essay Composition",
    ],
  },
];

async function upsertUser({ email, name, role, headline, bio, passwordHash }) {
  const user = await prisma.user.upsert({
    where: { email },
    update: { name, role, isActive: true },
    create: {
      email,
      name,
      role,
      passwordHash,
      isActive: true,
      emailVerified: new Date(),
    },
  });

  if (headline || bio) {
    await prisma.profile.upsert({
      where: { userId: user.id },
      update: { headline, bio },
      create: { userId: user.id, headline, bio },
    });
  }
  return user;
}

async function seedCurriculum(course, spec) {
  const existing = await prisma.module.count({ where: { courseId: course.id } });
  if (existing > 0) {
    console.log(`    curriculum already present (${existing} modules) - left untouched`);
    return;
  }

  let lessonCount = 0;
  for (let m = 0; m < spec.modules.length; m++) {
    const moduleTitle = spec.modules[m];
    const createdModule = await prisma.module.create({
      data: { courseId: course.id, title: moduleTitle, order: m + 1 },
    });

    for (let l = 0; l < LESSON_PATTERN.length; l++) {
      const pattern = LESSON_PATTERN[l];
      await prisma.lesson.create({
        data: {
          moduleId: createdModule.id,
          title: `${moduleTitle} - ${pattern.suffix}`,
          order: l + 1,
          // First lesson of the first module is the public preview.
          isFree: m === 0 && l === 0,
          durationSec: pattern.duration,
          videoProvider: "NONE",
          content: `Lesson notes for "${moduleTitle} - ${pattern.suffix}". Staging seed content.`,
        },
      });
      lessonCount++;
    }
  }
  console.log(`    created ${spec.modules.length} modules, ${lessonCount} lessons`);
}

async function main() {
  const seedPassword = process.env.SEED_PASSWORD || randomBytes(12).toString("base64url");
  const passwordHash = await hashPassword(seedPassword);

  console.log("Seeding staff accounts...");
  const admin = await upsertUser({
    email: "admin@funbees.test",
    name: "FunBees Admin",
    role: "ADMIN",
    headline: "Platform Administrator",
    passwordHash,
  });
  console.log(`  admin: ${admin.email}`);

  const instructorsByEmail = {};
  for (const spec of INSTRUCTORS) {
    const user = await upsertUser({ ...spec, role: "INSTRUCTOR", passwordHash });
    instructorsByEmail[spec.email] = user;
    console.log(`  instructor: ${user.email}`);
  }

  const student = await upsertUser({
    email: "student@funbees.test",
    name: "Demo Student",
    role: "STUDENT",
    headline: "Spoken English learner",
    passwordHash,
  });
  console.log(`  student: ${student.email}`);

  console.log("Seeding courses...");
  for (const spec of COURSES) {
    const instructor = instructorsByEmail[spec.instructorEmail];
    const course = await prisma.course.upsert({
      where: { slug: spec.slug },
      update: {
        title: spec.title,
        subtitle: spec.subtitle,
        description: spec.description,
        category: spec.category,
        level: spec.level,
        price: spec.price,
        thumbnailUrl: spec.thumbnailUrl,
        isPublished: true,
        status: "PUBLISHED",
        instructorId: instructor.id,
      },
      create: {
        slug: spec.slug,
        title: spec.title,
        subtitle: spec.subtitle,
        description: spec.description,
        category: spec.category,
        level: spec.level,
        price: spec.price,
        thumbnailUrl: spec.thumbnailUrl,
        isPublished: true,
        status: "PUBLISHED",
        instructorId: instructor.id,
      },
    });
    console.log(`  ${course.slug}`);
    await seedCurriculum(course, spec);
  }

  // One active enrollment so the learning player has something to open.
  const spokenCourse = await prisma.course.findUnique({
    where: { slug: "spoken-english-fluency-accelerator" },
  });
  if (spokenCourse) {
    const already = await prisma.enrollment.findFirst({
      where: { userId: student.id, courseId: spokenCourse.id },
    });
    if (!already) {
      await prisma.enrollment.create({
        data: { userId: student.id, courseId: spokenCourse.id, status: "ACTIVE" },
      });
      console.log("  enrolled Demo Student in spoken-english-fluency-accelerator");
    } else {
      console.log("  Demo Student already enrolled - left untouched");
    }
  }

  // Credentials go to a 0600 file rather than stdout, which ends up in logs.
  if (!process.env.SEED_PASSWORD) {
    const target = path.join(__dirname, "..", ".seed-credentials");
    const emails = [
      "admin@funbees.test",
      ...INSTRUCTORS.map((i) => i.email),
      "student@funbees.test",
    ];
    writeFileSync(
      target,
      `# FunBees staging seed accounts - shared password\n` +
        emails.map((e) => `${e}`).join("\n") +
        `\n\nPASSWORD=${seedPassword}\n`,
      { mode: 0o600 }
    );
    console.log(`\nCredentials written to ${target} (mode 600)`);
  }

  const counts = {
    users: await prisma.user.count(),
    courses: await prisma.course.count(),
    modules: await prisma.module.count(),
    lessons: await prisma.lesson.count(),
    enrollments: await prisma.enrollment.count(),
  };
  console.log("\nRow counts:", JSON.stringify(counts));
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error("Seed failed:", err);
    await prisma.$disconnect();
    process.exit(1);
  });
