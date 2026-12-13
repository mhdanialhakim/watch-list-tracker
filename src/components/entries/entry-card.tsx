import { PencilIcon } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { STATUS_LABELS, type WatchStatus } from "@/lib/entries/status";
import { cn } from "@/lib/utils";
import { dashboardHref } from "@/lib/validation/dashboard-filters";

import { CoverImage } from "./cover-image";
import { EpisodeProgress } from "./episode-progress";

export type EntryCardData = {
  id: string;
  title: string;
  status: WatchStatus;
  season: number | null;
  current_episode: number;
  total_episodes: number | null;
  is_favorite: boolean;
  tags: string[];
  cover_image_url: string | null;
  category: { name: string } | null;
};

const MAX_TAGS_ON_CARD = 3;

// Icy blue for "watching" (the thing you act on), white for completed, quiet tints for the rest.
// Watching is an outline (icy-blue border + text, 7.5:1 on the card) so a list of cards isn't a
// row of solid blue pills; the solid fill stays for buttons and selected chips.
const STATUS_STYLES: Record<WatchStatus, string> = {
  watching: "border-highlight/70 bg-transparent text-highlight",
  rewatching: "border-highlight/70 bg-transparent text-highlight",
  completed: "bg-primary text-primary-foreground",
  plan_to_watch: "bg-secondary text-secondary-foreground",
  on_hold: "bg-muted text-muted-foreground",
  dropped: "bg-muted text-muted-foreground line-through",
};

// Server Component: only the progress row (+1 button, optimistic bar) needs client JS.
export function EntryCard({ entry }: { entry: EntryCardData }) {
  return (
    // Grid with named areas. Phones: the title gets the full width, the buttons share the
    // progress row. From sm up: the buttons span both rows, centred on the right.
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-xl glass-list p-3 [grid-template-areas:'cover_info_info'_'cover_progress_actions'] sm:gap-x-4 sm:p-4 sm:[grid-template-areas:'cover_info_actions'_'cover_progress_actions']">
      {entry.cover_image_url ? (
        <div className="self-start [grid-area:cover]">
          <CoverImage url={entry.cover_image_url} alt="" width={40} height={60} />
        </div>
      ) : (
        <div
          className="h-[60px] w-[40px] shrink-0 self-start rounded-md bg-muted [grid-area:cover]"
          aria-hidden="true"
        />
      )}
      <div className="flex min-w-0 flex-col gap-1.5 [grid-area:info]">
        <div className="flex items-center gap-2">
          {/* User text is rendered as plain text by React (escaped); never dangerouslySetInnerHTML. */}
          <h3 className="truncate font-medium">{entry.title}</h3>
          {entry.is_favorite && (
            <span aria-label="Favorite" title="Favorite">
              ★
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge className={cn("border-transparent", STATUS_STYLES[entry.status])}>
            {STATUS_LABELS[entry.status]}
          </Badge>
          <span>{entry.category?.name ?? "Uncategorized"}</span>
          {entry.season !== null && <span>· Season {entry.season}</span>}
          {entry.tags.slice(0, MAX_TAGS_ON_CARD).map((tag) => (
            // Each tag links to the dashboard filtered by it (the URL builder encodes it safely).
            <Link
              key={tag}
              href={dashboardHref({ tag })}
              className="rounded-full px-1.5 hover:bg-foreground/10 hover:text-foreground"
            >
              #{tag}
            </Link>
          ))}
          {entry.tags.length > MAX_TAGS_ON_CARD && (
            <span>+{entry.tags.length - MAX_TAGS_ON_CARD}</span>
          )}
        </div>
      </div>
      <EpisodeProgress
        id={entry.id}
        title={entry.title}
        currentEpisode={entry.current_episode}
        totalEpisodes={entry.total_episodes}
        status={entry.status}
        editAction={
          // Rendered here (server) and passed in, so it sits next to +1 in the actions group.
          <Link
            href={`/entries/${entry.id}/edit`}
            className={buttonVariants({
              variant: "outline",
              className: "h-11 min-w-11 sm-fine:h-8 sm-fine:min-w-8",
            })}
            aria-label={`Edit ${entry.title}`}
          >
            <PencilIcon aria-hidden="true" />
            <span className="hidden sm:inline">Edit</span>
          </Link>
        }
      />
    </li>
  );
}
