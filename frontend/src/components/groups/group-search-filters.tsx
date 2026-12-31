// "use client" must be the very first line. this form runs in the browser,
// because it remembers what is typed and reacts to clicks.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// borrows the line drawings of the study hub, for the search icon.
import { HubIcon } from "@/components/dashboard/hub-look";
// borrows the shared button look.
import { buttonStyles, flatButtonStyles } from "@/components/ui/button-styles";
// borrows the cross of the "Clear filters" button.
import { CloseIcon, SlidersIcon } from "@/components/ui/icons";
// borrows the shared date field, text box, and dropdown, so this form matches every other form.
import { DatePicker } from "@/components/ui/date-picker";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
// borrows the search helpers and their types.
import {
  countFilters,
  LOCATION_MAX_LENGTH,
  SEARCH_TEXT_MAX_LENGTH,
  type FilterKey,
  type GroupFilters,
} from "@/lib/group-search";
// borrows the error shape of a 400 reply, and the shape of a dropdown row.
import type { FieldErrors } from "@/lib/api-error";
import type { LookupOption } from "@/types/group";

// the two choices of the mode dropdown. the values are the exact words of the fixed values file.
const MODE_OPTIONS = [
  { value: "online", label: "Online" },
  { value: "in_person", label: "In person" },
];

// turns the rows of the api into dropdown choices. a dropdown value is always text.
function toOptions(rows: LookupOption[]) {
  return rows.map((row) => ({ value: String(row.id), label: row.name }));
}

// how long typing must pause before the search runs, in milliseconds.
// without this pause, every letter would ask the server once.
const TYPING_PAUSE_MS = 400;

// one typed box. "value" is what the box shows, "sent" is the last text given to the search,
// and "seen" is the last text read from the page address.
type TextBox = { value: string; sent: string; seen: string };

// makes a box that starts with the text of the address.
function newTextBox(text: string): TextBox {
  return { value: text, sent: text, seen: text };
}

// brings a box up to date after the address changed.
function followAddress(box: TextBox, address: string): TextBox {
  // the address holds the text that was just sent: the box stays as typed, so no newer letter is lost.
  if (address === box.sent.trim()) return { ...box, seen: address };
  // the change came from somewhere else (for example the back button), so the box takes the new text.
  return newTextBox(address);
}

// the props of the form.
type GroupSearchFiltersProps = {
  // the filters that are in the page address now.
  applied: GroupFilters;
  subjects: LookupOption[];
  levels: LookupOption[];
  // messages from a 400 reply, listed by field.
  errors: FieldErrors;
  // the message for a bad exam day range, or null.
  rangeError: string | null;
  // runs on every change. "isTyping" is true when the change came from a typed box.
  onSearch: (filters: GroupFilters, isTyping: boolean) => void;
  onClear: () => void;
};

/**
 * the search box and the filters. the search runs by itself:
 * at once for a dropdown or a date, and after a short pause for typed text.
 */
