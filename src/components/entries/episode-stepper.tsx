"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Input } from "@/components/ui/input";

type EpisodeStepperProps = {
  defaultCurrent?: string;
  defaultTotal?: string;
  currentInvalid?: boolean;
  totalInvalid?: boolean;
  /** ids of the error/hint elements to announce with the inputs. */
  describedBy?: string;
};

const toInt = (value: string) => (/^\d+$/.test(value.trim()) ? Number(value) : null);

// Number inputs without the browser's tiny spin arrows (the − / + buttons replace them).
const NUMBER_INPUT =
  "h-11 w-16 text-center tabular-nums [appearance:textfield] sm-fine:h-9 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

/**
 * "[− 7 +] of 12" and "Ep 7 / 12 · 58%", built on shadcn's ButtonGroup. The two inputs keep their
 * names (current_episode, total_episodes), so the form submits them exactly as before; − / + only
 * change the current one and you can still type either number. Never below 0, and + stops at
 * the total when it's known (the server checks the same rule).
 */
export function EpisodeStepper({
  defaultCurrent = "0",
  defaultTotal = "",
  currentInvalid,
  totalInvalid,
  describedBy,
}: EpisodeStepperProps) {
  const [current, setCurrent] = useState(defaultCurrent);
  const [total, setTotal] = useState(defaultTotal);

  const currentNumber = toInt(current) ?? 0;
  const totalNumber = toInt(total);
  const atMax = totalNumber !== null && currentNumber >= totalNumber;
  const percent =
    totalNumber && totalNumber > 0
      ? Math.min(100, Math.round((currentNumber / totalNumber) * 100))
      : null;

  const step = (delta: number) => setCurrent(String(Math.max(0, currentNumber + delta)));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <ButtonGroup aria-label="Current episode">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 sm-fine:size-9"
            onClick={() => step(-1)}
            disabled={currentNumber <= 0}
            aria-label="One episode less"
            aria-controls="current_episode"
          >
            <MinusIcon />
          </Button>
          <Input
            id="current_episode"
            name="current_episode"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
            aria-label="Current episode"
            aria-invalid={currentInvalid}
            aria-describedby={describedBy}
            className={`${NUMBER_INPUT} flex-none`}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 sm-fine:size-9"
            onClick={() => step(1)}
            disabled={atMax}
            aria-label="One episode more"
            aria-controls="current_episode"
          >
            <PlusIcon />
          </Button>
        </ButtonGroup>

        <span className="text-sm text-muted-foreground">of</span>

        <Input
          id="total_episodes"
          name="total_episodes"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={total}
          onChange={(event) => setTotal(event.target.value)}
          placeholder="?"
          aria-label="Total episodes"
          aria-invalid={totalInvalid}
          aria-describedby={describedBy}
          className={NUMBER_INPUT}
        />
      </div>

      <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
        Ep {currentNumber}
        {totalNumber !== null ? ` / ${totalNumber}` : ""}
        {percent !== null ? ` · ${percent}%` : " · total unknown"}
      </p>
    </div>
  );
}
