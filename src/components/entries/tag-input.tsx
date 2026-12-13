"use client";

import { useState } from "react";

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { ENTRY_LIMITS } from "@/lib/validation/entry";

type TagInputProps = {
  /** Comma-separated, as the form value holds it ("isekai, comfort"). */
  defaultValue?: string;
  /** Tags used on your other entries, offered while typing. */
  suggestions?: string[];
  invalid?: boolean;
  describedBy?: string;
};

const splitTags = (value: string) =>
  value
    .split(",")
    .map((tag) => tag.trim().slice(0, ENTRY_LIMITS.tagLength))
    .filter(Boolean);

/** Case-insensitive de-duplication, keeping the first spelling (same rule as the server). */
function normalize(tags: string[]) {
  const seen = new Set<string>();
  return tags
    .filter((tag) => {
      const key = tag.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, ENTRY_LIMITS.tags);
}

/**
 * Tags as chips, on shadcn's Combobox (multiple mode with ComboboxChips).
 * - Suggestions: tags from your other entries, filtered as you type.
 * - New tags: the typed text is offered as the first option ("Add “…”"), highlighted, so Enter
 *   creates it. A comma (typed or pasted) adds right away. × or Backspace removes a chip.
 * - Submitted as ONE hidden field `tags`, comma-separated: exactly what the server parsed before.
 */
export function TagInput({
  defaultValue = "",
  suggestions = [],
  invalid,
  describedBy,
}: TagInputProps) {
  const [tags, setTags] = useState(() => normalize(splitTags(defaultValue)));
  const [query, setQuery] = useState("");
  const anchor = useComboboxAnchor();
  const full = tags.length >= ENTRY_LIMITS.tags;

  const typed = query.trim().slice(0, ENTRY_LIMITS.tagLength);
  const known = new Set([...suggestions, ...tags].map((tag) => tag.toLowerCase()));
  // The typed text first (when it's new), then every suggestion; the Combobox filters by query.
  const items = typed && !known.has(typed.toLowerCase()) ? [typed, ...suggestions] : suggestions;

  function update(next: string[]) {
    setTags(normalize(next));
    setQuery("");
  }

  return (
    <>
      <Combobox
        multiple
        items={items}
        value={tags}
        onValueChange={(next: string[]) => update(next)}
        inputValue={query}
        onInputValueChange={(value) => {
          if (value.includes(",")) update([...tags, ...splitTags(value)]);
          else setQuery(value);
        }}
        isItemEqualToValue={(a: string, b: string) => a.toLowerCase() === b.toLowerCase()}
        autoHighlight
      >
        {/* Same height as the other inputs when empty (44px touch, 36px mouse): border + padding +
            the inner text field add up to the min-height. Chips wrap onto more rows as they grow. */}
        <ComboboxChips
          ref={anchor}
          className="min-h-11 gap-1.5 py-1 sm-fine:min-h-9 sm-fine:py-0.5"
          aria-invalid={invalid || undefined}
        >
          {tags.map((tag) => (
            // User text, rendered as plain text by React.
            <ComboboxChip key={tag} aria-label={tag} className="h-7 rounded-full px-2.5 text-sm">
              {tag}
            </ComboboxChip>
          ))}
          <ComboboxChipsInput
            id="tags"
            disabled={full}
            maxLength={ENTRY_LIMITS.tagLength}
            placeholder={
              full ? "Tag limit reached" : tags.length === 0 ? "isekai, comfort" : "Add tag"
            }
            aria-invalid={invalid}
            aria-describedby={describedBy}
            enterKeyHint="done"
            className="h-8 bg-transparent px-1 text-base placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm sm-fine:h-7"
          />
        </ComboboxChips>

        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>Type a tag and press Enter</ComboboxEmpty>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item} className="min-h-10 sm-fine:min-h-8">
                {item === typed && !known.has(typed.toLowerCase()) ? `Add “${item}”` : item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>

      {/* What the form actually submits. */}
      <input type="hidden" name="tags" value={tags.join(", ")} />
    </>
  );
}