export function GroupSearchFilters({
  applied,
  subjects,
  levels,
  errors,
  rangeError,
  onSearch,
  onClear,
}: GroupSearchFiltersProps) {
  // the two typed boxes.
  const [q, setQ] = useState(() => newTextBox(applied.q));
  const [location, setLocation] = useState(() => newTextBox(applied.location));
  // true while the filter panel is open on a phone.
  const [isOpen, setIsOpen] = useState(false);

  // when the address changes, the boxes are checked. react allows this update during a draw.
  if (q.seen !== applied.q) setQ(followAddress(q, applied.q));
  if (location.seen !== applied.location)
    setLocation(followAddress(location, applied.location));

  // runs the search once typing pauses. each new letter cancels the earlier timer.
  useEffect(() => {
    // nothing new was typed.
    if (
      q.value.trim() === q.sent.trim() &&
      location.value.trim() === location.sent.trim()
    )
      return;

    const timer = window.setTimeout(() => {
      // remembers what is being sent, then searches.
      setQ((box) => ({ ...box, sent: q.value }));
      setLocation((box) => ({ ...box, sent: location.value }));
      onSearch({ ...applied, q: q.value, location: location.value }, true);
    }, TYPING_PAUSE_MS);

    return () => window.clearTimeout(timer);
  }, [q, location, applied, onSearch]);

  // runs at once for a dropdown or a date. text that is still waiting goes along.
  function choose(key: FilterKey, value: string) {
    setQ((box) => ({ ...box, sent: box.value }));
    setLocation((box) => ({ ...box, sent: box.value }));
    onSearch(
      { ...applied, q: q.value, location: location.value, [key]: value },
      false,
    );
  }

  // empties the boxes too, so waiting text is not searched after the clear.
  function clear() {
    setQ((box) => ({ ...box, value: "", sent: "" }));
    setLocation((box) => ({ ...box, value: "", sent: "" }));
    onClear();
  }

  // how many filters are on, for the phone button.
  const count = countFilters(applied);
  // true when anything at all is applied.
  const hasFilters = count > 0 || q.value !== "" || location.value !== "";

  return (
    // role="search" tells screen readers that this form searches.
    <form
      role="search"
      aria-label="Study groups"
      // the search runs by itself, so the enter key must not reload the page.
      onSubmit={(event) => event.preventDefault()}
      className="rounded-2xl border border-primary/40 bg-surface/80 shadow-glow"
    >
      {/* the colored title bar, the same look as on the admin tables. */}
      <div className="flex items-center gap-2.5 rounded-t-2xl border-b border-line bg-linear-to-r from-primary-strong/35 via-electric/20 to-accent/10 px-4 py-3 sm:px-6">
        <span className="text-accent"><HubIcon name="search" className="h-5 w-5" /></span>
        <h2 className="font-display font-bold">Search and filter</h2>
        {/* how many filters are on. it is left out when none is. */}
        {count > 0 && (
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-background">
            {count}
            <span className="sr-only"> filters on</span>
          </span>
        )}
      </div>

      <div className="flex flex-col gap-4 p-4 sm:p-6">
        {/* the search box. on a phone the "filters" button sits under it. */}
        <div className="flex flex-col gap-3">
          {/* "relative" lets the icon sit inside the box. "[&_input]:pl-10" makes room for it. */}
          <div className="relative [&_input]:pl-10">
            <FormField
              id="q"
              label="Search by title or topic"
              type="search"
              placeholder="For example: graph theory"
              maxLength={SEARCH_TEXT_MAX_LENGTH}
              value={q.value}
              onChange={(event) => setQ({ ...q, value: event.target.value })}
              errors={errors.q}
            />
            {/* the icon is decoration, and clicks pass through it to the box. */}
            <span className="pointer-events-none absolute top-10 left-3.5 text-muted">
              <HubIcon name="search" className="h-4 w-4" />
            </span>
          </div>
          {/* the phone only button that opens and closes the filters. "md:hidden" removes it on wide screens. */}
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls="group-filters"
            onClick={() => setIsOpen((open) => !open)}
            className={`${buttonStyles({ variant: "outline" })} md:hidden!`}
          >
            <SlidersIcon className="h-4 w-4 text-accent" />
            {count > 0 ? `Filters (${count})` : "Filters"}
          </button>
        </div>

        {/* the filters. on a phone they show only when opened. from 768px they always show, in three columns. */}
        <div
          id="group-filters"
          className={`${isOpen ? "grid" : "hidden"} gap-4 sm:grid-cols-2 md:grid md:grid-cols-3`}
        >
          <Select
            id="subject_id"
            label="Subject"
            placeholder="Any subject"
            emptyOptionLabel="Any subject"
            options={toOptions(subjects)}
            value={applied.subject_id}
            onChange={(value) => choose("subject_id", value)}
            errors={errors.subject_id}
          />
          <Select
            id="level_id"
            label="Level"
            placeholder="Any level"
            emptyOptionLabel="Any level"
            options={toOptions(levels)}
            value={applied.level_id}
            onChange={(value) => choose("level_id", value)}
            errors={errors.level_id}
          />
          <Select
            id="mode"
            label="Mode"
            placeholder="Any mode"
            emptyOptionLabel="Any mode"
            options={MODE_OPTIONS}
            value={applied.mode}
            onChange={(value) => choose("mode", value)}
            errors={errors.mode}
          />
          <FormField
            id="location"
            label="Location"
            type="text"
            placeholder="For example: Boston"
            maxLength={LOCATION_MAX_LENGTH}
            value={location.value}
            onChange={(event) =>
              setLocation({ ...location, value: event.target.value })
            }
            errors={errors.location}
          />
          <DatePicker
            id="exam_from"
            label="Exam from"
            value={applied.exam_from}
            onChange={(value) => choose("exam_from", value)}
            errors={errors.exam_from}
          />
          <DatePicker
            id="exam_to"
            label="Exam to"
            value={applied.exam_to}
            onChange={(value) => choose("exam_to", value)}
            // the range message from the server shows under the second date box.
            errors={rangeError ? [rangeError] : errors.exam_to}
          />
        </div>

        {hasFilters && (
          // the same quiet look as the other small buttons: no fill color, and only the icon is colored.
          <button
            type="button"
            onClick={clear}
            className={`${flatButtonStyles({ variant: "outline", size: "sm" })} self-end`}
          >
            <CloseIcon className="h-4 w-4 text-danger" />
            Clear filters
          </button>
        )}
      </div>
    </form>
  );
}
