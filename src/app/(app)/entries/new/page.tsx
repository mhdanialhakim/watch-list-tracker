import type { Metadata } from "next";
import { Suspense } from "react";

import { NewEntryContent } from "@/components/entries/new-entry-content";
import { PageBackButton } from "@/components/page-back-button";
import { FormSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Add to watch list · Watch List Tracker" };

// Full page: shown on a refresh or a direct link. Clicking "Add new" inside the app opens
// the same content in a dialog instead (see @modal/(.)entries/new).
export default function NewEntryPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex items-center gap-1">
        <PageBackButton />
        <h1 className="text-2xl font-semibold tracking-tight">Add to watch list</h1>
      </div>
      <Suspense fallback={<FormSkeleton rows={2} />}>
        <NewEntryContent />
      </Suspense>
    </div>
  );
}
