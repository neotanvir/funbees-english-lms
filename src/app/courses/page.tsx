import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { getPublishedCourses } from "@/lib/courses";
import { BookOpen, Clock, User, ArrowRight, Search } from "lucide-react";

export const metadata = {
  title: "Course Catalog — FunBees English LMS",
  description: "Browse interactive Spoken English, IELTS, and grammar courses taught by certified instructors.",
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const selectedCategory = params.category || "All";
  const courses = await getPublishedCourses(selectedCategory);

  const categories = ["All", "Spoken", "IELTS", "Grammar"];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Banner */}
        <section className="border-b bg-white py-12">
          <div className="container mx-auto px-4 text-center sm:px-6">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              Structured Learning Paths
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Explore FunBees English Courses
            </h1>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
              Interactive video lessons, downloadable materials, weekly live classes, and verified certificate upon completion.
            </p>

            {/* Category Filter Pills */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat}
                  href={`/courses${cat === "All" ? "" : `?category=${cat}`}`}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    selectedCategory.toLowerCase() === cat.toLowerCase()
                      ? "bg-amber-500 text-white shadow-sm"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {cat === "All" ? "All Courses" : cat}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Course Cards Grid */}
        <section className="container mx-auto px-4 py-12 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <div
                key={course.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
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
                  <span className="absolute top-3 left-3 rounded-md bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                    {course.category}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <User className="h-3.5 w-3.5" />
                    <span>{course.instructorName}</span>
                  </div>

                  <h3 className="mt-2 text-base font-bold text-slate-900 line-clamp-2">
                    {course.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                    {course.subtitle}
                  </p>

                  <div className="mt-4 flex items-center gap-4 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-amber-500" />
                      {course.totalModules} Modules
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-emerald-500" />
                      {course.totalLessons} Lessons
                    </span>
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-slate-400">
                        Course Fee
                      </span>
                      <p className="text-base font-extrabold text-slate-900">
                        ৳{course.price.toLocaleString("en-BD")} <span className="text-xs font-normal text-slate-500">BDT</span>
                      </p>
                    </div>

                    <Link
                      href={`/courses/${course.slug}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-600"
                    >
                      View Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
