import { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { getAllPosts } from "@/lib/blog";
import { Calendar, Clock, User, ArrowRight, BookOpen } from "lucide-react";

export const metadata: Metadata = {
  title: "Blog & English Learning Insights — FunBees English",
  description: "Practical guides, pronunciation tips, IELTS strategies, and vocabulary frameworks to accelerate your spoken English fluency.",
};

export default function BlogListingPage() {
  const posts = getAllPosts();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Blog Hero Header */}
        <section className="border-b bg-white py-12 sm:py-16">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                <BookOpen className="h-3.5 w-3.5" />
                FunBees Learning Journal
              </div>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                English Learning Articles &amp; Speaking Insights
              </h1>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Practical language tips, IELTS test breakdowns, pronunciation guides, and communication strategies written by our Cambridge-certified instructors.
              </p>
            </div>
          </div>
        </section>

        {/* Blog Post Grid */}
        <section className="container mx-auto px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => {
              const formattedDate = new Date(post.publishedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });

              return (
                <article
                  key={post.slug}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  <Link href={`/blog/${post.slug}`} className="relative aspect-video w-full overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.coverImageUrl}
                      alt={post.title}
                      width={800}
                      height={450}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition duration-300 hover:scale-105"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="rounded-full bg-slate-900/80 backdrop-blur px-2.5 py-1 text-[11px] font-semibold text-white shadow">
                        {post.category}
                      </span>
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div className="space-y-3">
                      <div className="flex items-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {formattedDate}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {post.readMinutes} min read
                        </span>
                      </div>

                      <h2 className="text-lg font-bold text-slate-900 leading-snug hover:text-amber-600 transition">
                        <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                      </h2>

                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">
                          {post.author.charAt(0)}
                        </div>
                        <span className="text-xs font-medium text-slate-700">{post.author}</span>
                      </div>

                      <Link
                        href={`/blog/${post.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700"
                      >
                        Read article
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
