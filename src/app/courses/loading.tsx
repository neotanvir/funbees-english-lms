import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function CoursesLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 animate-pulse">
        {/* Banner Skeleton */}
        <section className="border-b bg-white py-12">
          <div className="container mx-auto px-4 text-center sm:px-6">
            <div className="mx-auto h-5 w-36 rounded-full bg-slate-200" />
            <div className="mx-auto mt-4 h-9 w-72 sm:w-96 rounded-lg bg-slate-200" />
            <div className="mx-auto mt-3 h-4 w-64 sm:w-80 rounded bg-slate-200" />

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-7 w-20 rounded-full bg-slate-200" />
              ))}
            </div>
          </div>
        </section>

        {/* Course Cards Grid Skeleton */}
        <section className="container mx-auto px-4 py-12 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <div className="h-44 w-full bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-4 w-24 rounded bg-slate-200" />
                  <div className="h-6 w-5/6 rounded bg-slate-200" />
                  <div className="h-3 w-full rounded bg-slate-200" />
                  <div className="h-3 w-4/6 rounded bg-slate-200" />
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div className="h-5 w-20 rounded bg-slate-200" />
                    <div className="h-8 w-24 rounded-lg bg-slate-200" />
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
