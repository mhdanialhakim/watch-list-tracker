import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/*
 * Loading placeholders shaped like the real content, so the page doesn't jump when data
 * arrives. Blocks are lighter navy with a gentle shimmer (static under prefers-reduced-motion,
 * see `skeleton-shimmer` in globals.css). Screen readers hear one "Loading…" per region; the
 * blocks themselves are hidden from them.
 */
function LoadingRegion({
  label = "Loading…",
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="contents">
        {children}
      </div>
    </div>
  );
}

/** Mirrors EntryCard: cover, title, badge + category, and the Ep / +1 / Edit cluster. */
export function EntryCardSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-xl glass-list p-4">
      <Skeleton className="h-[60px] w-[40px] shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-2/5" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-20" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="hidden h-4 w-12 sm:block" />
        <Skeleton className="h-7 w-9" />
        <Skeleton className="h-7 w-10" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <LoadingRegion label="Loading your watch list…" className="flex flex-col gap-6">
      {/* Toolbar: search, then Filters + Sort (side by side from sm up). */}
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-11 w-full rounded-lg sm:w-auto sm:flex-1 sm-fine:h-9" />
        <Skeleton className="h-11 flex-1 rounded-lg sm:w-24 sm:flex-none sm-fine:h-9" />
        <Skeleton className="h-11 flex-1 rounded-lg sm:w-36 sm:flex-none sm-fine:h-9" />
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="flex flex-col gap-2">
          {[0, 1, 2, 3].map((i) => (
            <EntryCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}

/** Mirrors the stats page: number tiles, then sections of labelled bars. */
export function StatsSkeleton() {
  return (
    <LoadingRegion label="Loading your stats…" className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex flex-col gap-2 rounded-xl glass-list p-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-7 w-12" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-4 rounded-xl glass-list p-5">
            <Skeleton className="h-5 w-32" />
            {[0, 1, 2, 3].map((j) => (
              <div key={j} className="flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <Skeleton className={cn("h-4", j % 2 ? "w-16" : "w-24")} />
                  <Skeleton className="h-4 w-6" />
                </div>
                <Skeleton className="h-1.5 w-full rounded-full" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

/** Mirrors CategoryRow: name + count, then Rename / Delete buttons. */
export function CategoriesSkeleton() {
  return (
    <LoadingRegion label="Loading your categories…" className="flex flex-col gap-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl glass-list p-3 pl-4">
          <div className="flex flex-1 items-baseline gap-2">
            <Skeleton className={cn("h-4", i % 2 ? "w-24" : "w-36")} />
            <Skeleton className="h-3.5 w-14" />
          </div>
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-7 w-14" />
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Generic form placeholder: label + input rows, then the submit button. */
export function FormSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <LoadingRegion className="flex flex-col gap-5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
      ))}
      <Skeleton className="h-9 w-32 rounded-lg" />
    </LoadingRegion>
  );
}
