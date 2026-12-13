"use client";

import { useState } from "react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export type ChoiceOption = { value: string; label: string; ariaLabel?: string };

type ToggleChoiceProps = {
  /** Form field name: the value is submitted through a hidden input. Leave out outside forms. */
  name?: string;
  options: ChoiceOption[];
  /** Uncontrolled start value (forms). */
  defaultValue?: string;
  /** Controlled value (e.g. from the URL). With this, the parent owns the state via onValueChange. */
  value?: string;
  /** id of the visible label, so the group is announced with it. */
  labelledBy: string;
  /** Pressing the selected option again clears it (submits ""). Off = one is always selected. */
  allowDeselect?: boolean;
  onValueChange?: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  itemClassName?: string;
};

/**
 * Single-choice chips on shadcn's ToggleGroup (Base UI): arrow keys move between options,
 * Space/Enter selects, the selected one gets aria-pressed and turns icy-blue (an active state).
 * ToggleGroup has no form support of its own, so one hidden input carries the value for the
 * Server Action. Works uncontrolled (defaultValue, in forms) or controlled (value + onValueChange).
 */
export function ToggleChoice({
  name,
  options,
  defaultValue = "",
  value: controlledValue,
  labelledBy,
  allowDeselect = false,
  onValueChange,
  invalid,
  describedBy,
  className,
  itemClassName,
}: ToggleChoiceProps) {
  const [ownValue, setOwnValue] = useState(defaultValue);
  const value = controlledValue ?? ownValue;

  return (
    <>
      <ToggleGroup
        variant="outline"
        value={value ? [value] : []}
        onValueChange={(next) => {
          const selected = next[0] ?? "";
          if (selected === "" && !allowDeselect) return; // keep one selected
          setOwnValue(selected);
          onValueChange?.(selected);
        }}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className={cn("w-full flex-wrap", className)}
      >
        {options.map((option) => (
          <ToggleGroupItem
            key={option.value}
            value={option.value}
            aria-label={option.ariaLabel}
            className={cn(
              "h-11 rounded-full px-4 sm-fine:h-9",
              "hover:bg-foreground/8 active:bg-foreground/12",
              "aria-pressed:border-transparent aria-pressed:bg-highlight aria-pressed:text-highlight-foreground aria-pressed:hover:bg-highlight aria-pressed:hover:brightness-95",
              "focus-visible:ring-ring/60",
              invalid && "border-destructive/60",
              itemClassName,
            )}
          >
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {name && <input type="hidden" name={name} value={value} />}
    </>
  );
}
