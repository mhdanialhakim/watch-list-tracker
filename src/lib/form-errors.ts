/** Per-field error messages, as Zod's `flattenError(...).fieldErrors` returns them. */
export type FieldErrors<Field extends string> = Partial<Record<Field, string[] | undefined>>;

/**
 * The form-level summary (shown under a form and in the error toast), naming what to fix:
 * - one problem: that field's own message ("Title is required.")
 * - several: the fields by name ("Title and Finish date need fixing.")
 *
 * `labels` names every field the way the form shows it, in the form's order. It is a Record, so
 * TypeScript refuses to build if a field has no label (a missing one would mean a vague message).
 * Fields sharing a label (e.g. current and total episodes -> "Episodes") are named once.
 */
export function summarizeFieldErrors<Field extends string>(
  fieldErrors: FieldErrors<Field>,
  labels: Record<Field, string>,
): string {
  const fields = (Object.keys(labels) as Field[]).filter((field) => fieldErrors[field]?.length);
  if (fields.length === 1) return fieldErrors[fields[0]]![0];

  const names = [...new Set(fields.map((field) => labels[field]))];
  if (names.length === 0) return "Some fields need fixing."; // only if a key has no label at runtime
  if (names.length === 1) return `${names[0]} needs fixing.`;
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)} need fixing.`;
}
