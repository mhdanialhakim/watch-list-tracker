"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteEntry } from "@/lib/entries/actions";
import { notify } from "@/lib/notify";

import { useEntryDialog } from "./entry-dialog";

export function DeleteEntryButton({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const dialog = useEntryDialog(); // null on the full page

  function confirmDelete() {
    startTransition(async () => {
      const result = await deleteEntry(id);
      setOpen(false);
      if (!result.ok) {
        notify.error("Couldn't remove it", result.error);
        return;
      }
      notify.success("Removed from your watch list", `“${result.title}” was deleted.`);
      // Same as after a save: close the dialog, or leave the (now empty) full page.
      if (dialog) dialog.close();
      else router.replace("/dashboard");
    });
  }

  return (
    <>
      <AlertDialog open={open} onOpenChange={setOpen}>
        {/* Quiet until hovered: red text, no fill. Icon-only on phones (with an accessible name). */}
        <AlertDialogTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="h-11 min-w-11 text-destructive hover:bg-destructive/10 hover:text-destructive sm-fine:h-9"
            />
          }
        >
          <Trash2Icon data-icon="inline-start" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Delete</span>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove from your watch list?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{title}&rdquo; will be permanently deleted. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={confirmDelete}
              loading={pending}
              loadingText="Deleting"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
