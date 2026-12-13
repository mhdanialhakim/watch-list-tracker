"use client";

import { InfoIcon } from "lucide-react";
import { useRef, useState } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * A small (i) next to a field label that shows help text in a Tooltip, instead of a line of text
 * under the input.
 *
 * - Mouse: hover. Keyboard: focus the (i). Touch: tap toggles it (Base UI tooltips ignore touch on
 *   their own, so without this the hint would be unreachable on phones).
 * - The same text is also rendered visually hidden with `id`: point the input's
 *   `aria-describedby` at it so screen readers read the hint without opening anything.
 */
export function FieldHint({
  id,
  label,
  children,
}: {
  /** Put this on the input's aria-describedby. */
  id: string;
  /** The field's name, for the button's accessible name ("About Tags"). */
  label: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pointerType = useRef<string>("mouse");

  return (
    <>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger
          closeOnClick={false}
          render={
            <button
              type="button"
              aria-label={`About ${label}`}
              onPointerDown={(event) => (pointerType.current = event.pointerType)}
              onClick={() => {
                if (pointerType.current !== "mouse") setOpen((wasOpen) => !wasOpen);
              }}
              // 16px icon, 40px+ invisible hit area (the ::after) for fingers.
              className="relative inline-flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none after:absolute after:-inset-2.5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 data-[popup-open]:text-foreground"
            />
          }
        >
          <InfoIcon className="size-4" aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-64 text-balance">
          {children}
        </TooltipContent>
      </Tooltip>
      <span id={id} className="sr-only">
        {children}
      </span>
    </>
  );
}
