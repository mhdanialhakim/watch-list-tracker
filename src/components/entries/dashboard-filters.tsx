"use client";

import { SlidersHorizontalIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CategoryOption } from "@/lib/entries/queries";
import { STATUS_LABELS } from "@/lib/entries/status";
import { cn } from "@/lib/utils";
import {
  dashboardHref,
  SORT_LABELS,
  SORT_OPTIONS,
  type DashboardFilters as Filters,
  type SortOption,
} from "@/lib/validation/dashboard-filters";

import { FilterPanel } from "./filter-panel";
import { SearchBar } from "./search-bar";

const SEARCH_DEBOUNCE_MS = 300;

const SORT_ITEMS = SORT_OPTIONS.map((value) => ({ value, label: SORT_LABELS[value] }));

/** Everything that narrows the list, minus the search text (that one lives in the search box). */
const NO_FILTERS = { status: undefined, category: undefined, tag: undefined, fav: undefined };

type DashboardFiltersProps = {
  /** Current filters, already validated on the server from the URL (single source of truth). */
  filters: Filters;
  categories: CategoryOption[];
  tags: string[];
  /** How many entries match right now (for the phone drawer's "Show N results" button). */
  resultCount: number;
  /** The results list (server-rendered), dimmed while new results load. */
  children: React.ReactNode;
};

