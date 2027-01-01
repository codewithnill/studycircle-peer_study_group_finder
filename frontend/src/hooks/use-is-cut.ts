// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";

/**
 * tells if a text is cut with "..." on the screen.
 * it gives a "ref" to put on the text element, and true when the full text does not fit.
 */
export function useIsCut(text: string) {
  // the element on the screen, or null before it is drawn.
  const [element, setElement] = useState<HTMLElement | null>(null);
  // true when a part of the text is hidden.
  const [isCut, setIsCut] = useState(false);

  // checks again when the element or the words change, and when the element changes its size.
  useEffect(() => {
    // nothing to measure yet. the second check is for test tools that have no ResizeObserver.
    if (!element || typeof ResizeObserver === "undefined") return;
    // "scrollWidth" is the width of the whole text. "clientWidth" is the width of the room for it.
    const observer = new ResizeObserver(() => setIsCut(element.scrollWidth > element.clientWidth));
    // starting to watch also runs the check once.
    observer.observe(element);
    // stops watching when the element goes away.
    return () => observer.disconnect();
  }, [element, text]);

  return [setElement, isCut] as const;
}
