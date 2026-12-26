// "use client" must be the very first line. the animation runs in the browser.
"use client";

// borrows useEffect (run after drawing), useRef (keep a value without redrawing), and useState (remember a value and redraw).
import { useEffect, useRef, useState } from "react";
// borrows Link, to move between pages without a full reload.
import Link from "next/link";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shape of one item of the list.
import type { ProfileItem } from "@/lib/profile";

// the ring is a circle of radius 34. this is the length of its edge.
const RING_LENGTH = 2 * Math.PI * 34;
// how long the ring takes to reach its place, in milliseconds. 1500 is one and a half seconds.
const DURATION = 1500;

// turns steady time (0 to 1) into "ease in and out": slow start, fast middle, slow stop.
function easeInOut(time: number): number {
  return time < 0.5 ? 4 * time * time * time : 1 - Math.pow(-2 * time + 2, 3) / 2;
}

// a hook that counts from the number on screen to the target, a little more on every frame.
// the first time, the number on screen is 0.
function useAnimatedNumber(target: number): number {
  const [value, setValue] = useState(0);
  // remembers the number on screen, so a later change starts from there and not from 0.
  const current = useRef(0);

  useEffect(() => {
    const from = current.current;
    // people who turned animations off on their computer get the final number at once.
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let start: number | null = null;
    let frame = 0;

    // runs before each new picture of the screen. "now" is the time in milliseconds.
    function step(now: number) {
      // the first frame marks the starting time.
      start ??= now;
      // the share of the time that has passed, never above 1.
      const time = isStill ? 1 : Math.min((now - start) / DURATION, 1);
      current.current = from + (target - from) * easeInOut(time);
      setValue(current.current);
      // asks for the next frame until the time is over.
      if (time < 1) frame = requestAnimationFrame(step);
    }

    frame = requestAnimationFrame(step);
    // stops the animation when the target changes or the card leaves the screen.
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}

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
      className="flex min-w-0 flex-1 flex-col items-center justify-center gap-5 rounded-2xl border border-primary/40 bg-linear-to-b from-primary/20 to-surface/70 p-6 text-center"
    >
      {/* the ring. it is decoration, because the title says the same number. */}
      <div aria-hidden="true" className="relative h-36 w-36 shrink-0">
        {/* turned by a quarter, so the ring starts at the top. */}
        <svg viewBox="0 0 80 80" className="h-36 w-36 -rotate-90">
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
            className="stroke-accent"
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
                Your profile is complete <span aria-hidden="true">✓</span>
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
          <Link href="/groups" className={`${buttonStyles()} self-center`}>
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
                    className="rounded-xl border border-line bg-surface px-3 py-2 text-left text-sm font-medium transition hover:border-accent hover:text-accent"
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
