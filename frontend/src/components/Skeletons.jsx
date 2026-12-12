export function Shimmer({ className = '' }) {
  return (
    <div className={`relative overflow-hidden bg-blood-100/70 ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/70 to-transparent" />
    </div>
  );
}

// Placeholder for the signed-in pages while their code loads.
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading page" className="space-y-10">
      <div className="grid items-center gap-8 md:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <Shimmer className="h-7 w-40 rounded-full" />
          <Shimmer className="h-16 w-4/5 rounded-2xl" />
          <Shimmer className="h-5 w-3/5 rounded-full" />
        </div>
        <Shimmer className="hidden aspect-square w-48 justify-self-center rounded-full md:block" />
      </div>
      <div className="flex flex-col gap-5 lg:flex-row">
        <Shimmer className="h-80 rounded-[1.75rem] lg:flex-1" />
        <Shimmer className="h-80 rounded-[1.75rem] lg:flex-1" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

// Placeholder for the Register/Login area.
export function FormSkeleton() {
  return (
    <div role="status" aria-label="Loading form" className="space-y-4">
      <Shimmer className="h-4 w-28 rounded-full" />
      <Shimmer className="h-10 w-3/4 rounded-2xl" />
      <Shimmer className="h-14 rounded-2xl" />
      <Shimmer className="h-14 rounded-2xl" />
      <Shimmer className="h-12 rounded-full" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
