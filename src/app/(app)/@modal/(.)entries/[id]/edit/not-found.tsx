import { EntryDialog } from "@/components/entries/entry-dialog";

// notFound() inside the dialog: the entry doesn't exist, or it isn't yours (RLS hides it).
export default function EntryNotFoundModal() {
  return (
    <EntryDialog title="Entry not found">
      <p className="text-muted-foreground">It may have been deleted.</p>
    </EntryDialog>
  );
}
