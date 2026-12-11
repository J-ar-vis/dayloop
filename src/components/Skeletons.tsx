export function ChecklistSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading checklist">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
            <div className="h-3.5 w-24 rounded bg-slate-800" />
            <div className="h-2 w-full rounded bg-slate-800" />
            <div className="h-3 w-32 rounded bg-slate-800/80" />
          </div>
        ))}
      </div>
      <div className="space-y-2.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3.5"
          >
            <div className="flex items-center gap-3">
              <div className="h-5 w-5 rounded bg-slate-800" />
              <div className="space-y-1.5">
                <div className="h-4 w-44 rounded bg-slate-800" />
                <div className="h-3 w-28 rounded bg-slate-800/70" />
              </div>
            </div>
            <div className="h-7 w-16 rounded-lg bg-slate-800" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function GridSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading content">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
            <div className="h-3 w-20 rounded bg-slate-800" />
            <div className="h-6 w-14 rounded bg-slate-800" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-10 w-full rounded-lg bg-slate-800/75" />
        ))}
      </div>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
            <div className="h-3 w-24 rounded bg-slate-800" />
            <div className="h-7 w-20 rounded bg-slate-800" />
            <div className="h-2.5 w-32 rounded bg-slate-800/70" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 h-44" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 h-72" />
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 h-72" />
      </div>
    </div>
  )
}
