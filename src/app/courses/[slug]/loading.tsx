import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function CourseDetailLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 animate-pulse">
        {/* Header Hero Skeleton */}
        <section className="bg-slate-900 py-12 text-white sm:py-16">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-3 lg:items-center">
              <div className="lg:col-span-2 space-y-4">
                <div className="h-5 w-24 rounded-full bg-slate-700" />
                <div className="h-9 w-4/5 rounded-lg bg-slate-700" />
                <div className="h-5 w-3/5 rounded bg-slate-700" />
                <div className="pt-4 flex items-center gap-6">
                  <div className="h-4 w-32 rounded bg-slate-700" />
                  <div className="h-4 w-28 rounded bg-slate-700" />
                </div>
              </div>
              <div className="hidden lg:block">
                <div className="h-44 w-full rounded-2xl bg-slate-800" />
              </div>
            </div>
          </div>
        </section>

        {/* Content & Sidebar Skeleton */}
        <section className="container mx-auto px-4 py-12 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                <div className="h-6 w-40 rounded bg-slate-200" />
                <div className="h-4 w-full rounded bg-slate-200" />
                <div className="h-4 w-5/6 rounded bg-slate-200" />
              </div>

              {/* Module Accordion Skeletons */}
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="h-5 w-48 rounded bg-slate-200" />
                      <div className="h-4 w-16 rounded bg-slate-200" />
                    </div>
                    <div className="space-y-2 pt-2">
                      <div className="h-9 w-full rounded-lg bg-slate-100" />
                      <div className="h-9 w-full rounded-lg bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sticky Pricing Sidebar Skeleton */}
            <div>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="h-8 w-28 rounded bg-slate-200" />
                <div className="h-11 w-full rounded-xl bg-slate-200" />
                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <div className="h-4 w-40 rounded bg-slate-200" />
                  <div className="h-4 w-48 rounded bg-slate-200" />
                  <div className="h-4 w-36 rounded bg-slate-200" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
