// borrows the ReactNode type ("anything react can draw"), and useId (a name that no other part has).
import { useId, type ReactNode } from "react";
// borrows the hook that tells when an element has scrolled into view.
import { useInView } from "@/hooks/use-in-view";
// borrows the hook that counts from 0 up to the number.
import { useAnimatedNumber } from "@/hooks/use-animated-number";

// the card colors, written as "red, green, blue", so each one can also be made see-through.
export const STAT_COLORS = {
  violet: "139, 92, 246",
  cyan: "34, 211, 238",
  green: "52, 211, 153",
  amber: "251, 191, 36",
  pink: "244, 114, 182",
  blue: "96, 165, 250",
};

// the drawings of the card icons.
const ICONS = {
  users: "M5.5 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3.5 5.5",
  grid: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
  calendar: "M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 10h18M8 3v4M16 3v4",
  flag: "M5 21V4h12l-2 4 2 4H5",
  newUser: "M5 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6",
  newGroup: "M3 5h18v14H3zM12 9v6M9 12h6",
  send: "M21 3L3 10l7 3 3 7zM10 13l5-5",
  check: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 12l3 3 5-6",
  clock: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3 2",
  repeat: "M4 12a8 8 0 0 1 13.5-5.8L20 8M20 3v5h-5M20 12a8 8 0 0 1-13.5 5.8L4 16M4 21v-5h5",
  star: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2 7.5 14 3 9.6l6.2-.9z",
};

// the size of the small graph's drawing board. it is stretched to the width of the card.
const WIDTH = 260;
const HEIGHT = 46;

/**
 * a small graph with no axes, at the bottom of a card. it shows only the up and down of a number.
 * it is decoration: the big number and the large graphs carry the facts.
 */
