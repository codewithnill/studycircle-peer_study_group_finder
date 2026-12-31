// "use client" must be the very first line. the counting number below runs in the browser.
"use client";

// this file holds the small visual pieces that the study hub uses in several places,
// so the colors, icons, labels, and moving numbers look the same on every card.

// borrows two types from react: "CSSProperties" for inline styles and "ReactNode" for anything drawable.
import type { CSSProperties, ReactNode } from "react";
// borrows the color list of the admin number cards, so both sides of the site share the same colors.
// each color is three numbers (red, green, blue), so see-through shades can be made from it.
import { STAT_COLORS } from "@/components/admin/stat-card";

// borrows the same two hooks the admin cards use: one counts from 0, one waits until a part is on screen.
import { useAnimatedNumber } from "@/hooks/use-animated-number";
import { useInView } from "@/hooks/use-in-view";
// borrows the shared drawn tick, so every tick looks the same.
import { CheckIcon, SearchIcon, FlagIcon, TrashIcon, PlusSignIcon, EyeIcon, EyeOffIcon, LockIcon, ChevronRightIcon } from "@/components/ui/icons";

// hands the list on to the other study hub files.
export { STAT_COLORS };

/**
 * puts a color into a css variable named "--c". the classes of a card then read the color from it.
 */
export function tint(color: string): CSSProperties {
  // "as CSSProperties" tells typescript that a custom variable name is fine here.
  return { "--c": color } as CSSProperties;
}

// the classes of a colored card: a thin colored border, a soft light in the top right corner, and a colored shadow.
export const COLOR_CARD =
  "relative overflow-hidden rounded-2xl border border-[rgba(var(--c),0.35)] bg-surface bg-[radial-gradient(120%_90%_at_100%_0%,rgba(var(--c),0.22),transparent_60%)] shadow-[0_10px_28px_-16px_rgba(var(--c),0.7)]";

// the extra classes of a card that is a link: a small lift and more light on hover.
// "motion-reduce:" removes the lift for people who turned animations off.
export const CARD_HOVER = "transition duration-200 hover:-translate-y-1.5 hover:brightness-125 motion-reduce:hover:translate-y-0";

/**
 * a number that counts up from 0 when it comes on screen, like the numbers of the admin cards.
 * "digits" is how many digits show after the dot.
 */
export function CountUp({ value, digits = 0 }: { value: number; digits?: number }) {
  // "ref" goes on the number. "isSeen" turns true once it has scrolled into view.
  const { ref, isSeen } = useInView<HTMLSpanElement>();
  // the number on screen right now.
  const animated = useAnimatedNumber(isSeen ? value : 0);

  return (
    // "tabular-nums" gives every digit the same width, so the number does not shake.
    <span ref={ref} className="tabular-nums">
      {/* screen readers hear only the real number, not every step of the counting. */}
      <span aria-hidden="true">{animated.toFixed(digits)}</span>
      <span className="sr-only">{value.toFixed(digits)}</span>
    </span>
  );
}

/**
 * the colored part of a bar. it grows from empty to its share at the same speed as the numbers.
 * "percent" is from 0 to 100, and "className" gives the color.
 */
export function GrowingBar({ percent, className }: { percent: number; className: string }) {
  // waits until the bar is on screen.
  const { ref, isSeen } = useInView<HTMLDivElement>();
  const filled = useAnimatedNumber(isSeen ? percent : 0);

  return (
    // the outer box keeps its full width, so it can be seen even while the color is still empty.
    <div ref={ref} className="h-full w-full">
      <div className={`h-full rounded-full ${className}`} style={{ width: `${filled}%` }} />
    </div>
  );
}

/**
 * the colored line along the top of a card. it is decoration only.
 */
export function TopStrip() {
  return <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-[rgb(var(--c))] to-transparent" />;
}

// the line drawings of the study hub. each text is the "d" (shape) of one svg path.
const ICON_PATHS = {
  users: "M5.5 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3.5 5.5",
  calendar: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4",
  clock: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3 2",
  online: "M4 9a12 12 0 0 1 16 0M7 13a7 7 0 0 1 10 0M12 18h.01",
  place: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 10h.01",
  crown: "M3 8l4 4 5-7 5 7 4-4-2 11H5z",
  // an open eye, and an eye with a line through it.
  // a closed lock, for things that only members see.
  book: "M4 5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 1h14v-3",
  question: "M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0",
};

// the name of any drawing in the list above.
export type HubIconName = keyof typeof ICON_PATHS | keyof typeof SHARED_ICONS;

// these come from the shared icon file, so each one has only one drawing in the app.
const SHARED_ICONS = { check: CheckIcon, search: SearchIcon, flag: FlagIcon, trash: TrashIcon, plus: PlusSignIcon, eye: EyeIcon, eyeOff: EyeOffIcon, lock: LockIcon, next: ChevronRightIcon };

/**
 * one line drawing. it always sits next to words, so screen readers skip it.
 */
export function HubIcon({ name, className = "h-3.5 w-3.5" }: { name: HubIconName; className?: string }) {
  // a shared drawing, when this name has one.
  if (name in SHARED_ICONS) {
    const Shared = SHARED_ICONS[name as keyof typeof SHARED_ICONS];
    return <Shared className={`shrink-0 ${className}`} />;
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d={ICON_PATHS[name as keyof typeof ICON_PATHS]} />
    </svg>
  );
}

/**
 * a small rounded label in one color. the word is always shown, so color is never the only sign.
 */
export function Tag({ color, icon, children }: { color: string; icon?: HubIconName; children: ReactNode }) {
  return (
    <span
      style={tint(color)}
      className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(var(--c),0.45)] bg-[rgba(var(--c),0.15)] px-2.5 py-1 text-xs font-semibold text-[rgb(var(--c))]"
    >
      {icon && <HubIcon name={icon} className="h-3 w-3" />}
      {children}
    </span>
  );
}

/**
 * the heading of one part of the page: a colored icon square, the title, and an optional total.
 * "id" lets the section around it use the heading as its name.
 */
export function SectionHeading({ id, color, icon, title, total }: { id: string; color: string; icon: HubIconName; title: string; total?: number }) {
  return (
    <div style={tint(color)} className="flex items-center gap-3">
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[rgba(var(--c),0.4)] bg-[rgba(var(--c),0.16)] text-[rgb(var(--c))]">
        <HubIcon name={icon} className="h-5 w-5" />
      </span>
      <h2 id={id} className="font-display text-2xl font-bold tracking-tight">
        {title}
      </h2>
      {/* the total is left out while it is not known yet. */}
      {total !== undefined && <span className="rounded-full bg-[rgb(var(--c))] px-2.5 py-0.5 text-xs font-bold text-background">{total}</span>}
    </div>
  );
}
