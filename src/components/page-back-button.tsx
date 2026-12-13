"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * A page with unsaved work (the full-page entry form) can register what "leave" means, e.g. "ask
 * before discarding". One handler at a time, kept per browser tab in this module. The form
 * registers in an effect, so it unregisters on unmount AND when Cache Components hides the page
 * in <Activity> (effects are cleaned up then), so a hidden form never hijacks the button.
 */
let leaveHandler: (() => void) | null = null;

export function registerLeaveHandler(handler: () => void) {
  leaveHandler = handler;
  return () => {
    if (leaveHandler === handler) leaveHandler = null;
  };
}

/**
 * The ← next to a full page's heading (add/edit on a refresh or direct link, where there's no
 * dialog to close). A real link to `href`, so it works before JS loads; with a registered handler
 * (unsaved form) it runs that instead, which shows the "Discard changes?" dialog when needed.
 */
export function PageBackButton({
  href = "/dashboard",
  label = "Back to dashboard",
}: {
  href?: string;
  label?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      onClick={(event) => {
        if (!leaveHandler) return; // plain navigation
        event.preventDefault();
        leaveHandler();
      }}
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon" }),
        "-ml-2 size-11 sm-fine:size-8",
      )}
    >
      <ArrowLeftIcon aria-hidden="true" className="size-5" />
    </Link>
  );
}
