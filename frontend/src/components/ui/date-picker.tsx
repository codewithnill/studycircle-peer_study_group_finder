// "use client" must be the very first line. the calendar runs in the browser,
// because it opens and closes, follows the keyboard, and measures where to draw itself.
"use client";

// useEffect runs code after a draw. useRef keeps a link to an element. useState remembers a value between draws.
// KeyboardEvent describes a key press.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
// createPortal draws a piece of a component at another place of the page (here: the end of <body>).
import { createPortal } from "react-dom";
// borrows the label, error lines, box look, and aria helper, so this field matches every other field.
import { describedBy, FieldLabel, FieldMessages, inputClasses } from "@/components/ui/form-field";
// borrows the date writer ("5 January 2027") and "today" in bangladesh.
import { formatExamDate, todayInBangladesh } from "@/lib/exam-date";
// borrows a shared drawn icon, so the same sign looks the same everywhere.
import { DoubleChevronLeftIcon, ChevronLeftIcon, ChevronRightIcon, DoubleChevronRightIcon } from "@/components/ui/icons";

// the size of the open calendar in pixels, used to place it inside the window.
const PANEL_WIDTH = 304;
const PANEL_HEIGHT = 356;
// the space between the box and the calendar, and between the calendar and the window edge.
const GAP = 6;
const EDGE = 8;

// the short day names of the top row. the week starts on sunday.
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

// writes the title of the calendar, for example "January 2027".
const MONTH_TITLE = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });

// every date here is text like "2027-01-05". the math is done in utc, so no time zone can move a day.

// turns the text into a date object.
function toDate(text: string): Date {
  return new Date(`${text}T00:00:00Z`);
}

// turns a date object back into the text.
function toText(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// true only for a real day written the right way. the value may come from the page address, so it is checked.
function isRealDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = toDate(text);
  // a day that does not exist (31 february) does not come back as the same text.
  return !Number.isNaN(date.getTime()) && toText(date) === text;
}

// moves a date by a number of days.
function addDays(text: string, days: number): string {
  const date = toDate(text);
  date.setUTCDate(date.getUTCDate() + days);
  return toText(date);
}

// moves a date by a number of months. a day that the new month lacks becomes its last day.
function addMonths(text: string, months: number): string {
  const date = toDate(text);
  const day = date.getUTCDate();
  // goes to day 1 first, so a short month is never jumped over.
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  // "day 0" of the next month is the last day of this month.
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return toText(date);
}

