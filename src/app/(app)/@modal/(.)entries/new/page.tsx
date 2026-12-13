import type { Metadata } from "next";
import { Suspense } from "react";

import { EntryDialog } from "@/components/entries/entry-dialog";
import { NewEntryContent } from "@/components/entries/new-entry-content";
import { FormSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Add to watch list · Watch List Tracker" };

// Intercepted /entries/new: "(.)" = the "entries" segment at the same level as this slot's
// parent ((app) is a route group, so that's the root). Shown only on client-side navigation;
// a refresh or direct link renders the full page at entries/new/page.tsx instead.
export default function NewEntryModal() {
  return (
    <EntryDialog title="Add to watch list">
      <Suspense fallback={<FormSkeleton rows={2} />}>
        <NewEntryContent />
      </Suspense>
    </EntryDialog>
  );
}
