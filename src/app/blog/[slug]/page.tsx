import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { getPostBySlug, getAllPosts } from "@/lib/blog";
import { Calendar, Clock, User, ArrowLeft, ArrowRight, Share2, BookOpen } from "lucide-react";

interface BlogPostPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export function generateStaticParams() {
  return getAllPosts().map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    return {
      title: "Article Not Found — FunBees English",
    };
  }

  return {
    title: `${post.title} — FunBees English Blog`,
    description: post.excerpt,
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const formattedDate = new Date(post.publishedAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const otherPosts = getAllPosts()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 2);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Article Header Container */}
        <article className="container mx-auto px-4 py-10 sm:px-6 max-w-4xl">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-6">
            <Link href="/" className="hover:text-amber-600 transition">
              Home
            </Link>
            <span>/</span>
            <Link href="/blog" className="hover:text-amber-600 transition">
              Blog
            </Link>
            <span>/</span>
            <span className="text-slate-800 font-medium truncate max-w-xs">{post.title}</span>
          </div>

          <div className="space-y-4">
            <div className="inline-block">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                {post.category}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
              {post.title}
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed pt-1">
              {post.excerpt}
            </p>

            {/* Author & Meta Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-y border-slate-200 py-4 mt-6 text-xs text-slate-500">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-white shadow-sm">
                  {post.author.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-slate-900 text-sm">{post.author}</p>
                  <p className="text-[11px] text-slate-500">FunBees English Instructor</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  {formattedDate}
                </span>
                <span>&bull;</span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-slate-400" />
                  {post.readMinutes} min read
                </span>
              </div>
            </div>
          </div>

          {/* Featured Hero Image */}
          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 shadow-sm aspect-video w-full bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.coverImageUrl}
              alt={post.title}
              width={1200}
              height={675}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>

          {/* Article Text Content (Plain text nodes, zero dangerouslySetInnerHTML for strict XSS safety) */}
          <div className="mt-10 space-y-6 text-slate-700 leading-relaxed text-base sm:text-lg">
            {post.body.map((paragraph, index) => (
              <p key={index} className="leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>

          {/* Author Bio Box */}
          <div className="mt-12 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6 shadow-sm">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xl font-bold text-amber-800">
              {post.author.charAt(0)}
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base">Written by {post.author}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Instructor and curriculum contributor at FunBees English. Dedicated to helping Bengali native speakers master natural speaking cadence, clear pronunciation, and high-scoring IELTS skills.
              </p>
            </div>
          </div>

          {/* Navigation & Course Promotion CTA */}
          <div className="mt-12 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 p-8 text-white shadow-md flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-left">
              <span className="text-xs uppercase font-bold tracking-wider text-amber-100">
                Ready to Accelerate Your Fluency?
              </span>
              <h3 className="text-2xl font-bold">Enroll in Interactive Live Spoken Courses</h3>
              <p className="text-xs text-amber-100 max-w-md">
                Practice daily speech drills, overcome hesitations, and join weekend live speaking clinics with certified trainers.
              </p>
            </div>

            <Link
              href="/courses"
              className="shrink-0 rounded-xl bg-white px-5 py-3 text-xs font-bold text-slate-900 shadow-md hover:bg-amber-50 transition"
            >
              Browse Courses &rarr;
            </Link>
          </div>

          {/* Related Articles */}
          {otherPosts.length > 0 && (
            <div className="mt-12 border-t border-slate-200 pt-8">
              <h3 className="text-lg font-bold text-slate-900 mb-6">More Articles from FunBees</h3>
              <div className="grid gap-6 sm:grid-cols-2">
                {otherPosts.map((related) => (
                  <Link
                    key={related.slug}
                    href={`/blog/${related.slug}`}
                    className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider">
                        {related.category}
                      </span>
                      <h4 className="mt-1 text-sm font-bold text-slate-900 group-hover:text-amber-600 transition">
                        {related.title}
                      </h4>
                      <p className="mt-2 text-xs text-slate-500 line-clamp-2">
                        {related.excerpt}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 pt-3">
                      <span>{related.author}</span>
                      <span>{related.readMinutes} min read</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Back to Blog Link */}
          <div className="mt-10 text-center">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-amber-600 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to all blog articles
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
