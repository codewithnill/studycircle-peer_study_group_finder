// "use client" must be the very first line. the animation runs in the browser.
"use client";

// borrows useEffect (run after drawing), useRef (keep a value without redrawing), and useState (remember a value and redraw).
import { useEffect, useRef, useState } from "react";

// how long the counting takes, in milliseconds. 2600 is a little over two and a half seconds.
const DURATION = 2600;
// the wait before the counting starts, so the page is on screen and "0" can be seen first.
const START_DELAY = 400;
// the most time one picture may add. a busy page then pauses the count, and no numbers are jumped over.
const MAX_FRAME = 34;

// turns steady time (0 to 1) into the share of the way: a slow start, a fast part, and a long slow stop.
// the two small numbers below set the shape: 3 for the start and 4 for the end. the larger one slows longer.
function easeCount(time: number): number {
  const rest = 1 - time;
  return 20 * time ** 3 * rest ** 3 + 15 * time ** 4 * rest ** 2 + 6 * time ** 5 * rest + time ** 6;
}

// a hook that counts from the number on screen to the target, a little more on every frame.
// the first time, the number on screen is 0.
export function useAnimatedNumber(target: number): number {
  const [value, setValue] = useState(0);
  // remembers the number on screen, so a later change starts from there and not from 0.
  const current = useRef(0);

  useEffect(() => {
    const from = current.current;
    // people who turned animations off on their computer get the final number at once.
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // the time of the picture before this one, and the counting time used so far.
    let last: number | null = null;
    let passed = -START_DELAY;
    let frame = 0;

    // runs before each new picture of the screen. "now" is the time in milliseconds.
    function step(now: number) {
      // adds the time since the last picture, but never more than the limit.
      passed += last === null ? 0 : Math.min(now - last, MAX_FRAME);
      last = now;
      // the share of the time that has passed, kept between 0 and 1.
      const time = isStill ? 1 : Math.min(Math.max(passed / DURATION, 0), 1);
      current.current = from + (target - from) * easeCount(time);
      setValue(current.current);
      // asks for the next frame until the time is over.
      if (time < 1) frame = requestAnimationFrame(step);
    }

    frame = requestAnimationFrame(step);
    // stops the animation when the target changes or the part leaves the screen.
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}
