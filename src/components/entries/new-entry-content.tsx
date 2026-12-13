import { createEntry } from "@/lib/entries/actions";
import { getCategoryOptions, getTagOptions, requirePageUser } from "@/lib/entries/queries";

import { EntryForm } from "./entry-form";

/**
 * The "Add to watch list" form with its data. Server Component shared by the full page
 * (/entries/new) and the intercepted dialog (@modal/(.)entries/new). Render it inside
 * <Suspense>: it reads the session and queries the database at request time.
 */
export async function NewEntryContent() {
  const { supabase } = await requirePageUser(); // auth check, also inside the dialog
  const [categories, tagSuggestions] = await Promise.all([
    getCategoryOptions(supabase),
    getTagOptions(supabase),
  ]);

  if (categories.length === 0) {
    // Empty state: every user gets 4 categories at signup, so this is rare.
    return (
      <p className="text-muted-foreground">You need at least one category before adding entries.</p>
    );
  }

  return (
    <EntryForm
      kind="create"
      action={createEntry}
      categories={categories}
      tagSuggestions={tagSuggestions}
    />
  );
}
