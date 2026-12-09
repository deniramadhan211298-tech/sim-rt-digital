"use client";

export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-emerald-500/15 bg-[#10241c]/60 p-4"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="h-4 w-44 rounded-md skeleton-shimmer" />
            <div className="h-5 w-20 rounded-full skeleton-shimmer" />
          </div>
          <div className="mt-3 h-3 w-full rounded-md skeleton-shimmer" />
          <div className="mt-2 h-3 w-2/3 rounded-md skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}
