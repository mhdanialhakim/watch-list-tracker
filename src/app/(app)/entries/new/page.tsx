import type { Metadata } from "next";
import { Suspense } from "react";

import { NewEntryContent } from "@/components/entries/new-entry-content";
import { FormSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Add entry · Watch Tracker" };

// Full page: shown on a refresh or a direct link. Clicking "Add entry" inside the app opens
// the same content in a dialog instead (see @modal/(.)entries/new).
export default function NewEntryPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Add entry</h1>
      <Suspense fallback={<FormSkeleton rows={2} />}>
        <NewEntryContent />
      </Suspense>
    </div>
  );
}
