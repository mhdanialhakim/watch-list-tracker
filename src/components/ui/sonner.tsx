"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/*
 * shadcn's Sonner wrapper, adapted: the app is dark-only, so the theme is fixed to "dark" instead
 * of reading it from next-themes (one less dependency). Mounted ONCE in the root layout; trigger
 * toasts anywhere on the client through `notify` (src/lib/notify.ts).
 */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      // Phones: Sonner switches to full-width at the bottom; keep clear of the home indicator.
      // Phones: float above the dialog footer (Save bar is about 68px tall), not on top of it.
      mobileOffset={{ bottom: "calc(76px + env(safe-area-inset-bottom))" }}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-highlight" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4 text-destructive" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          // The stronger matte glass used by dialogs (toasts float over busy content).
          "--normal-bg": "var(--glass-bg-strong)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--glass-border)",
          "--border-radius": "var(--radius-xl)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "backdrop-blur-lg shadow-lg",
          description: "!text-muted-foreground",
          closeButton: "!bg-card !border-[var(--glass-border)] !text-foreground",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
