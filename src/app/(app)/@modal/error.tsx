"use client";

import { EntryDialog } from "@/components/entries/entry-dialog";

// A load error inside the dialog stays inside the dialog (the page underneath keeps working).
// The real error is logged on the server; the user gets a plain message.
export default function ModalError() {
  return (
    <EntryDialog title="Something went wrong">
      <p className="text-muted-foreground">
        This couldn&apos;t be loaded. Close the dialog and try again.
      </p>
    </EntryDialog>
  );
}