function Sparkline({ values, color, isSeen }: { values: number[]; color: string; isSeen: boolean }) {
  // the fade under the line needs its own name on the page.
  const id = useId();
  // how much of the graph is showing, from 0 to 100. it moves at the same speed as the card's number.
  const drawn = useAnimatedNumber(isSeen ? 100 : 0);
  // the tallest value. "1" at least, so there is never a division by zero.
  const max = Math.max(1, ...values);
  // one "x,y" place per value. in a drawing, y grows downwards.
  const points = values.map((value, index) => {
    const x = (index * WIDTH) / Math.max(1, values.length - 1);
    const y = HEIGHT - 4 - (value / max) * (HEIGHT - 10);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  // "M" moves to the first place, and "L" draws a straight line to the next one.
  const line = `M${points.join(" L")}`;

  return (
    // "clipPath" cuts off the right side, so the graph appears from left to right.
    <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="block h-12 w-full" style={{ clipPath: `inset(0 ${100 - drawn}% 0 0)` }}>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={`rgb(${color})`} stopOpacity={0.45} />
          <stop offset="1" stopColor={`rgb(${color})`} stopOpacity={0} />
        </linearGradient>
      </defs>
      {/* the faded area: the line, closed along the bottom. */}
      <path d={`${line} L${WIDTH},${HEIGHT} L0,${HEIGHT}Z`} fill={`url(#${id})`} />
      {/* "non-scaling-stroke" keeps the line the same thickness when the drawing is stretched. */}
      <path d={line} fill="none" stroke={`rgb(${color})`} strokeWidth={2.2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// the props of one card.
type StatCardProps = {
  color: keyof typeof STAT_COLORS;
  icon: keyof typeof ICONS;
  label: string;
  // "null" means there is nothing to count yet.
  value: number | null;
  // how many digits to show after the point. 0 when left out.
  decimals?: number;
  // an extra picture at the bottom of the card.
  footer?: ReactNode;
  // the line under the number.
  note: string;
  // a sign written after the number, for example "%".
  suffix?: string;
  // a share from 0 to 100. when given, a fill bar is drawn.
  percent?: number;
  // the values of the small graph. when given, the graph is drawn.
  trend?: number[];
  // shows the note as a rounded label, for a number that needs attention.
  chip?: boolean;
};

/**
 * one number of the dashboard, in its own color. it goes inside a "dl" (a list of names and values).
 */
export function StatCard({ color, icon, label, value, note, suffix = "", percent, trend, chip = false, decimals = 0, footer }: StatCardProps) {
  const rgb = STAT_COLORS[color];
  // the number on screen. it climbs to the real value, and moves again when the value changes.
  // the movement waits until the card is on the screen.
  const { ref, isSeen } = useInView<HTMLDivElement>();
  const animated = useAnimatedNumber(isSeen ? (value ?? 0) : 0);
  // the bar fills at the same speed. a card with no bar stays at 0.
  const filled = useAnimatedNumber(isSeen ? (percent ?? 0) : 0);
  // the colored note: a rounded label, or a dot and words.
  let noteLine: ReactNode = (
    <span className="flex items-center gap-2 text-muted">
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: `rgb(${rgb})` }} />
      {note}
    </span>
  );
  if (chip) {
    noteLine = (
      <span className="inline-block rounded-full border px-2.5 py-1 font-semibold" style={{ color: `rgb(${rgb})`, background: `rgba(${rgb}, 0.15)`, borderColor: `rgba(${rgb}, 0.4)` }}>
        {note}
      </span>
    );
  }

  return (
    // the color changes from card to card, so it is set with "style" and not with a class.
    <div
      ref={ref}
      // the card rises a little under the mouse. "motion-reduce" keeps it still for people who turned off animations.
      className="relative flex flex-col overflow-hidden rounded-2xl border bg-surface pt-5 transition duration-200 hover:-translate-y-1.5 hover:brightness-125 motion-reduce:hover:translate-y-0"
      style={{
        borderColor: `rgba(${rgb}, 0.35)`,
        backgroundImage: `radial-gradient(120% 90% at 100% 0%, rgba(${rgb}, 0.22), transparent 60%)`,
        boxShadow: `0 10px 28px -16px rgba(${rgb}, 0.7)`,
      }}
    >
      {/* the colored strip along the top. */}
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, rgb(${rgb}), transparent)` }} />
      {/* the icon sits in the top right corner. it is decoration only. */}
      <span aria-hidden="true" className="absolute top-5 right-5 flex h-11 w-11 items-center justify-center rounded-xl border" style={{ color: `rgb(${rgb})`, background: `rgba(${rgb}, 0.16)`, borderColor: `rgba(${rgb}, 0.35)` }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
          <path d={ICONS[icon]} />
        </svg>
      </span>
      <dt className="flex min-h-11 items-center pr-16 pl-5 text-sm font-semibold text-muted">{label}</dt>
      {/* "tabular-nums" gives every digit the same width, so the number does not shake. */}
      <dd className="px-5 font-display text-4xl font-bold tabular-nums">
        {value === null ? (
          // words, not a zero, so "nothing to count" is never read as a bad result.
          <span className="block py-2 text-lg text-muted">Not enough data yet</span>
        ) : (
          <>
            {/* screen readers hear only the real number, not every step of the counting. */}
            <span aria-hidden="true">
              {/* "toFixed" writes the wanted count of digits after the point. */}
              {animated.toFixed(decimals)}
              {suffix}
            </span>
            <span className="sr-only">
              {value}
              {suffix}
            </span>
          </>
        )}
      </dd>
      <dd className="px-5 pt-2 pb-4 text-xs">{noteLine}</dd>
      {percent !== undefined && (
        // the bar repeats the note, so screen readers skip it. "mt-auto" keeps it at the bottom.
        <dd aria-hidden="true" className="mt-auto px-5 pb-5">
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full" style={{ width: `${filled}%`, background: `rgb(${rgb})` }} />
          </div>
        </dd>
      )}
      {/* "mt-auto" keeps the picture at the bottom, level with the bars of the other cards. */}
      {footer && <dd className="mt-auto px-5 pb-5">{footer}</dd>}
      {trend && (
        <dd className="mt-auto">
          {/* the "key" changes with the values, so a new time filter draws the graph again. */}
          <Sparkline key={trend.join()} values={trend} color={rgb} isSeen={isSeen} />
        </dd>
      )}
    </div>
  );
}
