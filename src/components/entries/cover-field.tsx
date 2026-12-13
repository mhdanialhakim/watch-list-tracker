"use client";

import { AlertCircleIcon, ImagePlusIcon, Link2Icon, XIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { prepareCoverFile } from "@/lib/covers/resize";
import { COVER_MAX_BYTES, isCoverType, isOurCoverUrl } from "@/lib/covers/shared";
import { cn } from "@/lib/utils";
import { ENTRY_LIMITS } from "@/lib/validation/entry";

import { CoverImage } from "./cover-image";

type CoverFieldProps = {
  /** The entry's current cover (edit mode) or the URL typed before a failed submit. */
  initialUrl?: string;
  fileErrors?: { message: string }[];
  urlErrors?: { message: string }[];
  /** Report "still resizing" so the form can disable submit meanwhile. */
  onBusyChange: (busy: boolean) => void;
};

/**
 * Cover picker built on shadcn's Attachment. One tile shows every state:
 * idle (dashed, "Add a cover image") → uploading (resizing in the browser) → done (thumbnail with
 * Replace/Remove) or error. The real <input type="file"> sits inside the tile, visually hidden but
 * focusable, so the form still submits the file with no JavaScript tricks and keyboard users can
 * Tab to it (the tile shows a focus ring via focus-within). Clicking the tile, or dropping a file
 * on it, both feed that same input.
 */
export function CoverField({ initialUrl, fileErrors, urlErrors, onBusyChange }: CoverFieldProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const urlInput = useRef<HTMLInputElement>(null);
  const descriptionId = useId();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null); // local blob: URL
  const [fileName, setFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false); // user clicked Remove
  // The link input stays in the form (it carries the current cover's URL); it's only shown on
  // request, when it has an error, or when the cover already is a pasted link.
  const [showUrl, setShowUrl] = useState(
    Boolean(urlErrors) || Boolean(initialUrl && !isOurCoverUrl(initialUrl)),
  );

  // Free the previous preview's memory when it changes or the component unmounts.
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl]);

  function reset(error: string | null) {
    if (fileInput.current) fileInput.current.value = ""; // nothing will be uploaded
    setPreviewUrl(null);
    setFileName(null);
    setNote(null);
    setClientError(error);
  }

  /**
   * Clear BOTH the chosen file and the URL field. The form then submits an empty
   * cover_image_url, which the server saves as "no cover"; on edit, the update action also
   * deletes the old file from Storage once the row no longer points at it.
   */
  function removeImage() {
    reset(null);
    if (urlInput.current) urlInput.current.value = "";
    setRemoved(true);
  }

  async function takeFile(original: File) {
    setBusy(true);
    onBusyChange(true);
    setFileName(original.name);
    setClientError(null);
    try {
      // 1. Shrink big images in the browser (falls back to the original on any failure).
      const prepared = await prepareCoverFile(original);

      // 2. Client-side checks: quick feedback only. The server checks again, for real.
      if (!isCoverType(prepared.type)) return reset("Choose a JPEG, PNG or WebP image.");
      if (prepared.size > COVER_MAX_BYTES) return reset("This image is still over 2 MB.");

      // 3. Put the (possibly resized) file into the input, so the form submits THAT file.
      if (fileInput.current && fileInput.current.files?.[0] !== prepared) {
        const transfer = new DataTransfer();
        transfer.items.add(prepared);
        fileInput.current.files = transfer.files;
      }

      setRemoved(false);
      setNote(
        prepared !== original
          ? `Resized ${formatSize(original.size)} → ${formatSize(prepared.size)}`
          : formatSize(prepared.size),
      );
      setPreviewUrl(URL.createObjectURL(prepared));
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void takeFile(file);
    else reset(null);
  }

  function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void takeFile(file);
  }

  const shownUrl = previewUrl ?? (removed ? undefined : initialUrl);
  const errorMessage = clientError ?? fileErrors?.[0]?.message;
  const state = busy ? "uploading" : errorMessage ? "error" : shownUrl ? "done" : "idle";

  return (
    <div className="flex flex-col gap-2">
      <Field data-invalid={Boolean(errorMessage)}>
        <FieldLabel htmlFor="cover_file">Cover</FieldLabel>
        <Attachment
          state={state}
          className={cn(
            "w-full bg-foreground/[0.03] hover:bg-foreground/[0.06] data-[state=idle]:border-foreground/30",
            "focus-within:ring-3 focus-within:ring-ring/60",
            dragging && "border-solid border-highlight bg-highlight/5",
          )}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <input
            ref={fileInput}
            id="cover_file"
            name="cover_file"
            type="file"
            // image/* so phone photos (e.g. HEIC) can be picked and converted where possible.
            accept="image/*"
            onChange={handleChange}
            aria-invalid={Boolean(errorMessage)}
            aria-describedby={descriptionId}
            className="sr-only"
          />
          {/* The whole tile opens the file picker (a <label> for the hidden input). */}
          <AttachmentTrigger
            render={<label htmlFor="cover_file" aria-hidden="true" />}
            className="cursor-pointer rounded-xl"
          />

          {state === "done" && shownUrl ? (
            <AttachmentMedia variant="image" className="aspect-[2/3] w-12">
              <CoverImage url={shownUrl} alt="Cover preview" width={48} height={72} />
            </AttachmentMedia>
          ) : (
            <AttachmentMedia className="size-12">
              {state === "uploading" ? (
                <Spinner />
              ) : state === "error" ? (
                <AlertCircleIcon />
              ) : (
                <ImagePlusIcon />
              )}
            </AttachmentMedia>
          )}

          <AttachmentContent>
            <AttachmentTitle>
              {state === "idle" && "Add a cover image"}
              {state === "uploading" && (fileName ?? "Preparing image")}
              {state === "error" && "Couldn't use this image"}
              {state === "done" && (fileName ?? "Current cover")}
            </AttachmentTitle>
            <AttachmentDescription
              id={descriptionId}
              className="whitespace-normal"
              role={state === "error" ? "alert" : undefined}
            >
              {state === "idle" && "Click or drop a file · JPEG, PNG or WebP, max 2 MB"}
              {state === "uploading" && "Preparing image…"}
              {state === "error" && `${errorMessage} Click to choose another.`}
              {state === "done" && (note ? `${note} · click to replace` : "Click to replace")}
            </AttachmentDescription>
          </AttachmentContent>

          {state === "done" && (
            <AttachmentActions>
              <AttachmentAction
                aria-label="Remove cover"
                size="icon"
                className="size-11 sm-fine:size-8"
                onClick={removeImage}
              >
                <XIcon />
              </AttachmentAction>
            </AttachmentActions>
          )}
        </Attachment>
      </Field>

      {!showUrl && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-11 self-start text-muted-foreground sm-fine:h-7"
          onClick={() => setShowUrl(true)}
        >
          <Link2Icon data-icon="inline-start" />
          Use an image link instead
        </Button>
      )}

      {/* Always in the form (hidden, not removed): it carries the current cover's URL. */}
      <Field data-invalid={Boolean(urlErrors)} className={cn(!showUrl && "hidden")}>
        <FieldLabel htmlFor="cover_image_url">Image link</FieldLabel>
        <Input
          ref={urlInput}
          id="cover_image_url"
          name="cover_image_url"
          type="url"
          maxLength={ENTRY_LIMITS.coverImageUrl}
          defaultValue={initialUrl}
          placeholder="https://…"
          aria-invalid={Boolean(urlErrors)}
        />
        <FieldDescription>An uploaded file replaces this link.</FieldDescription>
        <FieldError errors={urlErrors} />
      </Field>
    </div>
  );
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  return bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
