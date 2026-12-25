"use client";

// borrows three react tools. "useId" makes a name that no other copy has.
// "useRef" is a memory that does not redraw the screen. "useState" is a memory that does.
// the two "type" words are only shapes for a drag event and a key event.
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
// borrows the writer of a clock time in 12 or 24 hour style, and the type of that choice.
import { formatClock, type TimeFormat } from "@/lib/session-time";
// borrows the shortest and longest session the server accepts.
import * as rules from "@/lib/sessions";

// one day and half a day, counted in minutes. one full turn of this clock is half a day.
const DAY = 24 * 60;
const HALF_DAY = 12 * 60;
// the middle of the drawing, and how far the two dots sit from it.
const CENTER = 150;
const REACH = 118;

// keeps a number of minutes inside one day. for example, -10 becomes 23:50.
const wrap = (minutes: number) => ((minutes % DAY) + DAY) % DAY;
// keeps a length inside the server's limits.
const clamp = (minutes: number) => Math.min(rules.DURATION_MAX, Math.max(rules.DURATION_MIN, minutes));
// turns minutes since midnight into "HH:MM".
const toText = (minutes: number) =>
  `${String(Math.floor(wrap(minutes) / 60)).padStart(2, "0")}:${String(wrap(minutes) % 60).padStart(2, "0")}`;
// turns "HH:MM" into minutes since midnight.
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

// finds the spot on the drawing for a time. "reach" is the distance from the middle.
function spot(minutes: number, reach: number) {
  // the angle, starting at 12 o'clock and turning to the right.
  const angle = ((minutes % HALF_DAY) / HALF_DAY) * 2 * Math.PI;
  return { x: CENTER + reach * Math.sin(angle), y: CENTER - reach * Math.cos(angle) };
}

