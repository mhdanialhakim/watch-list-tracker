"use client";

// Shared by the add/edit full pages and the add/edit dialog. Client Component because it uses
// useActionState (validation errors + pending state). The Server Action does the real work.
// After the action: a toast (notify), then close the dialog or leave the full page.

import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ChevronRightIcon } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { localToday } from "@/lib/dates";
import type { CategoryOption } from "@/lib/entries/queries";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";

import { FieldHint } from "@/components/field-hint";
import { registerLeaveHandler } from "@/components/page-back-button";
import { ToggleChoice } from "@/components/toggle-choice";

import { CoverField } from "./cover-field";
import { EpisodeStepper } from "./episode-stepper";
import { TagInput } from "./tag-input";
import { DiscardChangesDialog } from "./discard-changes-dialog";
import { useEntryDialog } from "./entry-dialog";
import { STATUS_LABELS, WATCH_STATUSES } from "@/lib/entries/status";
import {
  ENTRY_LIMITS,
  type EntryField,
  type EntryFormState,
  type EntryFormValues,
} from "@/lib/validation/entry";

type EntryFormProps = {
  kind: "create" | "edit";
  action: (prev: EntryFormState, formData: FormData) => Promise<EntryFormState>;
  categories: CategoryOption[];
  /** Starting values (edit mode). Strings, exactly as the inputs hold them. */
  initialValues?: EntryFormValues;
  /** Tags from your other entries, suggested in the tag field. */
  tagSuggestions?: string[];
  /** Shown at the left of the action bar, e.g. the Delete button in edit mode. */
  secondaryAction?: React.ReactNode;
  /** Start with "More details" open (create mode only; edit always shows every field). */
  detailsOpen?: boolean;
};

const COPY = {
  create: {
    submit: "Add to list",
    pending: "Adding",
    success: "Added to your watch list",
    successDetail: (title: string) => `“${title}” is on your list.`,
    failure: "Couldn't add it",
  },
  edit: {
    submit: "Save changes",
    pending: "Saving changes",
    success: "Changes saved",
    successDetail: (title: string) => `“${title}” was updated.`,
    failure: "Couldn't save changes",
  },
};

/** Everything the form would submit, as one string, to compare "now" with "when opened". */
function serializeForm(form: HTMLFormElement) {
  const parts: string[] = [];
  for (const [name, value] of new FormData(form)) {
    if (name.startsWith("$ACTION")) continue; // Next.js internals
    parts.push(
      `${name}=${typeof value === "string" ? value : value.size ? `${value.name}:${value.size}` : ""}`,
    );
  }
  return parts.join("&");
}

/**
 * Native date inputs. iOS Safari draws them with its own fixed minimum width (wider than a phone
 * column) and centred text; appearance-none there (and only there: the @supports check matches
 * iOS) makes them fit like every other input. The native date picker still opens on tap.
 */
const DATE_INPUT =
  "h-11 min-w-0 sm-fine:h-9 supports-[-webkit-touch-callout:none]:appearance-none supports-[-webkit-touch-callout:none]:text-left";

/** Up to this many categories show as chips; more fall back to a dropdown. */
const CATEGORY_CHIP_LIMIT = 6;

/** Fields that live inside "More details"; if one has an error, open the section. */
const DETAIL_FIELDS: EntryField[] = [
  "status",
  "season",
  "current_episode",
  "total_episodes",
  "rating",
  "start_date",
  "finish_date",
  "platform",
  "tags",
  "is_favorite",
  "rewatch_count",
  "notes",
];

