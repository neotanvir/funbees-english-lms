import { prisma } from "@/lib/prisma";

export interface CourseCardData {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  category: string;
  level: string;
  price: number;
  instructorName: string;
  totalModules: number;
  totalLessons: number;
  thumbnailUrl: string;
}

export const FALLBACK_DEMO_COURSES: CourseCardData[] = [
  {
    id: "course_spoken_01",
    title: "Complete Spoken English & Fluency Accelerator",
    slug: "spoken-english-fluency-accelerator",
    subtitle: "Overcome speaking hesitation, master daily conversational patterns, and build native-like accent confidence.",
    category: "Spoken English",
    level: "All Levels",
    price: 2500,
    instructorName: "Tanvir Ahmad (Cambridge Certified)",
    totalModules: 6,
    totalLessons: 24,
    thumbnailUrl: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800&q=80",
  },
  {
    id: "course_ielts_02",
    title: "IELTS Academic Band 7.5+ Masterclass",
    slug: "ielts-academic-masterclass",
    subtitle: "Proven strategies for Listening, Reading, Task 2 Writing templates, and high-scoring Speaking cues.",
    category: "IELTS",
    level: "Intermediate to Advanced",
    price: 4500,
    instructorName: "Sharmin Sultana (IELTS 8.5)",
    totalModules: 8,
    totalLessons: 32,
    thumbnailUrl: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&q=80",
  },
  {
    id: "course_grammar_03",
    title: "English Grammar & Writing Foundations",
    slug: "grammar-writing-foundations",
    subtitle: "From tense clarity and prepositions to formal email structuring and professional essay composition.",
    category: "Grammar & Writing",
    level: "Beginner",
    price: 1800,
    instructorName: "Rafiqul Islam",
    totalModules: 5,
    totalLessons: 20,
    thumbnailUrl: "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&q=80",
  },
];

export async function getPublishedCourses(filterCategory?: string): Promise<CourseCardData[]> {
  try {
    const courses = await prisma.course.findMany({
      where: {
        isPublished: true,
        ...(filterCategory && filterCategory !== "All"
          ? { category: { contains: filterCategory } }
          : {}),
      },
      include: {
        instructor: { select: { name: true } },
        _count: { select: { modules: true } },
        modules: {
          select: {
            _count: { select: { lessons: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (courses.length > 0) {
      return courses.map((c) => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        subtitle: c.subtitle || "",
        category: c.category,
        level: c.level,
        price: Number(c.price),
        instructorName: c.instructor.name,
        totalModules: c._count.modules,
        totalLessons: c.modules.reduce((acc, m) => acc + m._count.lessons, 0),
        thumbnailUrl:
          c.thumbnailUrl ||
          "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800&q=80",
      }));
    }
  } catch {
    // Graceful offline fallback
  }

  // Filter fallback demo courses
  if (filterCategory && filterCategory !== "All") {
    return FALLBACK_DEMO_COURSES.filter((c) =>
      c.category.toLowerCase().includes(filterCategory.toLowerCase())
    );
  }
  return FALLBACK_DEMO_COURSES;
}

export async function getCourseBySlug(slug: string) {
  try {
    const course = await prisma.course.findUnique({
      where: { slug },
      include: {
        instructor: {
          select: {
            name: true,
            profile: { select: { bio: true, headline: true, avatarUrl: true } },
          },
        },
        modules: {
          orderBy: { order: "asc" },
          include: {
            lessons: {
              orderBy: { order: "asc" },
              select: {
                id: true,
                title: true,
                order: true,
                durationSec: true,
                isFree: true,
              },
            },
          },
        },
      },
    });

    if (course) return course;
  } catch {
    // Graceful offline fallback
  }

  // Fallback demo course detail
  const fallback = FALLBACK_DEMO_COURSES.find((c) => c.slug === slug);
  if (!fallback) return null;

  return {
    id: fallback.id,
    title: fallback.title,
    slug: fallback.slug,
    subtitle: fallback.subtitle,
    description: `Master English step-by-step with practical speaking drills, video explanations, downloadable PDFs, and live weekend instructor interactive classes. Designed specifically for native Bengali speakers targeting fluency and international test scores.`,
    price: fallback.price,
    category: fallback.category,
    level: fallback.level,
    thumbnailUrl: fallback.thumbnailUrl,
    instructor: {
      name: fallback.instructorName,
      profile: {
        headline: "Lead English Instructor & Curriculum Specialist",
        bio: "Over 8 years of experience training professionals, university candidates, and IELTS aspirants in Bangladesh.",
        avatarUrl: null,
      },
    },
    modules: [
      {
        id: "mod_01",
        title: "Module 1: Sound Foundations & Overcoming Hesitation",
        order: 1,
        lessons: [
          { id: "les_01", title: "1.1 The Psychology of Speaking Without Fear", order: 1, durationSec: 720, isFree: true },
          { id: "les_02", title: "1.2 Common Pronunciation Traps for Bengali Speakers", order: 2, durationSec: 900, isFree: true },
          { id: "les_03", title: "1.3 Everyday Conversation Frameworks", order: 3, durationSec: 1200, isFree: false },
        ],
      },
      {
        id: "mod_02",
        title: "Module 2: Sentence Structure & Spontaneous Responses",
        order: 2,
        lessons: [
          { id: "les_04", title: "2.1 Connecting Words & Discourse Markers", order: 1, durationSec: 850, isFree: false },
          { id: "les_05", title: "2.2 Real-life Roleplay & Interactive Dialogue Practice", order: 2, durationSec: 1100, isFree: false },
        ],
      },
    ],
  };
}
