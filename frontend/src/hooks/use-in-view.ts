// "use client" must be the very first line. watching the scrolling happens in the browser.
"use client";

// borrows useEffect (run after drawing), useRef (keep a value without redrawing), and useState (remember a value and redraw).
import { useEffect, useRef, useState } from "react";

// a hook that tells when an element has scrolled into view. it uses the same rule as the landing page.
// "ref" goes on the element to watch. "isSeen" turns true once, and then stays true.
export function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [isSeen, setIsSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // the browser's own watcher. it calls the function when the element enters or leaves the screen.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsSeen(true);
          // one time is enough.
          observer.disconnect();
        }
      },
      // 15% of the element must show, a little above the bottom edge of the screen.
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(element);
    // stops watching when the element leaves the page.
    return () => observer.disconnect();
  }, []);

  return { ref, isSeen };
}
