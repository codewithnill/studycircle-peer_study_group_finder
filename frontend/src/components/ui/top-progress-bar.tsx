// marks this file as a browser component, because it listens to the browser and changes the screen.
"use client";

// useEffect runs code after a draw. useRef keeps a hold of an element between draws.
import { useEffect, useRef } from "react";
// usePathname gives the path of the page on screen. it changes when the next page has arrived.
import { usePathname } from "next/navigation";

// the longest the bar waits before it gives up, in milliseconds (10 seconds).
const GIVE_UP_MS = 10_000;

/**
 * a thin violet bar across the top of the screen while the next page loads.
 * it changes the element directly and keeps no react state. react holds back state changes
 * made during a page move until the new page is ready, which is too late for a loading bar.
 */
export function TopProgressBar() {
  // the bar element.
  const barRef = useRef<HTMLDivElement>(null);
  // true while the bar is running.
  const isRunning = useRef(false);
  // the timer that ends a bar when no new page arrives.
  const giveUp = useRef(0);
  const pathname = usePathname();

  // fills the bar to the end, then fades it away.
  const finish = useRef(() => {
    const bar = barRef.current;
    if (!bar || !isRunning.current) return;
    isRunning.current = false;
    window.clearTimeout(giveUp.current);
    // first the width runs to the end (0.2s), then the bar fades (after a 0.2s wait).
    bar.style.transition = "width 0.2s ease-out, opacity 0.3s ease 0.2s";
    bar.style.width = "100%";
    bar.style.opacity = "0";
  });

  // listens for the start of a page move.
  useEffect(() => {
    function start() {
      const bar = barRef.current;
      if (!bar) return;
      isRunning.current = true;
      window.clearTimeout(giveUp.current);
      // jumps back to the left end with no movement.
      bar.style.transition = "none";
      bar.style.width = "0%";
      bar.style.opacity = "1";
      // reading "offsetWidth" makes the browser apply the lines above before the next ones.
      void bar.offsetWidth;
      // grows fast at first, then slower, and waits near the end for the page.
      bar.style.transition = "width 8s cubic-bezier(0.1, 0.7, 0.1, 1)";
      bar.style.width = "90%";
      giveUp.current = window.setTimeout(finish.current, GIVE_UP_MS);
    }
    window.addEventListener("page-load-start", start);
    // removes the listener and the timer when the bar leaves the screen.
    return () => {
      window.removeEventListener("page-load-start", start);
      window.clearTimeout(giveUp.current);
    };
  }, []);

  // the path changed, so the next page is on screen.
  useEffect(() => {
    finish.current();
  }, [pathname]);

  return (
    // "pointer-events-none" lets every click pass through, so the bar never blocks anything.
    // "z-100" keeps it above the header and popups. screen readers skip it.
    <div
      ref={barRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-100 h-0.75 w-0 bg-primary opacity-0"
    />
  );
}
