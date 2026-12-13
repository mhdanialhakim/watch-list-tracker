import type { Metadata } from "next";
import { Suspense } from "react";

import { EditEntryContent } from "@/components/entries/edit-entry-content";
import { PageBackButton } from "@/components/page-back-button";
import { FormSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Edit · Watch List Tracker" };

// Full page: shown on a refresh or a direct link. "Edit" on a card opens the same content in a
// dialog instead (see @modal/(.)entries/[id]/edit). `params` is a Promise; it's passed into the
// Suspense boundary and awaited there, so the static heading renders immediately.
export default function EditEntryPage({ params }: PageProps<"/entries/[id]/edit">) {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex items-center gap-1">
        <PageBackButton />
        <h1 className="text-2xl font-semibold tracking-tight">Edit</h1>
      </div>
      <Suspense fallback={<FormSkeleton rows={4} />}>
        <EditEntryContent params={params} />
      </Suspense>
    </div>
  );
}
