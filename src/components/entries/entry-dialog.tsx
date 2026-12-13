"use client";

// The dialog shell for the intercepted add/edit routes (@modal/(.)entries/...). It only handles
// opening/closing; the content inside is a Server Component passed as children.
//
// Closing = router.back(): we arrived here by a client-side navigation that pushed the URL
// (/entries/new), so going back restores the page underneath and keeps history clean. The phone
// or browser back button does the same thing on its own.

import { XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, Fragment, useContext, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

import { DiscardChangesDialog } from "./discard-changes-dialog";

type EntryDialogApi = {
  /** Close right away (after a successful save or delete). */
  close: () => void;
  /** Close, but ask first if the form has unsaved changes (×, Esc, backdrop, Cancel). */
  requestClose: () => void;
  /** The form tells the dialog how to check for unsaved changes. */
  setDirtyCheck: (check: () => boolean) => void;
  /**
   * The dialog footer, OUTSIDE the scrolling area. The form portals its buttons into it, so the
   * fields never scroll underneath them. Null until it has mounted.
   */
  footer: HTMLElement | null;
};

const EntryDialogContext = createContext<EntryDialogApi | null>(null);

/** Inside the entry dialog: its API. On a full page: null. */
export function useEntryDialog() {
  return useContext(EntryDialogContext);
}

export function EntryDialog({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  const dirtyCheck = useRef<() => boolean>(() => false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [footer, setFooter] = useState<HTMLDivElement | null>(null); // callback ref -> re-render

  const api = useMemo<EntryDialogApi>(() => {
    const close = () => router.back();
    return {
      close,
      requestClose: () => (dirtyCheck.current() ? setConfirmOpen(true) : close()),
      setDirtyCheck: (check) => {
        dirtyCheck.current = check;
      },
      footer,
    };
  }, [router, footer]);

  // Next.js keeps a closed dialog alive in a hidden <Activity> (Cache Components). Keying on
  // bfcacheId resets everything inside (typed values, errors, cover preview) whenever the dialog
  // is opened by a click (push navigation), while browser back/forward still restores the draft.
  return (
    <Fragment key={router.bfcacheId}>
      <EntryDialogContext.Provider value={api}>
        {/* Always open while this route is shown; "closing" means navigating back. */}
        <Dialog open onOpenChange={(open) => !open && api.requestClose()}>
          <DialogContent
            showCloseButton={false}
            className={
              // Phone: a full-height sheet sliding up from the bottom (a little gap at the top so
              // it reads as a sheet). sm and up: a centered dialog.
              "top-[max(0.75rem,env(safe-area-inset-top))] bottom-0 left-0 flex max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-clip rounded-t-2xl rounded-b-none p-0 duration-200 motion-reduce:animate-none sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[85dvh] sm:max-w-xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl data-open:zoom-in-100 data-open:slide-in-from-bottom sm:data-open:slide-in-from-bottom-0 sm:data-open:zoom-in-95 data-closed:slide-out-to-bottom"
            }
          >
            <div className="flex shrink-0 items-center gap-2 border-b py-1.5 pr-2 pl-4 sm:pl-6">
              <DialogTitle className="flex-1 truncate text-lg font-semibold">{title}</DialogTitle>
              <Button
                variant="ghost"
                size="icon-lg"
                className="size-11"
                onClick={api.requestClose}
                aria-label="Close"
              >
                <XIcon className="size-5" />
              </Button>
            </div>
            {/* The only scrolling part. overscroll-contain stops the page behind from scrolling.
              `relative` contains absolutely positioned children (e.g. sr-only hint text): without
              it they attach to the fixed dialog box, overflow it, and focus changes scroll the
              whole dialog out of place. The box itself uses overflow-clip, which can't scroll.
              overflow-x-hidden: with overflow-y auto, browsers make x scrollable too, so 1px of
              overflow would let you drag the sheet sideways on a phone. */}
            <div className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-4 sm:px-6">
              {children}
            </div>
            {/* Footer: a solid row below the scroll area (filled by the form through a portal;
              hidden while empty, e.g. during loading). Its bottom padding clears the phone's
              home indicator. */}
            <div
              ref={setFooter}
              className="shrink-0 border-t bg-navy-deep/40 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] empty:hidden sm:px-6 sm:pb-3"
            />
          </DialogContent>
        </Dialog>

        <DiscardChangesDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          onDiscard={() => {
            setConfirmOpen(false);
            api.close();
          }}
        />
      </EntryDialogContext.Provider>
    </Fragment>
  );
}
