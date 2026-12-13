"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

type SearchBarProps = {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
};

/** True when the key press belongs to something the user is typing in. */
function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.closest("input, textarea, select, [contenteditable='true']") !== null
  );
}

/**
 * The dashboard search box, on shadcn's InputGroup: search icon, the input, then a clear (×) button
 * while there's text, or a "/" key hint (desktop) when empty.
 *
 * Global shortcut: "/" or Ctrl+K (⌘K on Mac) focuses it from anywhere on the page. The listener
 * sits on `window`, so it ignores keys typed into fields and does nothing while a dialog is open
 * (focus belongs to the dialog then). Cache Components hides left pages in <Activity>, which
 * cleans up effects, so a hidden dashboard doesn't keep listening.
 */
export function SearchBar({ value, onValueChange, className }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isSlash = event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey;
      const isCmdK = event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey);
      if (!isSlash && !isCmdK) return;
      if (isSlash && isTypingTarget(event.target)) return; // typing a "/" somewhere
      // Only a VISIBLE dialog counts: hidden <Activity> copies of other pages stay in the DOM.
      const dialogOpen = [
        ...document.querySelectorAll("[role='dialog'], [role='alertdialog']"),
      ].some((element) => element.checkVisibility());
      if (dialogOpen) return;
      event.preventDefault(); // no "/" in the box, no browser Ctrl+K search bar
      inputRef.current?.focus();
      inputRef.current?.select();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <InputGroup
      className={cn(
        "h-11 glass sm-fine:h-9",
        // Icy blue focus ring like every other control (the group shows it when its input is focused).
        "has-[[data-slot=input-group-control]:focus-visible]:border-ring",
        className,
      )}
    >
      <InputGroupAddon>
        <SearchIcon aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        ref={inputRef}
        type="search"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={(event) => {
          // Escape: clear the text, or leave the box when it's already empty.
          if (event.key === "Escape") {
            if (value) onValueChange("");
            else event.currentTarget.blur();
          }
        }}
        placeholder="Search titles"
        aria-label="Search titles"
        aria-keyshortcuts="/ Control+K Meta+K"
        maxLength={200}
        enterKeyHint="search"
        // Hide the browser's own × (we draw one that matches the theme).
        className="text-base md:text-sm [&::-webkit-search-cancel-button]:appearance-none"
      />
      <InputGroupAddon align="inline-end">
        {value ? (
          <InputGroupButton
            size="icon-xs"
            aria-label="Clear search"
            onClick={() => {
              onValueChange("");
              inputRef.current?.focus();
            }}
            // 24px icon, 44px tap area on phones (invisible padding).
            className="relative rounded-full after:absolute after:-inset-2.5 sm-fine:after:-inset-1"
          >
            <XIcon />
          </InputGroupButton>
        ) : (
          <Kbd className="hidden sm:inline-flex" aria-hidden="true">
            /
          </Kbd>
        )}
      </InputGroupAddon>
    </InputGroup>
  );
}
