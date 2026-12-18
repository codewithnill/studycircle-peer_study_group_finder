// "use client" must be the very first line. this component runs in the browser,
// because it watches the scrolling to know when its content comes into view.
"use client";

// borrows these react tools:
// useEffect runs code after the first draw (here: it starts watching the scrolling),
// useRef keeps a handle on the html element, so the browser can watch that exact element,
// useState remembers whether the content has appeared yet.
// ReactNode is the type for "anything react can draw", used for the children prop.
import { useEffect, useRef, useState, type ReactNode } from "react";

// the three directions the content can come from.
// "up" = from a little below, "left" = from the left side, "right" = from the right side.
type RevealDirection = "up" | "left" | "right";

// the props this component accepts.
type RevealProps = {
  // the content that appears.
  children: ReactNode;
  // the direction. "up" when left out.
  from?: RevealDirection;
  // a wait in milliseconds before the movement starts (1000 ms = 1 second).
  // cards in a group use 0, 120, 240, so they appear one after another (a "stagger").
  delay?: number;
  // extra classes for the wrapper, for example h-full to fill a grid cell.
  className?: string;
};

// the starting place for each direction, before the content appears.
// on phones, every direction starts 24px lower (translate-y-6), because a side movement
// could make the page wider than the screen for a moment.
// from 768px wide (md:), "left" and "right" start 32px to the side (translate-x-8) instead.
// every class is written in full, because tailwind finds classes by reading the files.
const HIDDEN_CLASSES: Record<RevealDirection, string> = {
  up: "translate-y-6",
  left: "translate-y-6 md:translate-y-0 md:-translate-x-8",
  right: "translate-y-6 md:translate-y-0 md:translate-x-8",
};

/**
 * a wrapper that makes its content fade and slide into place once, when it scrolls into view.
 * the content is always in the html, so search engines and screen readers read it as normal.
 * people who turned off animations on their computer see the content at once, with no movement.
 */
export function Reveal({ children, from = "up", delay = 0, className = "" }: RevealProps) {
  // a handle on the wrapper's html element. it starts as null and react fills it in after the first draw.
  const elementRef = useRef<HTMLDivElement>(null);
  // false = still waiting below the screen, true = has appeared.
  const [isVisible, setIsVisible] = useState(false);

  // starts watching once the wrapper is in the page. the empty list [] means "run only once".
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // the intersection observer is a built-in browser tool. it calls the function below
    // whenever the element moves into or out of the visible part of the screen.
    // threshold 0.15 = "when 15% of the element is visible".
    // rootMargin "0px 0px -10% 0px" waits until the element is a little above the bottom edge,
    // so the movement happens where the person is actually looking.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          // stops watching: the content appears only once and stays.
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );

    observer.observe(element);

    // the cleanup: stops watching when the wrapper leaves the page, so nothing keeps running in the background.
    // this also keeps react's StrictMode double-run in development harmless.
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      // data-reveal lets the <noscript> rule in layout.tsx show this content when javascript is off.
      data-reveal=""
      // the delay is a changing number, so it goes in a style instead of a tailwind class.
      style={{ transitionDelay: `${delay}ms` }}
      // transition with duration-700 and ease-out: the movement takes 0.7 seconds and slows down at the end, which feels natural.
      // hidden: see-through (opacity-0) and moved away. visible: fully shown (opacity-100) in its real place (translate-none).
      // the motion-reduce: classes show the content at once, with no movement, for people who turned off animations.
      className={`transition duration-700 ease-out motion-reduce:translate-none motion-reduce:opacity-100 motion-reduce:transition-none motion-reduce:md:translate-none ${
        isVisible ? "translate-none opacity-100" : `opacity-0 ${HIDDEN_CLASSES[from]}`
      } ${className}`}
    >
      {children}
    </div>
  );
}