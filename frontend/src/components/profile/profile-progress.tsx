// "use client" must be the very first line. the animation runs in the browser.
"use client";

// borrows Link, to move between pages without a full reload.
import Link from "next/link";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the card look of the study hub.
import { COLOR_CARD, STAT_COLORS, tint, TopStrip } from "@/components/dashboard/hub-look";
// borrows the hook that counts slowly, then fast, then slowly again.
import { useAnimatedNumber } from "@/hooks/use-animated-number";
// borrows the shape of one item of the list.
import type { ProfileItem } from "@/lib/profile";
// borrows the small drawings of the buttons.
import { SearchIcon, CheckIcon } from "@/components/ui/icons";

// the ring is a circle of radius 34. this is the length of its edge.
const RING_LENGTH = 2 * Math.PI * 34;
type ProfileProgressProps = {
  items: ProfileItem[];
  // runs when a missing item is pressed.
  onPick: (key: ProfileItem["key"]) => void;
};

// shows how complete the own profile is. below 100% it lists what is missing.
// at 100% it points to the next step, finding a study group.
// a fuller profile helps others decide whether to study together.
export function ProfileProgress({ items, onPick }: ProfileProgressProps) {
  // counts the finished items.
  const done = items.filter((item) => item.done).length;
  // turns the count into a percent. hooks must run before any "return", so this comes first.
  const percent = (done / items.length) * 100;
  // one moving value drives both the ring and the number, so they always match.
  const animated = useAnimatedNumber(percent);
  // true when nothing is missing.
  const isComplete = done === items.length;
  // whole numbers for reading: the moving one, and the real one.
  const shown = Math.round(animated);
  const real = Math.round(percent);

  return (
    <section
      aria-labelledby="progress-title"
      style={tint(STAT_COLORS.violet)}
      className={`${COLOR_CARD} flex min-w-0 flex-1 flex-col items-center justify-center gap-5 p-6 text-center`}
    >
      <TopStrip />
      {/* the ring. it is decoration, because the title says the same number. */}
      <div aria-hidden="true" className="relative h-36 w-36 shrink-0">
        {/* turned by a quarter, so the ring starts at the top. */}
        <svg viewBox="0 0 80 80" className="h-36 w-36 -rotate-90 drop-shadow-[0_0_10px_rgba(34,211,238,0.45)]">
          {/* the ring goes from violet to cyan. */}
          <defs>
            <linearGradient id="progress-ring">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          <circle cx="40" cy="40" r="34" fill="none" strokeWidth="8" className="stroke-line" />
          {/* the dash offset hides the unfinished part of the ring. */}
          <circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            strokeWidth="8"
            // a round end would draw a dot at 0, so it is added only after the start.
            strokeLinecap={animated > 0 ? "round" : "butt"}
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - animated / 100)}
            stroke="url(#progress-ring)"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-display text-3xl font-bold">
          {shown}%
        </span>
      </div>

      <div className="flex w-full min-w-0 flex-col gap-3">
        <div>
          <h2 id="progress-title" className="font-display text-xl font-semibold">
            {/* screen readers hear only the real number, not every step of the counting. */}
            {isComplete ? (
              <>
                Your profile is complete <CheckIcon className="inline h-5 w-5 text-accent" />
              </>
            ) : (
              <>
                <span aria-hidden="true">Your profile is {shown}% complete</span>
                <span className="sr-only">Your profile is {real}% complete</span>
              </>
            )}
          </h2>
          <p className="text-sm text-muted">
            {isComplete ? "Now find people to study with." : "A full profile helps group leaders and classmates know you."}
          </p>
        </div>
        {isComplete ? (
          // "self-center" keeps the button as wide as its words.
          <Link href="/groups" className={`${buttonStyles()} self-center rounded-md!`}>
            <SearchIcon className="h-4 w-4" />
            Find study groups
          </Link>
        ) : (
          <ul className="flex flex-wrap justify-center gap-2">
            {items
              .filter((item) => !item.done)
              .map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => onPick(item.key)}
                    className="rounded-md border border-line bg-surface px-3 py-2 text-left text-sm font-medium transition hover:border-accent hover:text-accent"
                  >
                    <span aria-hidden="true" className="mr-2 font-bold text-accent">+</span>
                    {item.label}
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>
    </section>
  );
}
