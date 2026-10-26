export default function StudentLoading() {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header Skeleton */}
      <header className="border-b bg-white">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <div className="h-9 w-9 rounded-lg bg-slate-200 animate-pulse" />
            <div className="h-4 w-28 rounded bg-slate-200 animate-pulse" />
            <div className="h-4 w-px bg-slate-200" />
            <div className="h-4 w-32 rounded bg-slate-200 animate-pulse" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-slate-200 animate-pulse" />
            <div className="h-4 w-20 rounded bg-slate-200 animate-pulse" />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 sm:px-6 space-y-8 animate-pulse">
        {/* Welcome banner skeleton */}
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-lg bg-slate-200" />
          <div className="h-4 w-96 rounded bg-slate-200" />
        </div>

        {/* 4 Metric Tiles Skeleton */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="h-4 w-20 rounded bg-slate-200" />
                <div className="h-8 w-8 rounded-lg bg-slate-100" />
              </div>
              <div className="h-8 w-14 rounded bg-slate-200" />
              <div className="h-3 w-28 rounded bg-slate-100" />
            </div>
          ))}
        </div>

        {/* Active Enrolled Courses Skeleton */}
        <div className="space-y-4">
          <div className="h-6 w-48 rounded bg-slate-200" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
              >
                <div className="h-4 w-20 rounded-full bg-slate-200" />
                <div className="h-6 w-5/6 rounded bg-slate-200" />
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <div className="h-3 w-16 rounded bg-slate-200" />
                    <div className="h-3 w-10 rounded bg-slate-200" />
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100" />
                </div>
                <div className="pt-2">
                  <div className="h-9 w-full rounded-xl bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
