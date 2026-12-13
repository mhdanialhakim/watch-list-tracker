"use client";

import { StarIcon } from "lucide-react";

import { ToggleChoice } from "@/components/toggle-choice";
import { Toggle } from "@/components/ui/toggle";
import type { CategoryOption } from "@/lib/entries/queries";
import { STATUS_LABELS, WATCH_STATUSES, type WatchStatus } from "@/lib/entries/status";
import type { DashboardFilters as Filters } from "@/lib/validation/dashboard-filters";

type FilterPanelProps = {
  filters: Filters;
  categories: CategoryOption[];
  tags: string[];
  onChange: (changes: Partial<Filters>) => void;
  /** Prefix for label ids: the panel is rendered twice (popover + drawer), ids must stay unique. */
  idPrefix: string;
};

function Section({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span id={id} className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </span>
      {children}
    </div>
  );
}

/**
 * What's inside the Filters popover (desktop) and drawer (phone): one component, two containers.
 * Every chip is a deselectable single choice; a change applies right away (new URL), so the list
 * behind updates live and Back undoes it.
 */
export function FilterPanel({ filters, categories, tags, onChange, idPrefix }: FilterPanelProps) {
  return (
    <div className="flex flex-col gap-5">
      <Section id={`${idPrefix}-status`} label="Status">
        <ToggleChoice
          labelledBy={`${idPrefix}-status`}
          allowDeselect
          value={filters.status ?? ""}
          options={WATCH_STATUSES.map((status) => ({
            value: status,
            label: STATUS_LABELS[status],
          }))}
          onValueChange={(value) => onChange({ status: (value || undefined) as WatchStatus })}
        />
      </Section>

      {categories.length > 0 && (
        <Section id={`${idPrefix}-category`} label="Category">
          <ToggleChoice
            labelledBy={`${idPrefix}-category`}
            allowDeselect
            value={filters.category ?? ""}
            options={categories.map((category) => ({ value: category.id, label: category.name }))}
            onValueChange={(value) => onChange({ category: value || undefined })}
          />
        </Section>
      )}

      {tags.length > 0 && (
        <Section id={`${idPrefix}-tag`} label="Tag">
          {/* Many tags scroll inside the panel instead of making it endless. */}
          <div className="max-h-40 overflow-y-auto overscroll-contain">
            <ToggleChoice
              labelledBy={`${idPrefix}-tag`}
              allowDeselect
              value={filters.tag ?? ""}
              options={tags.map((tag) => ({ value: tag, label: `#${tag}` }))}
              onValueChange={(value) => onChange({ tag: value || undefined })}
            />
          </div>
        </Section>
      )}

      <Section id={`${idPrefix}-more`} label="More">
        <Toggle
          variant="outline"
          pressed={Boolean(filters.fav)}
          onPressedChange={(pressed) => onChange({ fav: pressed ? "1" : undefined })}
          className="h-11 self-start rounded-full px-4 aria-pressed:border-transparent aria-pressed:bg-highlight aria-pressed:text-highlight-foreground aria-pressed:hover:bg-highlight aria-pressed:hover:brightness-95 sm-fine:h-9 aria-pressed:[&_svg]:fill-current"
        >
          <StarIcon aria-hidden="true" />
          Favorites only
        </Toggle>
      </Section>
    </div>
  );
}
