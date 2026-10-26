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

const SPOKEN_MODULE1_LESSONS = [
  {
    title: "Foundations of Fluency - The Mechanics of Clear Pronunciation",
    durationSec: 900,
    isFree: true,
    videoProvider: "YOUTUBE_UNLISTED",
    videoUrl: "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
    content: `# Lesson 1: The Mechanics of Clear Pronunciation & Phonemic Awareness

Welcome to the **Complete Spoken English & Fluency Accelerator**. In this foundational lesson, Cambridge-certified trainer Tanvir Ahmad introduces the physiological sound mechanics of standard English pronunciation.

---

### 1. The English Sound System vs. Bengali Phonetics
Many Bengali speakers struggle with English pronunciation not because of vocabulary limitations, but because the Bengali language lacks specific consonant points of articulation present in English:
- **/v/ vs. /b/:** English **/v/** is a voiced labiodental fricative (top teeth lightly touching the bottom lip, creating a steady buzz). In contrast, Bengali 'ভ' is bilabial (both lips meeting).
- **/f/ vs. /p/:** English **/f/** is voiceless labiodental. Avoid pronouncing "fan" as "pan".
- **/w/ vs. /v/:** Rounded lips for /w/ ("water", "window") versus teeth-on-lip contact for /v/ ("voice", "victory").

---

### 2. The Schwa (/ə/): The Most Important Sound in English
English is a **stress-timed** language, whereas Bengali is **syllable-timed**. In unstressed syllables, vowels reduce to the neutral **schwa (/ə/)**:
- **"About"** is pronounced \`/əˈbaʊt/\` (not *aa-bout*).
- **"Doctor"** ends with \`/tə/\` (not *dock-tor*).
- **"Banana"** is \`/bəˈnæn.ə/\`.

Mastering the schwa instantly eliminates rigid, unnatural rhythm from your speech.

---

### 3. Guided Shadowing Drill
Listen to the audio reference and repeat aloud immediately, matching pitch and breath pauses:
> *"Clear communication is not about adopting a foreign accent; it is about delivering your ideas with precision, clarity, and steady rhythm."*

**Practice Focus:**
1. Keep the lips relaxed.
2. Emphasize the stressed syllables: *com-mu-ni-**CA**-tion*, *pre-**CI**-sion*, ***RHY**-thm*.
3. Record yourself on your phone and listen back to detect syllable clipping.

---

### 4. Interactive Homework Exercise
- Download the attached **FunBees Phonetic IPA Chart & Articulation Guide (PDF)**.
- Record a 60-second voice note introducing yourself and your professional goals.
- Share your recording in the lesson discussion forum below for tutor feedback.`,
    material: {
      title: "FunBees-Phonetics-Articulation-Guide.pdf",
      fileUrl: "/materials/spoken-english/module1-phonetics-guide.pdf",
      fileSizeBytes: 2450000,
    },
  },
  {
    title: "Foundations of Fluency - Rhythm, Word Stress & Sentence Linking",
    durationSec: 1020,
    isFree: false,
    videoProvider: "YOUTUBE_UNLISTED",
    videoUrl: "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
    content: `# Lesson 2: Rhythm, Word Stress & Sentence Linking

Fluency is determined by how smoothly your words connect together in continuous speech. In this lesson, we break down word-level stress and the rules of natural connected speech.

---

### 1. Content Words vs. Function Words
In spoken English, you do **not** pronounce every word with equal volume or length:
- **Content Words (Stressed):** Nouns, main verbs, adjectives, adverbs (*"She **bought** a **new** **laptop** **yesterday**."*)
- **Function Words (Reduced/Unstressed):** Prepositions, articles, auxiliary verbs, pronouns (*"She was **at** the **bank** **for** an **hour**."*)

---

### 2. The Three Rules of Connected Speech
Native speakers do not pause between every word; they connect them:
1. **Consonant to Vowel Linking:** *"Hold on"* sounds like *"Hol-don"*. *"Check it out"* becomes *"Che-ki-tout"*.
2. **Intrusive Sounds (/j/, /w/, /r/):**
   - After /iː/ or /eɪ/: *"I agree"* -> *"I-(y)-agree"*.
   - After /uː/ or /oʊ/: *"Go out"* -> *"Go-(w)-out"*.
3. **Elision (Dropping Sounds):** In fast speech, the /t/ or /d/ between two consonants is dropped: *"next door"* -> *"nex-door"*, *"last night"* -> *"las-night"*.

---

### 3. Sentence Linking Drill
Read the following sentence aloud as one continuous flow of breath:
> *"I would have called you earlier, but I was caught up in a meeting with the overseas clients."*

Notice how *"would have"* contracts to */ˈwʊd.əv/* and *"caught up in a"* flows seamlessly: */kɔː-tʌ-pɪ-nə/*.

---

### 4. Self-Assessment Task
Complete the accompanying **Word Stress & Sentence Linking Worksheet**. Mark the primary stress on the 20 target vocabulary words before your next live class session.`,
    material: {
      title: "Word-Stress-and-Sentence-Linking-Worksheet.pdf",
      fileUrl: "/materials/spoken-english/module1-sentence-linking.pdf",
      fileSizeBytes: 1850000,
    },
  },
  {
    title: "Foundations of Fluency - Overcoming Hesitation & Eliminating Mental Translation",
    durationSec: 840,
    isFree: false,
    videoProvider: "YOUTUBE_UNLISTED",
    videoUrl: "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
    content: `# Lesson 3: Overcoming Hesitation & Eliminating Mental Translation

The #1 reason Bangladeshi learners pause awkwardly mid-sentence is the **mental translation bottleneck**: formulating a sentence in Bengali, translating the grammar rules, and then speaking English.

---

### 1. The Cognitive Translation Trap
When you translate from Bengali to English in real time:
- Bengali follows **Subject-Object-Verb (SOV)**: *"আমি ভাত খাই"* (I rice eat).
- English follows **Subject-Verb-Object (SVO)**: *"I eat rice"*.
This syntactic conflict causes cognitive freeze when you attempt complex professional sentences under pressure.

---

### 2. The Fix: Learn in Lexical Chunks
Stop memorizing isolated words. Learn fixed multi-word phrases (chunks):
- Instead of memorizing *"opinion"*, learn: *"From my perspective..."*, *"In my experience..."*, *"If you ask me..."*.
- Instead of memorizing *"agree"*, learn: *"I couldn't agree more"*, *"You hit the nail on the head"*.

When you store language in chunks, your brain retrieves entire fluent phrases automatically without grammatical assembly.

---

### 3. The 3-Second Conversational Bridge
When you need time to organize your thoughts during an interview or presentation, use conversational bridge phrases instead of silent pauses or vocal fillers (*"ummm", "uhhh"*):
- *"That is an intriguing question, let me consider that for a second..."*
- *"To put that into context..."*
- *"The key takeaway from that experience is..."*

---

### 4. Daily Habit: Monologue Practice
Spend 5 minutes each morning describing your immediate surroundings or your schedule for the day aloud in English. Do not stop to correct mistakes; prioritize continuous flow over perfection.`,
  },
  {
    title: "Foundations of Fluency - Spontaneous Self-Introduction & Daily Conversational Mastery",
    durationSec: 960,
    isFree: false,
    videoProvider: "YOUTUBE_UNLISTED",
    videoUrl: "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
    content: `# Lesson 4: Spontaneous Self-Introduction & Daily Conversational Mastery

In this final lesson of Module 1, we synthesize phonetics, linking rhythm, and chunking into a structured, compelling personal and professional introduction.

---

### 1. The 3-Stage Professional Introduction Blueprint
A weak introduction sounds like a resume recital: *"My name is... I completed my degree in... I work at..."*.
A compelling introduction follows the **Hook - Impact - Passion** formula:
1. **The Hook:** Name and current role delivered with clear articulation and active tone.
2. **The Impact (What You Solve):** Focus on what you accomplish rather than just your job title (*"I help cross-functional engineering teams communicate technical roadmaps clearly."*).
3. **The Engagement Question:** Throw the conversation back to your listener (*"What has your team's focus been this quarter?"*).

---

### 2. Conversational Pitch Sample
> *"Hello everyone, I'm Tanvir. Over the past five years, I've worked in corporate communications, helping university graduates develop professional English fluency. Outside of coaching, I'm passionate about cognitive linguistics and curriculum design. It's fantastic to connect with everyone here today."*

---

### 3. Module 1 Synthesis Checklist
Before taking the Module 1 Comprehension Quiz:
- [x] Can you differentiate /v/ and /b/ without teeth hesitation?
- [x] Are you applying the schwa (/ə/) in unstressed syllables?
- [x] Are you using at least 3 conversational bridge phrases instead of awkward silences?
- [x] Have you drafted and spoken aloud your 60-second introduction using the 3-part blueprint?

Proceed to the **Module 1 Mastery Quiz** to unlock your progression towards the verified FunBees certificate.`,
  },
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
  const existingModules = await prisma.module.findMany({
    where: { courseId: course.id },
    orderBy: { order: "asc" },
    include: { lessons: { orderBy: { order: "asc" } } },
  });

  if (existingModules.length > 0) {
    if (course.slug === "spoken-english-fluency-accelerator") {
      const mod1 = existingModules[0];
      if (mod1 && mod1.lessons.length >= SPOKEN_MODULE1_LESSONS.length) {
        console.log("    enhancing Module 1 lessons for Spoken English Accelerator...");
        for (let i = 0; i < SPOKEN_MODULE1_LESSONS.length; i++) {
          const lessonSpec = SPOKEN_MODULE1_LESSONS[i];
          const lesson = mod1.lessons[i];
          await prisma.lesson.update({
            where: { id: lesson.id },
            data: {
              title: lessonSpec.title,
              durationSec: lessonSpec.durationSec,
              isFree: lessonSpec.isFree,
              videoProvider: lessonSpec.videoProvider,
              videoUrl: lessonSpec.videoUrl,
              content: lessonSpec.content,
            },
          });

          if (lessonSpec.material) {
            const existingMat = await prisma.learningMaterial.findFirst({
              where: { lessonId: lesson.id, title: lessonSpec.material.title },
            });
            if (!existingMat) {
              await prisma.learningMaterial.create({
                data: {
                  lessonId: lesson.id,
                  title: lessonSpec.material.title,
                  fileUrl: lessonSpec.material.fileUrl,
                  fileSizeBytes: lessonSpec.material.fileSizeBytes,
                },
              });
            }
          }
        }
      }
    }
    console.log(`    curriculum already present (${existingModules.length} modules) - preserved`);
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
      const isSpokenMod1 = course.slug === "spoken-english-fluency-accelerator" && m === 0;
      const richSpec = isSpokenMod1 ? SPOKEN_MODULE1_LESSONS[l] : null;

      const createdLesson = await prisma.lesson.create({
        data: {
          moduleId: createdModule.id,
          title: richSpec ? richSpec.title : `${moduleTitle} - ${pattern.suffix}`,
          order: l + 1,
          isFree: richSpec ? richSpec.isFree : (m === 0 && l === 0),
          durationSec: richSpec ? richSpec.durationSec : pattern.duration,
          videoProvider: richSpec ? richSpec.videoProvider : "NONE",
          videoUrl: richSpec ? richSpec.videoUrl : null,
          content: richSpec ? richSpec.content : `Lesson notes for "${moduleTitle} - ${pattern.suffix}". Staging seed content.`,
        },
      });

      if (richSpec && richSpec.material) {
        await prisma.learningMaterial.create({
          data: {
            lessonId: createdLesson.id,
            title: richSpec.material.title,
            fileUrl: richSpec.material.fileUrl,
            fileSizeBytes: richSpec.material.fileSizeBytes,
          },
        });
      }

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