export function EntryForm({
  kind,
  action,
  categories,
  initialValues = {},
  detailsOpen = false,
  secondaryAction,
  tagSuggestions = [],
}: EntryFormProps) {
  const copy = COPY[kind];
  const [state, formAction, pending] = useActionState(action, {});
  const [resizing, setResizing] = useState(false); // cover image still being resized
  const [discardOpen, setDiscardOpen] = useState(false); // full page only
  const finishDateInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const dialog = useEntryDialog(); // null on the full page
  const formId = useId(); // links the Save button to the form when it is portaled outside it

  // ---- Unsaved changes ---------------------------------------------------------------------------
  // Snapshot the form once, when it first appears; "dirty" = what it would submit now differs.
  // Comparing values (not listening for key presses) also catches the cover picker and checkbox,
  // and typing something then deleting it again counts as clean.
  const formRef = useRef<HTMLFormElement>(null);
  const initialSnapshot = useRef<string | null>(null);
  const saved = useRef(false);
  useEffect(() => {
    if (formRef.current && initialSnapshot.current === null) {
      initialSnapshot.current = serializeForm(formRef.current);
    }
  }, []);
  const isDirty = useCallback(
    () =>
      !saved.current &&
      formRef.current !== null &&
      initialSnapshot.current !== null &&
      serializeForm(formRef.current) !== initialSnapshot.current,
    [],
  );
  useEffect(() => dialog?.setDirtyCheck(isDirty), [dialog, isDirty]);

  // Refresh / closing the tab with unsaved changes: the browser shows its own "Leave site?" prompt.
  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (isDirty()) event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  // Full page only: the ← next to the heading leaves the same way Cancel does (asks first if dirty).
  useEffect(() => {
    if (dialog) return;
    return registerLeaveHandler(() => {
      if (isDirty()) setDiscardOpen(true);
      else router.push("/dashboard");
    });
  }, [dialog, isDirty, router]);

  // ---- After the action --------------------------------------------------------------------------
  // Handle each result ONCE. With Cache Components, Next.js hides pages in <Activity> instead of
  // unmounting them, and re-runs effects when one is shown again; without this guard a restored
  // page would replay the toast and the navigation.
  const handledState = useRef<EntryFormState | null>(null);
  useEffect(() => {
    if (handledState.current === state) return;
    handledState.current = state;
    if (state.success) {
      saved.current = true;
      notify.success(copy.success, copy.successDetail(state.success.title));
      // Dialog: go back (closes it; the list underneath was refreshed by the action).
      // Full page: replace the URL, so "back" doesn't return to a form that's already saved.
      if (dialog) dialog.close();
      else router.replace("/dashboard");
    } else if (state.error) {
      notify.error(copy.failure, state.error);
    }
  }, [state, copy, dialog, router]);

  function cancel() {
    if (dialog) dialog.requestClose();
    else if (isDirty()) setDiscardOpen(true);
    else router.push("/dashboard");
  }

  /**
   * Switching status to Completed fills an EMPTY finish date with today's local date, so the
   * entry shows up in "completed this year". It's still editable before saving, and a date the
   * user already set is never overwritten.
   */
  function fillFinishDateOnComplete(status: string) {
    const input = finishDateInput.current;
    if (status === "completed" && input && input.value === "") {
      input.value = localToday();
    }
  }

  // After a failed submit, show what the user typed (React resets the form after every action).
  const values = state.values ?? initialValues;
  const errorsFor = (field: EntryField) =>
    state.fieldErrors?.[field]?.map((message) => ({ message }));
  const invalid = (field: EntryField) => Boolean(state.fieldErrors?.[field]);
  const hasDetailError = DETAIL_FIELDS.some(invalid);

  // Flat sections on the dialog's own surface (no card inside the card): a small muted legend
  // per group, two columns from `sm` up, one column on phones.
  const detailSections = (
    <div className="flex flex-col gap-8">
      <FormSection legend="Progress">
        <Field data-invalid={invalid("status")} className="sm:col-span-2">
          <FieldTitle id="status-label">Status</FieldTitle>
          <ToggleChoice
            name="status"
            labelledBy="status-label"
            options={WATCH_STATUSES.map((status) => ({
              value: status,
              label: STATUS_LABELS[status],
            }))}
            defaultValue={values.status ?? "plan_to_watch"}
            onValueChange={fillFinishDateOnComplete}
            invalid={invalid("status")}
          />
          <FieldError errors={errorsFor("status")} />
        </Field>

        <Field
          data-invalid={invalid("current_episode") || invalid("total_episodes")}
          className="sm:col-span-2"
        >
          <div className="flex items-center gap-1.5">
            <FieldTitle>Episodes</FieldTitle>
            <FieldHint id="episodes-hint" label="Episodes">
              Use − and + or type the number. Leave the total empty if it&apos;s unknown or ongoing.
            </FieldHint>
          </div>
          <EpisodeStepper
            defaultCurrent={values.current_episode ?? "0"}
            defaultTotal={values.total_episodes ?? ""}
            currentInvalid={invalid("current_episode")}
            totalInvalid={invalid("total_episodes")}
            describedBy="episodes-hint"
          />
          <FieldError errors={errorsFor("current_episode")} />
          <FieldError errors={errorsFor("total_episodes")} />
        </Field>

        <NumberField
          name="season"
          label="Season"
          min={1}
          defaultValue={values.season}
          invalid={invalid("season")}
          errors={errorsFor("season")}
        />
        <NumberField
          name="rewatch_count"
          label="Times rewatched"
          min={0}
          defaultValue={values.rewatch_count ?? "0"}
          invalid={invalid("rewatch_count")}
          errors={errorsFor("rewatch_count")}
        />

        <Field data-invalid={invalid("rating")} className="sm:col-span-2">
          <div className="flex items-center gap-1.5">
            <FieldTitle id="rating-label">Rating</FieldTitle>
            <FieldHint id="rating-hint" label="Rating">
              Out of 10. Tap your rating again to clear it.
            </FieldHint>
          </div>
          <ToggleChoice
            name="rating"
            labelledBy="rating-label"
            describedBy="rating-hint"
            allowDeselect
            options={Array.from({ length: 10 }, (_, i) => ({
              value: String(i + 1),
              label: String(i + 1),
              ariaLabel: `${i + 1} out of 10`,
            }))}
            defaultValue={values.rating ?? ""}
            invalid={invalid("rating")}
            // 5 per row on phones (big enough to tap), all 10 in one row from sm up.
            className="grid grid-cols-5 sm:grid-cols-10"
            itemClassName="w-full rounded-lg px-0 tabular-nums"
          />
          <FieldError errors={errorsFor("rating")} />
        </Field>
      </FormSection>

      <FormSection legend="Dates">
        <Field data-invalid={invalid("start_date")}>
          <FieldLabel htmlFor="start_date">Started</FieldLabel>
          <Input
            id="start_date"
            name="start_date"
            type="date"
            defaultValue={values.start_date}
            className={DATE_INPUT}
          />
          <FieldError errors={errorsFor("start_date")} />
        </Field>
        <Field data-invalid={invalid("finish_date")}>
          <FieldLabel htmlFor="finish_date">Finished</FieldLabel>
          <Input
            ref={finishDateInput}
            id="finish_date"
            name="finish_date"
            type="date"
            defaultValue={values.finish_date}
            aria-invalid={invalid("finish_date")}
            className={DATE_INPUT}
          />
          <FieldError errors={errorsFor("finish_date")} />
        </Field>
      </FormSection>

      <FormSection legend="Extras">
        <Field data-invalid={invalid("platform")}>
          <FieldLabel htmlFor="platform">Platform</FieldLabel>
          <Input
            id="platform"
            name="platform"
            maxLength={ENTRY_LIMITS.platform}
            defaultValue={values.platform}
            placeholder="e.g. Netflix, Crunchyroll"
            className="h-11 sm-fine:h-9"
          />
          <FieldError errors={errorsFor("platform")} />
        </Field>

        <Field data-invalid={invalid("tags")}>
          <div className="flex items-center gap-1.5">
            <FieldLabel htmlFor="tags">Tags</FieldLabel>
            <FieldHint id="tags-hint" label="Tags">
              Press Enter or comma to add a tag. Up to {ENTRY_LIMITS.tags} tags,{" "}
              {ENTRY_LIMITS.tagLength} characters each.
            </FieldHint>
          </div>
          <TagInput
            defaultValue={values.tags}
            suggestions={tagSuggestions}
            invalid={invalid("tags")}
            describedBy="tags-hint"
          />
          <FieldError errors={errorsFor("tags")} />
        </Field>

        <Field data-invalid={invalid("notes")} className="sm:col-span-2">
          <FieldLabel htmlFor="notes">Notes</FieldLabel>
          <Textarea
            id="notes"
            name="notes"
            rows={3}
            maxLength={ENTRY_LIMITS.notes}
            defaultValue={values.notes}
            aria-invalid={invalid("notes")}
          />
          <FieldError errors={errorsFor("notes")} />
        </Field>

        <Field orientation="horizontal" className="min-h-11 sm:col-span-2">
          <Checkbox
            id="is_favorite"
            name="is_favorite"
            defaultChecked={values.is_favorite === "on" || values.is_favorite === "true"}
          />
          <FieldLabel htmlFor="is_favorite">Mark as favorite</FieldLabel>
        </Field>
      </FormSection>
    </div>
  );

  // Secondary action (Delete) on the left, Cancel + primary on the right, primary last (the usual
  // dialog order). Phones: Cancel and Save share the remaining width equally (outline Cancel so the
  // wide button still reads as a button). `form={formId}` keeps Save working
  // when it is rendered outside the <form> (in the dialog footer).
  // The form-level line, unless it only repeats a message already shown under a field.
  const error = state.error;
  const formError =
    error && !Object.values(state.fieldErrors ?? {}).some((messages) => messages?.includes(error))
      ? error
      : undefined;

  const actions = (
    <div className={cn("flex items-center gap-2", !dialog && "border-t pt-4")}>
      {secondaryAction}
      <div className="ml-auto flex flex-1 items-center justify-end gap-2 sm:flex-none">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="h-11 flex-1 sm:flex-none sm-fine:h-9"
          onClick={cancel}
          disabled={pending}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          form={formId}
          variant="highlight"
          size="lg"
          className="h-11 flex-1 sm:flex-none sm-fine:h-9"
          loading={pending || resizing}
          loadingText={resizing ? "Preparing image" : copy.pending}
        >
          {copy.submit}
        </Button>
      </div>
    </div>
  );

  return (
    // `key` remounts the form when the echoed values change, so every input picks up its
    // defaultValue again.
    <form ref={formRef} id={formId} key={JSON.stringify(values)} action={formAction} noValidate>
      <FieldGroup>
        {/* ---- Quick add: the only two required fields ---- */}
        <Field data-invalid={invalid("title")}>
          <FieldLabel htmlFor="title">Title</FieldLabel>
          <Input
            id="title"
            name="title"
            required
            maxLength={ENTRY_LIMITS.title}
            defaultValue={values.title}
            placeholder="e.g. Frieren: Beyond Journey's End"
            aria-invalid={invalid("title")}
            autoFocus={!initialValues.title}
            className="h-11 sm-fine:h-9"
          />
          <FieldError errors={errorsFor("title")} />
        </Field>

        <Field data-invalid={invalid("category_id")}>
          {/* Up to 6 categories: one-tap chips. More than that: a dropdown. */}
          {categories.length <= CATEGORY_CHIP_LIMIT ? (
            <>
              <FieldTitle id="category-label">Category</FieldTitle>
              <ToggleChoice
                name="category_id"
                labelledBy="category-label"
                options={categories.map((category) => ({
                  value: category.id,
                  label: category.name,
                }))}
                defaultValue={values.category_id ?? categories[0]?.id}
                invalid={invalid("category_id")}
              />
            </>
          ) : (
            <>
              <FieldLabel htmlFor="category_id">Category</FieldLabel>
              <NativeSelect
                id="category_id"
                name="category_id"
                required
                defaultValue={values.category_id ?? categories[0]?.id}
                aria-invalid={invalid("category_id")}
                className="w-full"
              >
                {categories.map((category) => (
                  <NativeSelectOption key={category.id} value={category.id}>
                    {category.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </>
          )}
          <FieldError errors={errorsFor("category_id")} />
        </Field>

        {/* Cover sits with the basics: it's the most visual part of an entry. */}
        <CoverField
          initialUrl={values.cover_image_url || undefined}
          fileErrors={state.fieldErrors?.cover_file?.map((message) => ({ message }))}
          urlErrors={errorsFor("cover_image_url")}
          onBusyChange={setResizing}
        />

        {/* ---- Everything else ----
            Create: behind a borderless "More details" toggle, so a quick add is Title, Category,
            Save. Edit: always shown. `hiddenUntilFound` keeps the closed fields in the page (so they
            are still submitted) and lets the browser's find-in-page open the section. */}
        {kind === "create" ? (
          <Collapsible defaultOpen={detailsOpen || hasDetailError} className="flex flex-col">
            <CollapsibleTrigger className="group/trigger -mx-2 flex min-h-11 items-center gap-2 rounded-lg px-2 text-left text-sm font-medium transition-colors outline-none hover:bg-foreground/5 focus-visible:ring-3 focus-visible:ring-ring/60">
              <ChevronRightIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[panel-open]/trigger:rotate-90 motion-reduce:transition-none"
              />
              <span className="shrink-0 whitespace-nowrap">More details</span>
              <span className="min-w-0 truncate font-normal text-muted-foreground">
                Status, rating, episodes, dates, notes
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent
              hiddenUntilFound
              className="h-[var(--collapsible-panel-height)] overflow-hidden transition-[height] duration-200 ease-out data-[ending-style]:h-0 data-[starting-style]:h-0 motion-reduce:transition-none"
            >
              <div className="pt-4">{detailSections}</div>
            </CollapsibleContent>
          </Collapsible>
        ) : (
          <>
            <FieldSeparator />
            {detailSections}
          </>
        )}

        {/* Form-level error: a summary ("Title and Rating need fixing.") or a database message. Hidden
            when it only repeats a message already shown under a field ("Title is required."); the
            toast still says it. */}
        {formError && (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        )}

        {/* Full page: the buttons sit at the end of the form. */}
        {!dialog && actions}
      </FieldGroup>

      {/* Dialog: the buttons go into its footer row, outside the scrolling fields. */}
      {dialog?.footer && createPortal(actions, dialog.footer)}

      {!dialog && (
        <DiscardChangesDialog
          open={discardOpen}
          onOpenChange={setDiscardOpen}
          onDiscard={() => {
            saved.current = true; // don't trigger the beforeunload prompt on the way out
            router.push("/dashboard");
          }}
        />
      )}
    </form>
  );
}

/** A titled group of fields: <fieldset> + <legend>, so screen readers announce the group name. */
function FormSection({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <FieldSet>
      <FieldLegend
        variant="label"
        className="text-xs tracking-wider text-muted-foreground uppercase"
      >
        {legend}
      </FieldLegend>
      {/* minmax(0,1fr): the column may shrink below its widest child instead of overflowing. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">{children}</div>
    </FieldSet>
  );
}

function NumberField({
  name,
  label,
  min,
  defaultValue,
  invalid,
  errors,
  hint,
}: {
  name: EntryField;
  label: string;
  min: number;
  defaultValue?: string;
  invalid: boolean;
  errors?: { message: string }[];
  hint?: string;
}) {
  return (
    <Field data-invalid={invalid}>
      <div className="flex items-center gap-1.5">
        <FieldLabel htmlFor={name}>{label}</FieldLabel>
        {hint && (
          <FieldHint id={`${name}-hint`} label={label}>
            {hint}
          </FieldHint>
        )}
      </div>
      <Input
        id={name}
        name={name}
        type="number"
        inputMode="numeric"
        min={min}
        step={1}
        defaultValue={defaultValue}
        aria-invalid={invalid}
        className="h-11 sm-fine:h-9"
        aria-describedby={hint ? `${name}-hint` : undefined}
      />
      <FieldError errors={errors} />
    </Field>
  );
}