// writes a length in a short way, for example "1 h 30 m".
function shortLength(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours} h` : "", rest ? `${rest} m` : ""].filter(Boolean).join(" ");
}

// reads a typed clock time. it returns every time the words could mean, the best guess first.
function readTime(text: string, format: TimeFormat, near: number): number[] {
  // accepts "7", "7pm", "7:05 pm", "7.05", and "19:05".
  const match = text.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(?:([ap])\.?(?:m\.?)?)?$/i);
  if (!match) return [];
  const hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  const half = match[3]?.toLowerCase();
  if (minute > 59 || hour > 23) return [];
  // with "am" or "pm" written, only hours 1 to 12 make sense.
  if (half) {
    if (hour < 1 || hour > 12) return [];
    return [((hour % 12) + (half === "p" ? 12 : 0)) * 60 + minute];
  }
  // in 24 hour style, or with an hour like 0 or 19, the words mean one time only.
  if (format === "24" || hour === 0 || hour > 12) return [hour * 60 + minute];
  // otherwise both halves of the day are possible. the half already chosen comes first.
  const morning = (hour % 12) * 60 + minute;
  return near < HALF_DAY ? [morning, morning + HALF_DAY] : [morning + HALF_DAY, morning];
}

// reads a typed length, such as "90", "1h 30m", "2h", "45m", or "1:30". "null" means not understood.
function readLength(text: string): number | null {
  const words = text.trim().toLowerCase();
  // only digits means minutes.
  if (/^\d+$/.test(words)) return Number(words);
  // "1:30" means hours and minutes.
  const clock = words.match(/^(\d{1,2}):([0-5]\d)$/);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  // "1h 30m", with either part left out.
  const parts = words.match(/^(?:(\d{1,2})\s*h(?:ours?|rs?)?)?\s*(?:(\d{1,3})\s*(?:m(?:in(?:ute)?s?)?)?)?$/);
  if (!parts || (!parts[1] && !parts[2])) return null;
  return Number(parts[1] ?? 0) * 60 + Number(parts[2] ?? 0);
}

// the three values that can be tapped and typed.
type Field = "start" | "end" | "length";

type TimeClockProps = {
  // the start time as "HH:MM", in 24 hour style, in bangladesh time.
  time: string;
  // the length in minutes.
  length: number;
  timeFormat: TimeFormat;
  // problems found by the form or the server.
  errors?: string[];
  onTimeChange: (time: string) => void;
  onLengthChange: (length: number) => void;
  // tells the form about a typed value that cannot be read, so the form does not save.
  onProblem: (problem: string) => void;
};

/** a clock for choosing the start and the length of a session, by dragging or by typing. */
export function TimeClock({ time, length, timeFormat, errors, onTimeChange, onLengthChange, onProblem }: TimeClockProps) {
  // a unique start for the ids inside this copy.
  const id = useId();
  // which value is being typed right now, the typed words, and what is wrong with them.
  const [editing, setEditing] = useState<Field | null>(null);
  const [draft, setDraft] = useState("");
  const [typingProblem, setTypingProblem] = useState("");
  // remembers the drag: which dot, the last pointer angle, and the value being built.
  const drag = useRef<{ which: "start" | "end"; last: number; value: number } | null>(null);
  // set when "Escape" closes a box, so leaving the box does not save the words.
  const isCancelled = useRef(false);

  const start = toMinutes(time);
  const end = wrap(start + length);
  const isAfternoon = start >= HALF_DAY;
  // writes minutes as a clock time in the chosen style.
  const clock = (minutes: number) => formatClock(toText(minutes), timeFormat);

  // saves a problem here and also tells the form.
  function report(problem: string) {
    setTypingProblem(problem);
    onProblem(problem);
  }

  // turns the pointer's place into minutes on the 12 hour face.
  function pointerMinutes(event: PointerEvent<SVGElement>) {
    // the box of the whole drawing on the screen.
    const box = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    // "atan2" gives the angle of a point. a full turn is changed into half a day of minutes.
    return ((Math.atan2(x, -y) / (2 * Math.PI)) * HALF_DAY + HALF_DAY) % HALF_DAY;
  }

  // runs while a dot is dragged.
  function move(event: PointerEvent<SVGElement>) {
    const current = drag.current;
    if (!current) return;
    const next = pointerMinutes(event);
    // the change since the last move. a jump over 12 o'clock is turned into a small step.
    let step = next - current.last;
    if (step > HALF_DAY / 2) step -= HALF_DAY;
    if (step < -HALF_DAY / 2) step += HALF_DAY;
    current.last = next;
    if (current.which === "start") {
      // adding up the steps lets the time pass 12, so "am" and "pm" switch by themselves.
      current.value += step;
      onTimeChange(toText(Math.round(current.value)));
    } else {
      current.value = clamp(current.value + step);
      onLengthChange(Math.round(current.value));
    }
  }

  // moves a dot with the arrow keys: 1 minute, or 15 minutes with "Shift".
  function handleKeys(which: "start" | "end", event: KeyboardEvent<SVGGElement>) {
    const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!direction) return;
    // stops the page from scrolling.
    event.preventDefault();
    const step = direction * (event.shiftKey ? 15 : 1);
    report("");
    setEditing(null);
    if (which === "start") onTimeChange(toText(start + step));
    else onLengthChange(clamp(length + step));
  }

  // opens a typing box with the value shown now.
  function open(field: Field) {
    isCancelled.current = false;
    report("");
    setDraft(field === "start" ? clock(start) : field === "end" ? clock(end) : shortLength(length));
    setEditing(field);
  }

  // reads the typed words. a good value is saved and the box closes.
  function commit() {
    if (!editing || isCancelled.current) return;
    if (editing === "start") {
      const [found] = readTime(draft, timeFormat, start);
      if (found === undefined) return report("Write a time like 7:05 PM or 19:05");
      onTimeChange(toText(found));
    } else {
      // a typed end time is changed into a length.
      const found =
        editing === "length"
          ? readLength(draft)
          : readTime(draft, timeFormat, start)
              .map((minutes) => wrap(minutes - start))
              .find((minutes) => minutes === clamp(minutes));
      if (found === null || found === undefined || found !== clamp(found)) {
        return report(
          editing === "length"
            ? `Write ${rules.DURATION_MIN} to ${rules.DURATION_MAX} minutes, like 90 or 1h 30m`
            : "The end must be 15 minutes to 8 hours after the start",
        );
      }
      onLengthChange(found);
    }
    report("");
    setEditing(null);
  }

  // puts the keyboard focus back on the value after the box closes.
  function refocus(field: Field) {
    requestAnimationFrame(() => document.getElementById(`${id}-${field}`)?.focus());
  }

  // one line under the clock: a coloured dot, a name, and the value.
  function row(field: Field, label: string, value: string, color: string) {
    return (
      <div className="flex items-center justify-between gap-3 border-b border-line py-3">
        <span className="flex items-center gap-2 text-sm text-muted">
          <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${color}`} />
          {label}
        </span>
        {editing === field ? (
          <input
            autoFocus
            aria-label={label}
            aria-invalid={typingProblem ? true : undefined}
            aria-describedby={`${id}-problem`}
            value={draft}
            maxLength={20}
            onFocus={(event) => event.target.select()}
            onChange={(event) => {
              setDraft(event.target.value);
              report("");
            }}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                // "Enter" must not send the whole form.
                event.preventDefault();
                commit();
                refocus(field);
              }
              if (event.key === "Escape") {
                isCancelled.current = true;
                report("");
                setEditing(null);
                refocus(field);
              }
            }}
            className="h-11 w-40 rounded-xl border border-primary bg-background/60 px-3 text-right font-display text-xl font-bold focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-hidden!"
          />
        ) : (
          <button type="button" id={`${id}-${field}`} onClick={() => open(field)} aria-label={`${label} ${value}. Change`}
            className="h-11 cursor-pointer rounded-xl border border-transparent px-3 font-display text-2xl font-bold hover:border-primary/60">
            {value}
          </button>
        )}
      </div>
    );
  }

  // one draggable dot on the clock.
  function handle(which: "start" | "end", minutes: number, color: string) {
    const { x, y } = spot(minutes, REACH);
    return (
      <g
        // tells screen readers that this dot works like a slider.
        role="slider"
        tabIndex={0}
        aria-label={which === "start" ? "Start time" : "End time"}
        aria-valuemin={which === "start" ? 0 : rules.DURATION_MIN}
        aria-valuemax={which === "start" ? DAY - 1 : rules.DURATION_MAX}
        aria-valuenow={which === "start" ? start : length}
        aria-valuetext={clock(minutes)}
        onKeyDown={(event) => handleKeys(which, event)}
        onPointerDown={(event) => {
          event.preventDefault();
          // keeps the drag alive when the pointer leaves the dot.
          event.currentTarget.setPointerCapture(event.pointerId);
          report("");
          setEditing(null);
          drag.current = { which, last: pointerMinutes(event), value: which === "start" ? start : length };
        }}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        className="group cursor-grab outline-none active:cursor-grabbing"
      >
        {/* an unseen bigger circle, so a finger can grab the dot more easily. */}
        <circle cx={x} cy={y} r={18} fill="transparent" />
        <circle cx={x} cy={y} r={13} strokeWidth={3} className={`${color} stroke-foreground group-focus-visible:stroke-[7px]`} />
      </g>
    );
  }

  // the two ends of the shaded slice.
  const from = spot(start, REACH);
  const to = spot(end, REACH);

  return (
    <fieldset className="min-w-0 rounded-xl border border-line bg-background/60 p-4">
      {/* "sr-only" text gives the group a name for screen readers. */}
      <legend className="sr-only">Time and length</legend>
      <div className="flex items-center justify-between gap-3">
        <p aria-hidden="true" className="font-display text-base font-semibold">Time and length</p>
        {timeFormat === "12" && (
          <div role="group" aria-label="AM or PM" className="flex rounded-full border border-line bg-background/60 p-1">
            {(["AM", "PM"] as const).map((half) => {
              const isOn = (half === "PM") === isAfternoon;
              return (
                <button key={half} type="button" aria-pressed={isOn}
                  // closes any typing box, then moves the start by half a day.
                  onClick={() => {
                    report("");
                    setEditing(null);
                    if (!isOn) onTimeChange(toText(start + HALF_DAY));
                  }}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold ${isOn ? "bg-linear-to-r from-primary-strong to-electric text-white" : "text-muted"}`}>
                  {half}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:gap-8">
        {/* "touch-none" stops the page from scrolling while a finger drags on the clock. */}
        <svg viewBox="0 0 300 300" className="w-full max-w-64 shrink-0 touch-none select-none">
          <defs>
            <linearGradient id={`${id}-slice`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="var(--color-primary)" />
              <stop offset="1" stopColor="var(--color-accent)" />
            </linearGradient>
          </defs>
          <circle cx={CENTER} cy={CENTER} r={132} className="fill-background stroke-line" />
          {/* the slice from the start to the end. the first "0 or 1" picks the long way round after 6 hours. */}
          <path d={`M${CENTER},${CENTER} L${from.x},${from.y} A${REACH},${REACH} 0 ${length > HALF_DAY / 2 ? 1 : 0} 1 ${to.x},${to.y} Z`}
            fill={`url(#${id}-slice)`} opacity={0.75} />
          {/* the two hands. */}
          <line x1={CENTER} y1={CENTER} x2={from.x} y2={from.y} strokeWidth={5} strokeLinecap="round" className="stroke-foreground" />
          <line x1={CENTER} y1={CENTER} x2={to.x} y2={to.y} strokeWidth={3} strokeLinecap="round" className="stroke-foreground" />
          <circle cx={CENTER} cy={CENTER} r={7} className="fill-foreground" />
          {/* the numbers come after the hands, so a hand never hides a number. */}
          {Array.from({ length: 12 }, (_, index) => {
            const { x, y } = spot(index * 60, 94);
            return (
              <text key={index} x={x} y={y + 5} textAnchor="middle" fontSize={14} paintOrder="stroke" strokeWidth={5} aria-hidden="true"
                className="pointer-events-none fill-foreground stroke-background">
                {index || 12}
              </text>
            );
          })}
          {handle("start", start, "fill-primary")}
          {handle("end", end, "fill-accent")}
        </svg>

        <div className="w-full min-w-0 flex-1">
          {row("start", "Starts", clock(start), "bg-primary")}
          {row("end", "Ends", clock(end), "bg-accent")}
          {row("length", "Length", shortLength(length), "bg-muted")}
          {/* a session may run past midnight. this line makes that clear. */}
          {start + length >= DAY && <p className="mt-2 text-xs text-accent">The session ends on the next day.</p>}
          <p className="mt-3 text-xs text-muted">Drag a dot, or tap a value to type it. Bangladesh time.</p>
        </div>
      </div>

      {/* "aria-live" makes a screen reader say a new problem. */}
      <p id={`${id}-problem`} aria-live="polite" className="mt-2 text-sm text-danger empty:hidden">
        {typingProblem || errors?.[0]}
      </p>
    </fieldset>
  );
}
