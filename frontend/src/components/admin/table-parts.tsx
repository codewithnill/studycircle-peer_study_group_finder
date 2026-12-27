// the shared look of the admin tables: the panel, the pills, the letter tiles, and the fill bar.

// borrows the ReactNode type ("anything react can draw").
import type { ReactNode } from "react";

// the colors a pill can have. "as const" is not needed, because the type lists every name.
export type Tone = "green" | "red" | "amber" | "gray" | "blue" | "violet" | "cyan";

// the classes of each color. every class is written in full, so tailwind can find it.
const TONES: Record<Tone, string> = {
  green: "border-emerald-400/45 bg-emerald-400/15 text-emerald-400",
  red: "border-danger/45 bg-danger/15 text-danger",
  amber: "border-amber-400/45 bg-amber-400/15 text-amber-400",
  gray: "border-muted/40 bg-muted/10 text-muted",
  blue: "border-sky-400/45 bg-sky-400/15 text-sky-400",
  violet: "border-violet-400/45 bg-violet-400/15 text-violet-300",
  cyan: "border-accent/45 bg-accent/15 text-accent",
};

// the colored left edge of a table row. it goes on the "tr" and paints its first cell.
export const ROW_EDGE: Record<Tone, string> = {
  green: "[&>td:first-child]:border-l-emerald-400",
  red: "[&>td:first-child]:border-l-danger",
  amber: "[&>td:first-child]:border-l-amber-400",
  gray: "[&>td:first-child]:border-l-muted",
  blue: "[&>td:first-child]:border-l-sky-400",
  violet: "[&>td:first-child]:border-l-violet-400",
  cyan: "[&>td:first-child]:border-l-accent",
};

// the colored left edge of a card.
export const CARD_EDGE: Record<Tone, string> = {
  green: "border-l-emerald-400",
  red: "border-l-danger",
  amber: "border-l-amber-400",
  gray: "border-l-muted",
  blue: "border-l-sky-400",
  violet: "border-l-violet-400",
  cyan: "border-l-accent",
};

// a row lights up under the mouse.
export const ROW = "[&>td]:transition hover:[&>td]:bg-primary/15 hover:[&>td]:border-y-primary/70 hover:[&>td:last-child]:border-r-primary/70";
// one cell. the first and last cells get round corners, so the row looks like one card.
export const CELL = "border-y border-line bg-surface-raised/60 px-3 py-3 align-middle first:rounded-l-xl first:border-l-4 last:rounded-r-xl last:border-r";
// one column title.
export const HEAD = "px-3 pt-2 text-xs font-semibold uppercase tracking-wider text-violet-300";
// a card, for phones and for the lists.
export const CARD = "rounded-xl border border-l-4 border-line bg-surface-raised/60 p-3 transition hover:bg-primary/15";

// the gradients of the letter tiles.
const GRADIENTS = [
  "from-violet-600 to-purple-500",
  "from-cyan-600 to-blue-600",
  "from-emerald-600 to-cyan-600",
  "from-amber-600 to-red-600",
  "from-pink-600 to-violet-600",
];

// the pill colors that a category can get.
const CATEGORY_TONES: Tone[] = ["violet", "cyan", "amber", "blue"];

/**
 * gives the same color to the same word every time, by adding up the codes of its letters.
 */
export function toneFor(word: string): Tone {
  let sum = 0;
  for (let index = 0; index < word.length; index += 1) sum += word.charCodeAt(index);
  return CATEGORY_TONES[sum % CATEGORY_TONES.length];
}

/**
 * makes one or two letters: the first letters of the first and last word,
 * or the first two letters of a single word when "twoFromOne" is on.
 */
function lettersOf(name: string, twoFromOne: boolean): string {
  const words = name.trim().split(/\s+/);
  if (words.length > 1) return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
  return words[0].slice(0, twoFromOne ? 2 : 1).toUpperCase();
}

/**
 * a small colored square (or circle) with letters. it is decoration, so screen readers skip it.
 * "seed" is the row's id, so one row keeps one color.
 */
