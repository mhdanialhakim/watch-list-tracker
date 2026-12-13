import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/skeletons";
import { DashboardFilters } from "@/components/entries/dashboard-filters";
import { EntryCard, type EntryCardData } from "@/components/entries/entry-card";
import { buttonVariants } from "@/components/ui/button";
import {
  ENTRY_CARD_COLUMNS,
  getCategoryOptions,
  requirePageUser,
  uniqueTags,
} from "@/lib/entries/queries";
import {
  escapeLike,
  hasActiveFilters,
  parseDashboardFilters,
  type DashboardFilters as Filters,
} from "@/lib/validation/dashboard-filters";

export const metadata: Metadata = { title: "Dashboard · Watch List Tracker" };

// Static shell (the heading) + everything per-user inside <Suspense>. `searchParams` only exists
// at request time, so it's awaited inside the boundary (Cache Components rule).
export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

type Supabase = Awaited<ReturnType<typeof requirePageUser>>["supabase"];

/** The filtered + sorted list. No user_id filter anywhere: RLS returns only your rows. */
function buildEntriesQuery(supabase: Supabase, f: Filters) {
  let query = supabase.from("watch_entries").select(ENTRY_CARD_COLUMNS);

  if (f.q) query = query.ilike("title", `%${escapeLike(f.q)}%`); // case-insensitive "contains"
  if (f.status) query = query.eq("status", f.status);
  if (f.category) query = query.eq("category_id", f.category);
  if (f.fav) query = query.eq("is_favorite", true);
  if (f.tag) query = query.contains("tags", [f.tag]); // tags array includes this tag

  switch (f.sort) {
    case "title":
      query = query.order("title", { ascending: true });
      break;
    case "rating":
      query = query.order("rating", { ascending: false, nullsFirst: false }); // unrated last
      break;
    case "added":
      query = query.order("created_at", { ascending: false });
      break;
    default:
      query = query.order("updated_at", { ascending: false });
  }
  // Tie-breaker, so entries with equal values keep a stable order between reloads.
  return query.order("id", { ascending: true });
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseDashboardFilters(await searchParams);
  const filtering = hasActiveFilters(filters);
  const { supabase } = await requirePageUser(); // defense in depth, on top of the proxy

  // Independent queries, run in parallel.
  const [entriesResult, continueResult, tagsResult, categories] = await Promise.all([
    buildEntriesQuery(supabase, filters),
    // "Continue watching" only when you're not searching/filtering.
    filtering
      ? Promise.resolve({ data: [] as EntryCardData[], error: null })
      : supabase
          .from("watch_entries")
          .select(ENTRY_CARD_COLUMNS)
          .eq("status", "watching")
          .order("updated_at", { ascending: false })
          .limit(6),
    // Every tag you've used, for the tag dropdown. Cheap at personal scale.
    supabase.from("watch_entries").select("tags"),
    getCategoryOptions(supabase),
  ]);

  // Checking each result separately lets TypeScript know `data` is non-null afterwards.
  if (entriesResult.error || continueResult.error || tagsResult.error) {
    console.error(
      "[db] DashboardContent:",
      entriesResult.error ?? continueResult.error ?? tagsResult.error,
    );
    throw new Error("Could not load your watch list."); // -> (app)/error.tsx
  }

  const entries: EntryCardData[] = entriesResult.data;
  const continueWatching: EntryCardData[] = continueResult.data;
  const tags = uniqueTags(tagsResult.data.map((row) => row.tags));

  // Empty state: nothing tracked at all.
  if (!filtering && entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl glass-list p-12 text-center">
        <h2 className="text-lg font-medium">Nothing tracked yet</h2>
        <p className="max-w-sm text-muted-foreground">
          Add the anime, movie or show you&apos;re watching right now. You only need a title.
        </p>
        <Link href="/entries/new" className={buttonVariants({ variant: "highlight", size: "lg" })}>
          Add your first title
        </Link>
      </div>
    );
  }

  // The search/filter toolbar sits at the TOP, above "Continue watching". Filtering hides that
  // section; with the toolbar above it, nothing jumps under your pointer when the first filter applies.
  return (
    <DashboardFilters
      filters={filters}
      categories={categories}
      tags={tags}
      resultCount={entries.length}
    >
      <div className="flex flex-col gap-10">
        {continueWatching.length > 0 && (
          <section className="flex flex-col gap-3" aria-labelledby="continue-heading">
            <h2 id="continue-heading" className="text-lg font-medium">
              Continue watching
            </h2>
            <ul className="flex flex-col gap-2">
              {continueWatching.map((entry) => (
                <EntryCard key={entry.id} entry={entry} />
              ))}
            </ul>
          </section>
        )}

        <section className="flex flex-col gap-3" aria-labelledby="all-heading">
          <div className="flex items-baseline justify-between">
            <h2 id="all-heading" className="text-lg font-medium">
              {filtering ? "Results" : "Watch list"}
            </h2>
            <span className="text-sm text-muted-foreground" aria-live="polite">
              {entries.length} {entries.length === 1 ? "title" : "titles"}
            </span>
          </div>

          {entries.length === 0 ? (
            // Empty state for a search/filter with no matches.
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
              <p className="text-muted-foreground">Nothing matches these filters.</p>
              <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
                Clear filters
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {entries.map((entry) => (
                <EntryCard key={entry.id} entry={entry} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardFilters>
  );
}
