import type { Metadata } from "next";
import { Suspense } from "react";

import { EditEntryContent } from "@/components/entries/edit-entry-content";
import { EntryDialog } from "@/components/entries/entry-dialog";
import { FormSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Edit entry · Watch Tracker" };

// Intercepted /entries/[id]/edit (see the note in (.)entries/new/page.tsx). The content does its
// own auth check and RLS-scoped query, exactly like the full page.
export default function EditEntryModal({ params }: PageProps<"/entries/[id]/edit">) {
  return (
    <EntryDialog title="Edit entry">
      <Suspense fallback={<FormSkeleton rows={4} />}>
        <EditEntryContent params={params} />
      </Suspense>
    </EntryDialog>
  );
}
