// "use client" must be the very first line. this form runs in the browser,
// because it remembers what is typed and reacts to clicks.
"use client";

// useState remembers a value between draws. FormEvent describes the "send" action of a form.
import { useState, type FormEvent } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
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
  // runs when "search" is pressed.
  onSearch: (filters: GroupFilters) => void;
  onClear: () => void;
};

/**
 * the search box and the filters. typing changes only a "draft" copy.
 * the search runs on the "search" button or the enter key, so several filters can be set before one search.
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
  // the applied filters written as one text, to notice when the address changes.
  const appliedKey = JSON.stringify(applied);
  // the draft, together with the address text it was copied from.
  const [form, setForm] = useState({ key: appliedKey, draft: applied });
  // true while the filter panel is open on a phone.
  const [isOpen, setIsOpen] = useState(false);

  // when the address changes (back button, "clear filters"), the boxes are filled again.
  // react allows this update during a draw, and it keeps the keyboard focus where it is.
  if (form.key !== appliedKey) {
    setForm({ key: appliedKey, draft: applied });
  }
  const { draft } = form;

  // changes one value of the draft.
  function update(key: FilterKey, value: string) {
    setForm((current) => ({ ...current, draft: { ...current.draft, [key]: value } }));
  }

  // runs when the form is sent.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the whole page.
    event.preventDefault();
    onSearch(draft);
  }

  // how many filters are on, for the phone button.
  const count = countFilters(applied);
  // true when anything at all is applied.
  const hasFilters = count > 0 || applied.q !== "";

  return (
    // role="search" tells screen readers that this form searches.
    <form
      role="search"
      aria-label="Study groups"
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-4 sm:p-6"
    >
      {/* the search box and its buttons. stacked on a phone, one row from 640px. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <FormField
            id="q"
            label="Search by title or topic"
            type="search"
            placeholder="For example: graph theory"
            maxLength={SEARCH_TEXT_MAX_LENGTH}
            value={draft.q}
            onChange={(event) => update("q", event.target.value)}
            errors={errors.q}
          />
        </div>
        <div className="flex gap-3">
          {/* type="submit" makes this button send the form. */}
          <button type="submit" className={`${buttonStyles()} flex-1 sm:flex-none`}>
            Search
          </button>
          {/* the phone only button that opens and closes the filters. "md:hidden" removes it on wide screens. */}
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls="group-filters"
            onClick={() => setIsOpen((open) => !open)}
            className={`${buttonStyles({ variant: "outline" })} flex-1 sm:flex-none md:hidden!`}
          >
            {count > 0 ? `Filters (${count})` : "Filters"}
          </button>
        </div>
      </div>

      {/* the filters. on a phone they show only when opened. from 768px they always show, in three columns. */}
      <div id="group-filters" className={`${isOpen ? "grid" : "hidden"} gap-4 sm:grid-cols-2 md:grid md:grid-cols-3`}>
        <Select
          id="subject_id"
          label="Subject"
          placeholder="Any subject"
          emptyOptionLabel="Any subject"
          options={toOptions(subjects)}
          value={draft.subject_id}
          onChange={(value) => update("subject_id", value)}
          errors={errors.subject_id}
        />
        <Select
          id="level_id"
          label="Level"
          placeholder="Any level"
          emptyOptionLabel="Any level"
          options={toOptions(levels)}
          value={draft.level_id}
          onChange={(value) => update("level_id", value)}
          errors={errors.level_id}
        />
        <Select
          id="mode"
          label="Mode"
          placeholder="Any mode"
          emptyOptionLabel="Any mode"
          options={MODE_OPTIONS}
          value={draft.mode}
          onChange={(value) => update("mode", value)}
          errors={errors.mode}
        />
        <FormField
          id="location"
          label="Location"
          type="text"
          placeholder="For example: Dhaka"
          maxLength={LOCATION_MAX_LENGTH}
          value={draft.location}
          onChange={(event) => update("location", event.target.value)}
          errors={errors.location}
        />
        <DatePicker
          id="exam_from"
          label="Exam from"
          value={draft.exam_from}
          onChange={(value) => update("exam_from", value)}
          errors={errors.exam_from}
        />
        <DatePicker
          id="exam_to"
          label="Exam to"
          value={draft.exam_to}
          onChange={(value) => update("exam_to", value)}
          // the range message from the server shows under the second date box.
          errors={rangeError ? [rangeError] : errors.exam_to}
        />
      </div>

      {hasFilters && (
        <button type="button" onClick={onClear} className={`${buttonStyles({ variant: "ghost", size: "sm" })} self-start`}>
          Clear filters
        </button>
      )}
    </form>
  );
}
