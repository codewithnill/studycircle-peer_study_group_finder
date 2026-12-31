// "use client" must be the very first line. the dropdown runs in the browser,
// because it opens and closes, follows the keyboard, and measures where to draw its list.
"use client";

// borrows these react hooks and types: useEffect runs code after a draw, useRef keeps a value or a link to an element
// without a redraw, useState remembers values, and KeyboardEvent describes a key press.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
// borrows createPortal from react-dom. a portal draws a piece of a component somewhere else in the page
// (here: at the end of <body>), while it still behaves as part of the component (its events and state stay here).
import { createPortal } from "react-dom";
// borrows the shared label, error lines, box classes, and aria helper, so the dropdown matches every other field.
import { describedBy, FieldLabel, FieldMessages, inputClasses } from "@/components/ui/form-field";
// borrows the shared drawn tick, so every tick looks the same.
import { CheckIcon } from "@/components/ui/icons";

// one choice of the dropdown: the value that is saved, and the words that are shown.
export type SelectOption = {
  value: string;
  label: string;
};

// the space between the box and the open list, in pixels.
const LIST_GAP = 6;
// the space kept free between the list and the bottom edge of the window, in pixels.
const WINDOW_EDGE = 16;
// the tallest the list may be (about 7 options) and the shortest, in pixels. a longer list scrolls inside itself.
const MAX_LIST_HEIGHT = 256;
const MIN_LIST_HEIGHT = 160;
// how long typed letters are remembered for "jump by typing" (for example "ph" for Pharmacy), in milliseconds.
const TYPEAHEAD_RESET_MS = 600;

// where the open list is drawn on the screen.
type ListPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

/**
 * works out where the open list goes: always right under the box, as wide as the box.
 * its height is cut down to the free space under the box, but never below MIN_LIST_HEIGHT,
 * so the list always opens downward and scrolls inside itself instead of jumping upward.
 */
function measureListPosition(box: HTMLElement | null): ListPosition | null {
  if (!box) return null;
  // the box's place on the screen, in pixels from the top left corner of the window.
  const rect = box.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom - LIST_GAP - WINDOW_EDGE;
  return {
    top: rect.bottom + LIST_GAP,
    left: rect.left,
    width: rect.width,
    maxHeight: Math.max(MIN_LIST_HEIGHT, Math.min(MAX_LIST_HEIGHT, spaceBelow)),
  };
}

/**
 * the small arrow on the right of the box. it points down when closed and turns up when open.
 * it is a picture only, so screen readers skip it.
 */
function ChevronIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 motion-reduce:transition-none ${
        isOpen ? "rotate-180" : ""
      }`}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

// the props of the dropdown.
type SelectProps = {
  id: string;
  label: string;
  optional?: boolean;
  // the saved value. "" means nothing is chosen.
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  // the grey words in the closed box while nothing is chosen, for example "Choose".
  placeholder?: string;
  // when given, the first choice of the list is "nothing" (value ""), with these words, for example "None".
  // an optional field uses it, so a student can take a choice back.
  emptyOptionLabel?: string;
  errors?: string[];
  disabled?: boolean;
};

/**
 * the site-wide dropdown, in place of the browser's own <select>, so it matches the midnight neon look
 * and always opens downward with its own scrollbar.
 * it follows the "select-only combobox" pattern of the w3c aria guide, so it works with the keyboard and screen readers:
 * the box keeps the focus at all times, and aria-activedescendant tells screen readers which choice is highlighted.
 */
export function Select({
  id,
  label,
  optional = false,
  value,
  onChange,
  options,
  placeholder = "Choose",
  emptyOptionLabel,
  errors = [],
  disabled = false,
}: SelectProps) {
  // the ids that link the box, the label, and the list together for screen readers.
  const labelId = `${id}-label`;
  const listboxId = `${id}-listbox`;
  const optionId = (index: number) => `${id}-option-${index}`;

  // every choice in the list, with the "nothing" choice first when the field allows it.
  const allOptions: SelectOption[] = emptyOptionLabel
    ? [{ value: "", label: emptyOptionLabel }, ...options]
    : options;
  // the place of the saved value in the list, or -1 when nothing (or an unknown value) is saved.
  const selectedIndex = allOptions.findIndex((option) => option.value === value);
  // the words in the closed box: the chosen choice, or the grey placeholder when nothing is chosen.
  const chosen = selectedIndex >= 0 && allOptions[selectedIndex].value !== "" ? allOptions[selectedIndex] : null;

  // true while the list is open.
  const [isOpen, setIsOpen] = useState(false);
  // the place of the highlighted choice (the one that the arrow keys move and Enter picks).
  const [activeIndex, setActiveIndex] = useState(0);
  // where the open list is drawn.
  const [position, setPosition] = useState<ListPosition | null>(null);

  // links to the box and the list, so a click outside both can close the list.
  const boxRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // the letters typed for "jump by typing", and the timer that forgets them.
  const typeaheadRef = useRef({ text: "", timer: 0 });

  // true when the field has at least one error message.
  const hasError = errors.length > 0;

  // opens the list under the box, with a choice highlighted (the saved one, or the first one).
  function openList(index?: number) {
    if (disabled) return;
    setPosition(measureListPosition(boxRef.current));
    setActiveIndex(index ?? (selectedIndex >= 0 ? selectedIndex : 0));
    setIsOpen(true);
  }

  // closes the list without changing the value.
  function closeList() {
    setIsOpen(false);
  }

  // saves the choice at this place and closes the list.
  function choose(index: number) {
    const option = allOptions[index];
    if (option) onChange(option.value);
    closeList();
  }

  /**
   * "jump by typing": finds the first choice whose words start with the letters typed in the last moment.
   * a single letter looks after the current choice first, so pressing "e" again moves from Economics to English.
   */
  function findByTyping(letter: string): number | null {
    const typeahead = typeaheadRef.current;
    // a new letter restarts the timer, so quick typing builds up a longer start, like "ph".
    window.clearTimeout(typeahead.timer);
    typeahead.text += letter.toLowerCase();
    typeahead.timer = window.setTimeout(() => {
      typeahead.text = "";
    }, TYPEAHEAD_RESET_MS);

    // the choice to start looking from.
    const current = isOpen ? activeIndex : Math.max(selectedIndex, 0);
    const start = typeahead.text.length === 1 ? current + 1 : current;
    // the list in the order to look: from "start" to the end, then from the top again.
    const ordered = [...allOptions.slice(start), ...allOptions.slice(0, start)];
    const match = ordered.find((option) => option.label.toLowerCase().startsWith(typeahead.text));
    return match ? allOptions.indexOf(match) : null;
  }

  /**
   * the keyboard rules of the aria pattern. the box keeps the focus while the list is open.
   */
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    // the place of the last choice.
    const last = allOptions.length - 1;
    // true for a key that types one visible letter, number, or sign (not a shortcut like ctrl + c).
    const isTypingKey = event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey;

    // the list is closed.
    if (!isOpen) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
        // preventDefault stops the page from scrolling (arrows, space) or a form from being sent (enter).
        event.preventDefault();
        openList();
      } else if (event.key === "Home") {
        event.preventDefault();
        openList(0);
      } else if (event.key === "End") {
        event.preventDefault();
        openList(last);
      } else if (isTypingKey) {
        const match = findByTyping(event.key);
        openList(match ?? undefined);
      }
      return;
    }

    // the list is open.
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, last));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((index) => Math.max(index - 1, 0));
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(activeIndex);
        break;
      case "Escape":
        event.preventDefault();
        closeList();
        break;
      case "Tab":
        // tab picks the highlighted choice and then moves on as usual, so no preventDefault here.
        choose(activeIndex);
        break;
      default:
        if (isTypingKey) {
          const match = findByTyping(event.key);
          if (match !== null) setActiveIndex(match);
        }
    }
  }

  // while the list is open: a click outside the box and the list closes it,
  // and the list follows the box when the page scrolls or the window changes size.
  useEffect(() => {
    if (!isOpen) return;

    // closes the list on a click or tap anywhere outside the box and the list.
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (boxRef.current?.contains(target) || listRef.current?.contains(target)) return;
      setIsOpen(false);
    }

    // draws the list again under the box, at its new place.
    function handleMove() {
      setPosition(measureListPosition(boxRef.current));
    }

    document.addEventListener("pointerdown", handlePointerDown);
    // "true" listens to scrolling inside any box of the page, not only the page itself.
    window.addEventListener("scroll", handleMove, true);
    window.addEventListener("resize", handleMove);

    // the cleanup removes the listeners when the list closes.
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("scroll", handleMove, true);
      window.removeEventListener("resize", handleMove);
    };
  }, [isOpen]);

  // keeps the highlighted choice in view, when the arrow keys move it below or above the visible part of the list.
  useEffect(() => {
    if (!isOpen) return;
    // "nearest" scrolls only as far as needed, so the list does not jump.
    document.getElementById(`${id}-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [isOpen, activeIndex, id]);

  // stops the "jump by typing" timer when the dropdown leaves the page.
  useEffect(() => {
    const typeahead = typeaheadRef.current;
    return () => window.clearTimeout(typeahead.timer);
  }, []);

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} optional={optional} />

      {/* the closed box. it is a real <button>, so the label's click and the tab key reach it,
          and role="combobox" tells screen readers that it opens a list of choices. */}
      <button
        ref={boxRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        // the label names the box. the chosen words inside the box are read as its value.
        aria-labelledby={labelId}
        // tells screen readers which choice is highlighted, while the focus stays on the box.
        aria-activedescendant={isOpen ? optionId(activeIndex) : undefined}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy(id, false, hasError)}
        disabled={disabled}
        onClick={() => (isOpen ? closeList() : openList())}
        onKeyDown={handleKeyDown}
        // leaving the box (for example with the mouse on another field) closes the list.
        onBlur={closeList}
        className={`${inputClasses(hasError)} flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {/* the chosen words, cut with "..." when too long. grey placeholder words while nothing is chosen. */}
        <span className={`truncate ${chosen ? "" : "text-muted/70"}`}>{chosen ? chosen.label : placeholder}</span>
        <ChevronIcon isOpen={isOpen} />
      </button>

      <FieldMessages id={id} errors={errors} />

      {/* the open list, drawn at the end of <body> through a portal, so no clipping box around the form can cut it off.
          "fixed" places it by the window, at the position measured under the box. */}
      {isOpen &&
        position &&
        createPortal(
          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            tabIndex={-1}
            // a press inside the list (also on its scrollbar) must not take the focus away from the box.
            onMouseDown={(event) => event.preventDefault()}
            style={{ top: position.top, left: position.left, width: position.width, maxHeight: position.maxHeight }}
            // the card look of the design system, a thin dark scrollbar, and a short fade-in when it appears.
            className="fixed z-50 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-glow transition-opacity duration-150 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin] starting:opacity-0 motion-reduce:transition-none"
          >
            {allOptions.map((option, index) => {
              const isSelected = option.value === value;
              const isActive = index === activeIndex;
              return (
                <li
                  // the value is unique in the list. the "nothing" choice has the value "", so it gets its own key.
                  key={option.value === "" ? "__empty__" : option.value}
                  id={optionId(index)}
                  role="option"
                  aria-selected={isSelected}
                  // the mouse moves the highlight too, so mouse and keyboard always agree.
                  onMouseMove={() => {
                    if (activeIndex !== index) setActiveIndex(index);
                  }}
                  onClick={() => choose(index)}
                  // at least 40px tall, so every choice is easy to tap on a phone.
                  className={`flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${
                    isActive ? "bg-surface-raised text-foreground" : "text-muted"
                  } ${isSelected ? "font-medium text-foreground" : ""}`}
                >
                  <span>{option.label}</span>
                  {/* the cyan tick marks the saved choice. screen readers already hear "selected" from aria-selected. */}
                  {isSelected && (
                    <span aria-hidden="true" className="text-accent">
                      <CheckIcon className="h-4 w-4" />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </div>
  );
}