import { notFound } from "next/navigation";

import { updateEntry } from "@/lib/entries/actions";
import { getCategoryOptions, getTagOptions, requirePageUser } from "@/lib/entries/queries";
import { entryIdSchema, type EntryFormValues } from "@/lib/validation/entry";
import type { Database } from "@/types/database";

import { DeleteEntryButton } from "./delete-entry-button";
import { EntryForm } from "./entry-form";

/**
 * The "Edit" form + delete, with its data. Server Component shared by the full page
 * (/entries/[id]/edit) and the intercepted dialog (@modal/(.)entries/[id]/edit).
 * `params` is a Promise; render this inside <Suspense> and it awaits it there.
 */
export async function EditEntryContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A malformed id can't match any row; don't even ask the database.
  if (!entryIdSchema.safeParse(id).success) notFound();

  const { supabase } = await requirePageUser();
  const [{ data: entry, error }, categories, tagSuggestions] = await Promise.all([
    supabase.from("watch_entries").select("*").eq("id", id).maybeSingle(),
    getCategoryOptions(supabase),
    getTagOptions(supabase),
  ]);

  if (error) {
    console.error("[db] EditEntryContent:", error);
    throw new Error("Could not load this entry.");
  }
  // No row: it doesn't exist OR belongs to someone else (RLS hides it). Same 404 either way,
  // so nobody can probe which ids exist.
  if (!entry) notFound();

  return (
    <EntryForm
      kind="edit"
      action={updateEntry.bind(null, entry.id)}
      categories={categories}
      initialValues={toFormValues(entry)}
      tagSuggestions={tagSuggestions}
      secondaryAction={<DeleteEntryButton id={entry.id} title={entry.title} />}
    />
  );
}

/** Database row -> the string values the form inputs hold. */
function toFormValues(
  entry: Database["public"]["Tables"]["watch_entries"]["Row"],
): EntryFormValues {
  const str = (value: number | string | null) => (value === null ? "" : String(value));
  return {
    title: entry.title,
    category_id: entry.category_id,
    status: entry.status,
    season: str(entry.season),
    current_episode: str(entry.current_episode),
    total_episodes: str(entry.total_episodes),
    rating: str(entry.rating),
    start_date: str(entry.start_date),
    finish_date: str(entry.finish_date),
    platform: str(entry.platform),
    cover_image_url: str(entry.cover_image_url),
    notes: str(entry.notes),
    tags: entry.tags.join(", "),
    is_favorite: entry.is_favorite ? "on" : "",
    rewatch_count: str(entry.rewatch_count),
  };
}
