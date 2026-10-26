import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  MessageSquare,
  Sparkles,
  Star,
  Target,
  Users,
  Video,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { getPublishedCourses } from "@/lib/courses";
import { getAllPosts } from "@/lib/blog";

export const metadata = {
  title: "FunBees English LMS — Learn Spoken English & IELTS Online",
  description: "Master spoken English fluency, IELTS Academic & General Band 7.5+, and grammar foundations with Cambridge-certified instructors in Bangladesh.",
};

export default async function HomePage() {
  const [courses, blogPosts] = await Promise.all([
    getPublishedCourses(),
    Promise.resolve(getAllPosts().slice(0, 3)),
  ]);

  const featuredCourses = courses.slice(0, 3);

  const instructors = [
    {
      name: "Tanvir Ahmad",
      headline: "Cambridge Certified Spoken English Trainer",
      bio: "Twelve years coaching hesitant speakers into confident conversationalists through contextual speaking drills.",
      specialty: "Fluency Accelerator • Accent Training • Conversation",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
    },
    {
      name: "Sharmin Sultana",
      headline: "IELTS 8.5 — Academic & General Trainer",
      bio: "Former examiner-trained tutor specialising in Band 7.5+ Writing templates and spontaneous Speaking cues.",
      specialty: "IELTS Academic • Task 2 Writing • Speaking Rubrics",
      avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80",
    },
    {
      name: "Rafiqul Islam",
      headline: "Grammar & Professional Writing Specialist",
      bio: "Teaches grammar through practical writing that learners actually need in multinational workplaces and correspondence.",
      specialty: "Workplace Correspondence • Sentence Structure • Formal Writing",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80",
    },
  ];

  const testimonials = [
    {
      quote:
        "Before joining the Fluency Accelerator, I used to freeze whenever I had to speak English during company meetings. Within six weeks of daily drills and live clinics, I speak naturally without mentally translating from Bengali.",
      name: "Farhan Rahman",
      role: "Software Engineer, Dhaka",
      course: "Spoken English Fluency Accelerator",
    },
    {
      quote:
        "I needed a minimum Band 7.0 for my Australian university admission. Sharmin Ma'am's Task 2 essay templates and speaking cues helped me secure Band 7.5 on my very first attempt!",
      name: "Nusrat Jahan",
      role: "Graduate Student, Sydney",
      course: "IELTS Academic Band 7.5+ Masterclass",
    },
    {
      quote:
        "The grammar lessons are clear and free of complicated jargon. Rafiqul Sir's corporate email modules immediately improved the clarity and tone of my professional client communications.",
      name: "Kamrul Hasan",
      role: "Operations Manager, Chittagong",
      course: "English Grammar & Writing Foundations",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* 1. Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-amber-50/60 via-white to-slate-50 py-16 sm:py-24">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="text-center lg:col-span-7 lg:text-left">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-semibold text-amber-900">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  Practical Fluency • Cambridge Certified Trainers • IELTS Band 7.5+
                </div>

                <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                  Master Spoken English & Unlock{" "}
                  <span className="text-amber-600">Global Opportunities</span>
                </h1>

                <p className="mx-auto mt-5 max-w-2xl text-base text-slate-600 sm:text-lg lg:mx-0">
                  Overcome speaking hesitation, build natural conversational fluency, and prepare for academic or career success with structured courses, weekly live speaking practice, and verified certifications.
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                  <Link
                    href="/courses"
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-amber-500/20 transition hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
                  >
                    Explore Courses
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/auth/register"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
                  >
                    Start Learning Free
                  </Link>
                </div>

                <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-200 pt-8 text-center sm:text-left">
                  <div>
                    <div className="text-2xl font-extrabold text-slate-900">1,200+</div>
                    <div className="text-xs text-slate-500">Active Learners</div>
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-slate-900">4.9 / 5</div>
                    <div className="text-xs text-slate-500">Learner Rating</div>
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-slate-900">100%</div>
                    <div className="text-xs text-slate-500">Live Speaking Clinics</div>
                  </div>
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-lg lg:col-span-5 lg:max-w-none">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80"
                    alt="Group of diverse learners practicing English conversation in an interactive classroom setting"
                    width={600}
                    height={450}
                    loading="eager"
                    decoding="async"
                    className="h-72 w-full object-cover sm:h-96"
                  />
                  <div className="p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                        <GraduationCap className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">Weekly Live Practice Rooms</div>
                        <div className="text-xs text-slate-500">Join small-group speech drills guided by certified trainers</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Featured Courses */}
        <section className="py-16 sm:py-20">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                  Featured Programs
                </span>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                  Popular English Courses
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Curricula designed for conversational fluency, exam excellence, and professional communication.
                </p>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-600 transition hover:text-amber-700"
              >
                View all courses
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredCourses.map((course) => (
                <div
                  key={course.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="relative aspect-video w-full bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      width={800}
                      height={450}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-3 left-3 rounded-md bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      {course.category}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="text-xs font-medium text-slate-500">
                      Instructor: <span className="font-semibold text-slate-700">{course.instructorName}</span>
                    </div>

                    <h3 className="mt-2 text-lg font-bold text-slate-900 line-clamp-2">
                      {course.title}
                    </h3>
                    <p className="mt-2 text-xs text-slate-600 line-clamp-2">
                      {course.subtitle}
                    </p>

                    <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <BookOpen className="h-4 w-4 text-amber-500" />
                        {course.totalModules} Modules
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4 text-emerald-500" />
                        {course.totalLessons} Lessons
                      </span>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <span className="text-xs text-slate-400">Enrollment Fee</span>
                        <div className="text-lg font-extrabold text-slate-900">
                          ৳{course.price.toLocaleString("en-BD")}
                        </div>
                      </div>
                      <Link
                        href={`/courses/${course.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-600"
                      >
                        Enroll Now
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Why Learn With Us */}
        <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                Why FunBees English
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                A Complete System Designed for Real-World Fluency
              </h2>
              <p className="mt-3 text-sm text-slate-600">
                Traditional classes focus on rote memorization. We train you through daily vocal drills, spontaneous speaking cues, and direct feedback.
              </p>
            </div>

            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 transition hover:shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <MessageSquare className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  Speaking Confidence & Drills
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Overcome speaking hesitation through daily conversational drills, audio models, and chunking patterns designed for non-native speakers.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 transition hover:shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Target className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  IELTS Band 7.5+ Strategies
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Master examiner rubrics, structured Task 2 essay templates, and dynamic Speaking Part 2 cues coached by top scorers.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 transition hover:shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <Video className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  Interactive Live Clinics
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Participate in weekly small-group speech clinics, receive individual pronunciation feedback, and practice real conversation.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 transition hover:shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  Verifiable Certificates
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Finish all video modules, pass the timed assessments, and receive a digital certificate verifiable for academic and career advancement.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. How It Works */}
        <section className="py-16 sm:py-20">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                Simple Pathway
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                How Your English Transformation Unfolds
              </h2>
              <p className="mt-3 text-sm text-slate-600">
                A clear, step-by-step roadmap from initial enrollment to fluent English expression.
              </p>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              <div className="relative rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-lg font-bold text-white shadow-md shadow-amber-500/20">
                  1
                </div>
                <h3 className="mt-6 text-lg font-bold text-slate-900">Choose Your Course</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Select the curriculum aligned with your goals—from foundational conversational fluency to IELTS Academic band preparation.
                </p>
              </div>

              <div className="relative rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-lg font-bold text-white shadow-md shadow-amber-500/20">
                  2
                </div>
                <h3 className="mt-6 text-lg font-bold text-slate-900">Practice Daily & Attend Live Clinics</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Watch structured video modules, complete interactive quizzes, and join weekly live interactive sessions with certified trainers.
                </p>
              </div>

              <div className="relative rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-lg font-bold text-white shadow-md shadow-amber-500/20">
                  3
                </div>
                <h3 className="mt-6 text-lg font-bold text-slate-900">Earn Your Certificate</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Track your mastery through comprehensive module exams and earn a verifiable credential to showcase on your CV and LinkedIn.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Instructor Highlights */}
        <section className="border-t border-slate-200 bg-white py-16 sm:py-20">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                Learn From Certified Mentors
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Meet Your Instructors
              </h2>
              <p className="mt-3 text-sm text-slate-600">
                Learn directly from experienced educators dedicated to helping you achieve practical English fluency.
              </p>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {instructors.map((inst) => (
                <div
                  key={inst.name}
                  className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center transition hover:shadow-md"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={inst.avatarUrl}
                    alt={inst.name}
                    width={600}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    className="h-24 w-24 rounded-full border-2 border-amber-500 object-cover shadow-sm"
                  />
                  <h3 className="mt-4 text-base font-bold text-slate-900">{inst.name}</h3>
                  <div className="mt-1 text-xs font-medium text-amber-600">{inst.headline}</div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{inst.bio}</p>
                  <div className="mt-4 rounded-full bg-amber-100/60 px-3 py-1 text-[11px] font-semibold text-amber-800">
                    {inst.specialty}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Testimonials */}
        <section className="py-16 sm:py-20">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                Student Testimonials
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Real Results from Dedicated Learners
              </h2>
              <p className="mt-3 text-sm text-slate-600">
                Discover how learners across Bangladesh transformed their confidence and careers.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {testimonials.map((testi) => (
                <div
                  key={testi.name}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div>
                    <div className="flex items-center gap-1 text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <p className="mt-4 text-xs italic leading-relaxed text-slate-700">
                      &ldquo;{testi.quote}&rdquo;
                    </p>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <div className="text-sm font-bold text-slate-900">{testi.name}</div>
                    <div className="text-xs text-slate-500">{testi.role}</div>
                    <div className="mt-1 text-[11px] font-semibold text-amber-600">
                      {testi.course}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Latest From the Blog */}
        <section className="border-t border-slate-200 bg-white py-16 sm:py-20">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                  Learning Resources
                </span>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                  Latest Tips & Language Insights
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Practical pronunciation guides, exam strategies, and vocabulary tips from our instructors.
                </p>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-600 transition hover:text-amber-700"
              >
                Explore all articles
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {blogPosts.map((post) => (
                <div
                  key={post.slug}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="relative aspect-video w-full bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.coverImageUrl}
                      alt={post.title}
                      width={800}
                      height={450}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-3 left-3 rounded-md bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      {post.category}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{post.author}</span>
                      <span>•</span>
                      <span>{post.readMinutes} min read</span>
                    </div>

                    <Link href={`/blog/${post.slug}`} className="mt-2 group">
                      <h3 className="text-base font-bold text-slate-900 transition group-hover:text-amber-600 line-clamp-2">
                        {post.title}
                      </h3>
                    </Link>

                    <p className="mt-2 text-xs text-slate-600 line-clamp-2">
                      {post.excerpt}
                    </p>

                    <div className="mt-4 pt-2">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 hover:text-amber-700"
                      >
                        Read article
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Closing CTA Band */}
        <section className="bg-gradient-to-r from-amber-500 to-amber-600 py-16 text-white sm:py-20">
          <div className="container mx-auto px-4 text-center sm:px-6">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Ready to Speak English with Unshakable Confidence?
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base text-amber-100 sm:text-lg">
              Join hundreds of motivated learners elevating their communication, careers, and academic prospects with FunBees English LMS.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-amber-600 shadow-md transition hover:bg-amber-50"
              >
                Browse All Courses
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-white/80 bg-transparent px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Create Free Account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