// gives the 42 days (6 weeks) shown for the month of the given date.
function monthDays(text: string): string[] {
  const first = `${text.slice(0, 7)}-01`;
  // goes back to the sunday on or before day 1.
  const start = addDays(first, -toDate(first).getUTCDay());
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

// works out where the calendar goes: under the box, or above it when there is no room under it.
// it is always kept inside the window.
function measurePosition(box: HTMLElement | null) {
  if (!box) return null;
  const rect = box.getBoundingClientRect();
  const width = Math.min(PANEL_WIDTH, window.innerWidth - EDGE * 2);
  const below = rect.bottom + GAP;
  const above = rect.top - GAP - PANEL_HEIGHT;
  let top = below;
  if (below + PANEL_HEIGHT > window.innerHeight - EDGE) {
    top = above >= EDGE ? above : Math.max(EDGE, window.innerHeight - PANEL_HEIGHT - EDGE);
  }
  const left = Math.max(EDGE, Math.min(rect.left, window.innerWidth - width - EDGE));
  return { top, left, width };
}

// the look of the small round buttons at the top of the calendar.
const NAV_BUTTON =
  "flex h-9 w-9 items-center justify-center rounded-lg text-lg text-muted transition hover:bg-surface-raised hover:text-foreground";

// the props of the field.
type DatePickerProps = {
  id: string;
  label: string;
  // "2027-01-05", or "" when no day is chosen.
  value: string;
  onChange: (value: string) => void;
  errors?: string[];
  // adds "(optional)" to the label.
  optional?: boolean;
  // the grey words while no day is chosen.
  placeholder?: string;
  // the earliest day that can be picked, like "2027-01-05". without it, every day can be picked.
  min?: string;
};

/**
 * the site-wide date field, in place of the browser's own date box.
 * a button shows the chosen day, and a click opens a calendar.
 * keyboard: arrows move by day and week, home and end go to the start and end of the week,
 * page up and page down move by month (with shift: by year), enter picks, and escape closes.
 */
export function DatePicker({ id, label, value, onChange, errors = [], optional = false, placeholder = "Any day", min }: DatePickerProps) {
  // the chosen day, or "" when the value is empty or not a real day.
  const selected = isRealDate(value) ? value : "";
  // where the calendar is drawn. null means closed.
  const [position, setPosition] = useState<ReturnType<typeof measurePosition>>(null);
  // the day the arrow keys are on. it also decides which month shows.
  const [focused, setFocused] = useState("2000-01-01");
  // true when the focus must move to that day after the next draw.
  const moveFocusRef = useRef(false);
  const boxRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const isOpen = position !== null;
  const hasError = errors.length > 0;
  const today = todayInBangladesh(new Date());

  // opens the calendar on the chosen day, or on today.
  function open() {
    setFocused(selected || today);
    moveFocusRef.current = true;
    setPosition(measurePosition(boxRef.current));
  }

  // closes the calendar and puts the focus back on the box.
  function close() {
    setPosition(null);
    boxRef.current?.focus();
  }

  // saves a day and closes.
  function choose(day: string) {
    // a day before the earliest one is ignored. "" (clear) always works.
    if (day && min && day < min) return;
    onChange(day);
    close();
  }

  // moves the focus to the wanted day, after the calendar is drawn.
  useEffect(() => {
    if (!isOpen || !moveFocusRef.current) return;
    moveFocusRef.current = false;
    panelRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focused}"]`)?.focus();
  }, [isOpen, focused]);

  // while open: a click outside closes it, and it follows the box on scroll and resize.
  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (boxRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setPosition(null);
    }

    function handleMove() {
      setPosition(measurePosition(boxRef.current));
    }

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("scroll", handleMove, true);
    window.addEventListener("resize", handleMove);
    // the cleanup removes the listeners when the calendar closes.
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("scroll", handleMove, true);
      window.removeEventListener("resize", handleMove);
    };
  }, [isOpen]);

  // keys that work anywhere inside the calendar.
  function handlePanelKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    // tab stays inside the calendar, because the calendar is drawn at the end of the page.
    if (event.key === "Tab") {
      // only the buttons that tab can reach: all but the other days of the grid.
      const items = Array.from(panelRef.current?.querySelectorAll<HTMLButtonElement>("button:not([tabindex='-1'])") ?? []);
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  }

  // keys that move between days.
  function handleGridKey(event: KeyboardEvent<HTMLDivElement>) {
    const weekday = toDate(focused).getUTCDay();
    let next: string;
    if (event.key === "ArrowLeft") next = addDays(focused, -1);
    else if (event.key === "ArrowRight") next = addDays(focused, 1);
    else if (event.key === "ArrowUp") next = addDays(focused, -7);
    else if (event.key === "ArrowDown") next = addDays(focused, 7);
    else if (event.key === "Home") next = addDays(focused, -weekday);
    else if (event.key === "End") next = addDays(focused, 6 - weekday);
    else if (event.key === "PageUp") next = addMonths(focused, event.shiftKey ? -12 : -1);
    else if (event.key === "PageDown") next = addMonths(focused, event.shiftKey ? 12 : 1);
    else return;
    // stops the page from scrolling.
    event.preventDefault();
    moveFocusRef.current = true;
    setFocused(next);
  }

  // the days of the shown month, cut into 6 rows of 7.
  const days = monthDays(focused);
  const weeks = Array.from({ length: 6 }, (_, row) => days.slice(row * 7, row * 7 + 7));
  const month = focused.slice(0, 7);

  // the buttons that change the month or the year.
  const navButtons = [
    { Arrow: DoubleChevronLeftIcon, name: "Previous year", months: -12 },
    { Arrow: ChevronLeftIcon, name: "Previous month", months: -1 },
    { Arrow: ChevronRightIcon, name: "Next month", months: 1 },
    { Arrow: DoubleChevronRightIcon, name: "Next year", months: 12 },
  ];

  function navButton({ Arrow, name, months }: (typeof navButtons)[number]) {
    return (
      <button key={name} type="button" aria-label={name} className={NAV_BUTTON} onClick={() => setFocused(addMonths(focused, months))}>
        <Arrow className="mx-auto h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} optional={optional} />

      {/* the closed box. its name for screen readers is the label and then the chosen day. */}
      <button
        ref={boxRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-describedby={describedBy(id, false, hasError)}
        onClick={() => (isOpen ? setPosition(null) : open())}
        className={`${inputClasses(hasError)} flex cursor-pointer items-center justify-between gap-2 text-left`}
      >
        <span id={`${id}-value`} className={`truncate ${selected ? "" : "text-muted/70"}`}>
          {selected ? formatExamDate(selected) : placeholder}
        </span>
        {/* a small calendar picture. screen readers skip it. */}
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-accent">
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      </button>

      <FieldMessages id={id} errors={errors} />

      {position &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label={`Choose a day: ${label}`}
            onKeyDown={handlePanelKey}
            style={position}
            className="fixed z-50 flex max-h-[calc(100dvh-1rem)] flex-col gap-2 overflow-y-auto rounded-2xl border border-primary/50 bg-surface p-3 shadow-glow transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none"
          >
            {/* the month title between the arrows. */}
            <div className="flex items-center justify-between">
              <div className="flex">{navButtons.slice(0, 2).map(navButton)}</div>
              <p aria-live="polite" className="font-display text-sm font-semibold">
                {MONTH_TITLE.format(toDate(focused))}
              </p>
              <div className="flex">{navButtons.slice(2).map(navButton)}</div>
            </div>

            <div role="grid" aria-label={MONTH_TITLE.format(toDate(focused))} onKeyDown={handleGridKey}>
              <div role="row" className="grid grid-cols-7">
                {WEEKDAYS.map((name) => (
                  <span key={name} role="columnheader" className="py-1 text-center text-xs font-semibold text-muted">
                    {name}
                  </span>
                ))}
              </div>
              {weeks.map((week) => (
                <div key={week[0]} role="row" className="grid grid-cols-7">
                  {week.map((day) => {
                    const isSelected = day === selected;
                    const isToday = day === today;
                    // true for a day before the earliest one.
                    const isBlocked = min !== undefined && day < min;
                    // one look per state. days of the next or last month are faded.
                    const look = isBlocked
                      ? "cursor-not-allowed! text-muted/30 line-through"
                      : isSelected
                      ? "bg-linear-to-br from-primary-strong to-electric font-bold text-white"
                      : `hover:bg-surface-raised ${day.startsWith(month) ? "text-foreground" : "text-muted/50"} ${isToday ? "border border-accent text-accent!" : ""}`;
                    return (
                      <div key={day} role="gridcell" aria-selected={isSelected} className="flex justify-center">
                        <button
                          type="button"
                          data-day={day}
                          // only one day can be reached with tab. the arrows move between days.
                          tabIndex={day === focused ? 0 : -1}
                          aria-label={formatExamDate(day)}
                          aria-current={isToday ? "date" : undefined}
                          // "aria-disabled" (not "disabled") keeps the day reachable with the arrow keys.
                          aria-disabled={isBlocked || undefined}
                          onClick={() => choose(day)}
                          className={`h-9 w-full max-w-9 cursor-pointer rounded-lg text-sm transition ${look}`}
                        >
                          {Number(day.slice(8))}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="flex justify-between border-t border-line pt-2">
              <button type="button" onClick={() => choose("")} className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-raised hover:text-foreground">
                Clear
              </button>
              <button type="button" onClick={() => choose(today)} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-accent hover:bg-surface-raised">
                Today
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