export function Tile({ name, seed, round = false, small = false, faded = false }: { name: string; seed: number; round?: boolean; small?: boolean; faded?: boolean }) {
  const color = faded ? "from-slate-600 to-slate-700" : GRADIENTS[seed % GRADIENTS.length];
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center bg-linear-to-br font-display font-bold text-white ${color} ${round ? "rounded-full" : "rounded-xl"} ${small ? "h-8 w-8 text-xs" : "h-11 w-11 text-sm"}`}
    >
      {lettersOf(name, !round)}
    </span>
  );
}

/**
 * a rounded label. all pills share one width, so they line up in a column.
 * the word is always shown, so color is not the only sign.
 */
export function Pill({ tone, dot = false, icon, wide = false, children }: { tone: Tone; dot?: boolean; icon?: ReactNode; wide?: boolean; children: string }) {
  return (
    <span title={children} className={`inline-flex h-7 items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-semibold ${wide ? "w-40" : "w-28"} ${TONES[tone]}`}>
      {/* "bg-current" paints the dot in the color of the text. */}
      {dot && <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />}
      {icon}
      {/* "truncate" cuts a very long word with "..." and the title above shows it in full. */}
      <span className="truncate">{children}</span>
    </span>
  );
}

// the drawings of the small icons.
const ICON_PATHS = {
  calendar: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4",
  online: "M4 9a12 12 0 0 1 16 0M7 13a7 7 0 0 1 10 0M12 18h.01",
  place: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 10h.01",
};

/**
 * a small line icon. it sits next to words, so screen readers skip it.
 */
export function SmallIcon({ name }: { name: keyof typeof ICON_PATHS }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

/**
 * how full a group is: the numbers and a bar. the bar turns amber when the group is full.
 */
export function Meter({ used, max }: { used: number; max: number }) {
  // never more than 100 percent, and never a division by zero.
  const percent = max > 0 ? Math.min(100, (used / max) * 100) : 0;
  return (
    <div className="whitespace-nowrap">
      <p>
        <span className="font-semibold">{used}</span> <span className="text-muted">of {max}</span>
      </p>
      {/* the bar repeats the numbers, so screen readers skip it. */}
      <div aria-hidden="true" className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-line">
        <div className={`h-full ${used >= max ? "bg-amber-400" : "bg-accent"}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

// the props of the panel.
type TablePanelProps = {
  title: string;
  // how many rows there are on all pages together.
  total: number;
  // the order of the rows, in words.
  order: string;
  // the number of this page, and how many rows it shows.
  page: number;
  shown: number;
  pageSize: number;
  // the page buttons.
  pager: ReactNode;
  children: ReactNode;
};

/**
 * the frame around a table: a colored title bar with the total, the rows, and the page buttons.
 * it does not use "overflow-hidden", because that would cut off the "jump to page" box of the page buttons.
 */
export function TablePanel({ title, total, order, page, shown, pageSize, pager, children }: TablePanelProps) {
  // the place of the first row of this page in the whole list.
  const first = (page - 1) * pageSize + 1;

  return (
    <section aria-label={title} className="rounded-2xl border border-primary/40 bg-surface/80 shadow-glow">
      <div className="flex items-center justify-between gap-3 rounded-t-2xl border-b border-line bg-linear-to-r from-primary-strong/35 via-electric/20 to-accent/10 px-4 py-3 sm:px-5">
        <h2 className="flex items-center gap-2.5 font-display font-bold">
          {title}
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs text-background">{total}</span>
        </h2>
        <p className="text-xs text-muted">{order}</p>
      </div>

      {children}

      {/* the count on the left and the buttons on the right. stacked on a phone. */}
      <div className="flex flex-col items-center gap-3 border-t border-line px-4 py-3 sm:flex-row sm:justify-between sm:px-5">
        {/* role="status" makes a screen reader read the new count. */}
        <p role="status" className="text-xs text-muted">
          Showing {first} to {first + shown - 1} of {total}
        </p>
        {pager}
      </div>
    </section>
  );
}