export function DashboardFilters({
  filters,
  categories,
  tags,
  resultCount,
  children,
}: DashboardFiltersProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  /** Change some filters -> new URL. push = one history entry, so Back undoes it. */
  function update(changes: Partial<Filters>) {
    startTransition(() => {
      router.push(dashboardHref({ ...filters, ...changes }), { scroll: false });
    });
  }

  // ---- Debounced search ----
  // `text` is what's in the box right now; the URL only changes after typing pauses.
  const urlQuery = filters.q ?? "";
  const [text, setText] = useState(urlQuery);
  // If the URL's q changes from OUTSIDE (Clear all, Back button, a tag link), show it in the box.
  // ("Adjusting state when a prop changes" is done during render, not in an effect.)
  const [lastUrlQuery, setLastUrlQuery] = useState(urlQuery);
  if (urlQuery !== lastUrlQuery) {
    setLastUrlQuery(urlQuery);
    if (urlQuery !== text.trim()) setText(urlQuery);
  }

  useEffect(() => {
    const next = text.trim();
    if (next === urlQuery) return; // nothing to do
    const timer = setTimeout(() => update({ q: next || undefined }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer); // typed again before 300 ms: cancel and restart
    // `update` changes every render; re-running on it would restart the timer for no reason.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, urlQuery]);

  // ---- Active filter chips ----
  const categoryName = categories.find((category) => category.id === filters.category)?.name;
  const chips: { key: string; label: string; clear: Partial<Filters> }[] = [];
  if (filters.status) {
    chips.push({
      key: "status",
      label: STATUS_LABELS[filters.status],
      clear: { status: undefined },
    });
  }
  if (filters.category) {
    chips.push({
      key: "category",
      label: categoryName ?? "Category",
      clear: { category: undefined },
    });
  }
  if (filters.tag) chips.push({ key: "tag", label: `#${filters.tag}`, clear: { tag: undefined } });
  if (filters.fav) chips.push({ key: "fav", label: "★ Favorites", clear: { fav: undefined } });
  const filterCount = chips.length;

  function clearAll() {
    setText("");
    update({ ...NO_FILTERS, q: undefined });
  }

  const panel = (idPrefix: string) => (
    <FilterPanel
      filters={filters}
      categories={categories}
      tags={tags}
      onChange={update}
      idPrefix={idPrefix}
    />
  );

  const triggerLabel = (
    <>
      <SlidersHorizontalIcon aria-hidden="true" />
      Filters
      {filterCount > 0 && (
        <span className="ml-0.5 inline-flex size-5 items-center justify-center rounded-full bg-highlight text-xs text-highlight-foreground tabular-nums">
          {filterCount}
          <span className="sr-only"> active</span>
        </span>
      )}
    </>
  );
  const triggerClass = "h-11 glass sm-fine:h-9";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3" role="search" aria-label="Search and filter entries">
        <div className="flex flex-wrap items-center gap-2">
          <SearchBar value={text} onValueChange={setText} className="w-full sm:w-auto sm:flex-1" />

          {/*
            Popover on desktop, bottom-sheet Drawer on phones. Both triggers are rendered and CSS
            shows one (hidden / sm:inline-flex). That's decided by the stylesheet, so the server and
            the browser render the same HTML (no flash, no hydration mismatch), unlike a JS check
            of the screen width. The popups themselves only mount when opened.
          */}
          <Popover>
            <PopoverTrigger
              render={
                <Button variant="outline" className={cn(triggerClass, "hidden sm:inline-flex")} />
              }
            >
              {triggerLabel}
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-96 glass p-4">
              {panel("filters-popover")}
            </PopoverContent>
          </Popover>

          <Drawer showSwipeHandle>
            <DrawerTrigger
              render={<Button variant="outline" className={cn(triggerClass, "flex-1 sm:hidden")} />}
            >
              {triggerLabel}
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader className="flex-row items-center justify-between pb-2 text-left">
                <DrawerTitle>Filters</DrawerTitle>
                {filterCount > 0 && (
                  <Button
                    variant="ghost"
                    className="-mr-2 h-11 text-muted-foreground"
                    onClick={() => update(NO_FILTERS)}
                  >
                    Reset
                  </Button>
                )}
              </DrawerHeader>
              <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-4">
                {panel("filters-drawer")}
              </div>
              <div className="shrink-0 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <DrawerClose
                  render={
                    <Button
                      variant="highlight"
                      className="h-11 w-full"
                      loading={isPending}
                      loadingText="Updating results"
                    />
                  }
                >
                  Show {resultCount} {resultCount === 1 ? "result" : "results"}
                </DrawerClose>
              </div>
            </DrawerContent>
          </Drawer>

          {/* Sorting isn't filtering, so it stays outside the panel. */}
          <Select
            items={SORT_ITEMS}
            value={filters.sort}
            onValueChange={(value) => update({ sort: value as SortOption })}
          >
            <SelectTrigger
              aria-label="Sort by"
              className="flex-1 glass data-[size=default]:h-11 sm:flex-none sm-fine:data-[size=default]:h-9"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end" alignItemWithTrigger={false}>
              {SORT_ITEMS.map((item) => (
                <SelectItem
                  key={item.value}
                  value={item.value}
                  className="min-h-10 sm-fine:min-h-8"
                >
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Active filters: each chip removes just itself; Clear all also empties the search. */}
        {(filterCount > 0 || filters.q) && (
          <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
            {chips.map((chip) => (
              <li key={chip.key}>
                <Button
                  variant="secondary"
                  onClick={() => update(chip.clear)}
                  aria-label={`Remove filter: ${chip.label}`}
                  // 36px chip, 44px tap area on phones (invisible padding above and below).
                  className="relative h-9 rounded-full pr-2 pl-3 after:absolute after:-inset-y-1 sm-fine:h-8 sm-fine:after:inset-y-0"
                >
                  {chip.label}
                  <XIcon aria-hidden="true" className="text-muted-foreground" />
                </Button>
              </li>
            ))}
            <li>
              <Button
                variant="ghost"
                onClick={clearAll}
                className="relative h-9 text-muted-foreground after:absolute after:-inset-y-1 sm-fine:h-8 sm-fine:after:inset-y-0"
              >
                Clear all
              </Button>
            </li>
          </ul>
        )}
      </div>

      {/* Loading state while the new results arrive: keep the old list, dimmed. */}
      <div
        aria-busy={isPending}
        className={cn("transition-opacity", isPending && "pointer-events-none opacity-50")}
      >
        {children}
      </div>
    </div>
  );
}
