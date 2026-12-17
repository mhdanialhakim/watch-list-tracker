"use client";

import { useOptimistic, useState, useTransition } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { localToday } from "@/lib/dates";
import { incrementEpisode } from "@/lib/entries/actions";
import type { WatchStatus } from "@/lib/entries/status";
import { notify } from "@/lib/notify";

type EpisodeProgressProps = {
  id: string;
  title: string;
  currentEpisode: number;
  totalEpisodes: number | null;
  status: WatchStatus;
  /** The Edit link, shown left of +1 so the card's actions sit side by side. */
  editAction?: React.ReactNode;
};

/**
 * The card's progress row: icy-blue bar + "Ep 7 / 12 · 58%" + the +1 button, all driven by ONE
 * optimistic episode number, so a +1 moves the bar and the text instantly.
 *
 * useOptimistic: while the action runs, React shows `currentEpisode + 1`. When it finishes,
 * React drops the optimistic value and shows the server's value again: the new number on
 * success, the old one on failure (that's the rollback; no manual undo). Failures also get a toast.
 *
 * Bar rules: none when the total is unknown (no honest percentage), full when completed.
 */
export function EpisodeProgress({
  id,
  title,
  currentEpisode,
  totalEpisodes,
  status,
  editAction,
}: EpisodeProgressProps) {
  const [episode, setOptimisticEpisode] = useOptimistic(currentEpisode);
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const completed = status === "completed";
  const atTotal = totalEpisodes !== null && episode >= totalEpisodes;
  const nextIsLast = totalEpisodes !== null && currentEpisode + 1 === totalEpisodes;
  const percent =
    totalEpisodes !== null && totalEpisodes > 0
      ? Math.min(100, Math.round((episode / totalEpisodes) * 100))
      : null;
  const barValue = completed ? 100 : percent;

  function send(complete: boolean) {
    startTransition(async () => {
      setOptimisticEpisode(currentEpisode + 1);
      try {
        const result = await incrementEpisode({
          id,
          // Compare-and-swap uses the SERVER value we were rendered with, not the optimistic one.
          expectedEpisode: currentEpisode,
          complete,
          today: localToday(),
        });
        if (!result.ok) notify.error("Couldn't add episode", result.error);
      } catch {
        // The request itself failed (offline, server down). The optimistic number still rolls back.
        notify.error("Couldn't add episode", "Check your connection and try again.");
      }
    });
  }

  function handleClick() {
    // Reaching the final episode: ask before marking it completed.
    if (nextIsLast && !completed) setConfirmOpen(true);
    else send(false);
  }

  // `contents`: this wrapper adds no box, so the progress row and the actions group become grid
  // items of the card itself and the card places them (see the grid areas in entry-card.tsx).
  return (
    <div className="contents">
      <div className="flex min-w-0 items-center gap-3 [grid-area:progress]">
        {barValue !== null && (
          <Progress
            value={barValue}
            aria-label={`${title} progress`}
            getAriaValueText={() =>
              totalEpisodes !== null
                ? `${episode} of ${totalEpisodes} episodes`
                : `Completed, ${episode} episodes`
            }
            className="w-auto min-w-12 flex-1 gap-0 sm:max-w-40"
          />
        )}
        <span className="text-sm whitespace-nowrap tabular-nums" aria-live="polite">
          Ep {episode}
          {totalEpisodes !== null && (
            <span className="text-muted-foreground">
              {" "}
              / {totalEpisodes}
              <span className="hidden sm:inline"> · {percent}%</span>
            </span>
          )}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2 justify-self-end [grid-area:actions]">
        {editAction}
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="highlight-soft"
                onClick={handleClick}
                // Disabled while saving (so a fast second click can't race) and at the last episode.
                // The number moves instantly (optimistic); the spinner just shows it's still saving.
                loading={pending}
                loadingText="Saving"
                disabled={atTotal}
                aria-label={`Mark next episode of ${title} as watched`}
                className="h-11 min-w-11 px-3 tabular-nums sm-fine:h-8 sm-fine:min-w-10"
              >
                +1
              </Button>
            }
          />
          {/* Hover/keyboard focus only (Base UI tooltips skip touch, where a tap is the action). */}
          <TooltipContent side="top">
            {atTotal ? "All episodes watched" : `Mark episode ${episode + 1} as watched`}
          </TooltipContent>
        </Tooltip>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        {/* Three buttons need more room than the default max-w-sm to sit on one row. */}
        <AlertDialogContent className="data-[size=default]:sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Last episode! Mark as completed?</AlertDialogTitle>
            <AlertDialogDescription>
              That&apos;s episode {totalEpisodes} of {totalEpisodes} of &ldquo;{title}&rdquo;.
              Completing sets the status to Completed and the finish date to today.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              variant="outline"
              onClick={() => {
                setConfirmOpen(false);
                send(false);
              }}
            >
              Just add the episode
            </Button>
            <AlertDialogAction
              variant="highlight"
              onClick={() => {
                setConfirmOpen(false);
                send(true);
              }}
            >
              Mark completed
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
