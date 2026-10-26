import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function BlogLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 animate-pulse">
        {/* Blog Hero Header Skeleton */}
        <section className="border-b bg-white py-12 sm:py-16">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="max-w-2xl space-y-4">
              <div className="h-5 w-40 rounded-full bg-slate-200" />
              <div className="h-10 w-4/5 rounded-lg bg-slate-200" />
              <div className="h-4 w-full rounded bg-slate-200" />
              <div className="h-4 w-3/4 rounded bg-slate-200" />
            </div>
          </div>
        </section>

        {/* Blog Cards Grid Skeleton */}
        <section className="container mx-auto px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <div className="aspect-video w-full bg-slate-200" />
                <div className="p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-16 rounded bg-slate-200" />
                    <div className="h-4 w-20 rounded bg-slate-200" />
                  </div>
                  <div className="h-6 w-5/6 rounded bg-slate-200" />
                  <div className="h-3.5 w-full rounded bg-slate-200" />
                  <div className="h-3.5 w-2/3 rounded bg-slate-200" />
                  <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                    <div className="h-4 w-28 rounded bg-slate-200" />
                    <div className="h-4 w-20 rounded bg-slate-200" />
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
