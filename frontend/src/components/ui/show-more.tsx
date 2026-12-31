// "use client" must be the very first line. the button reacts to clicks, so this runs in the browser.
"use client";

// useId makes a unique name, useLayoutEffect runs code before the screen is painted,
// useRef keeps a link to a box on screen, and useState remembers a value between draws.
import { useId, useLayoutEffect, useRef, useState } from "react";
// borrows a shared drawn icon, so the same sign looks the same everywhere.
import { ChevronDownIcon } from "@/components/ui/icons";

// the two allowed heights. tailwind only builds class names that are written out in full.
const CLAMP = { 3: "line-clamp-3", 4: "line-clamp-4" } as const;

// what the part needs: the text, how many lines to show first, and extra looks.
type ShowMoreProps = {
  text: string;
  lines?: keyof typeof CLAMP;
  className?: string;
};

/**
 * shows the first few lines of a long text, with a "show more" button.
 * short text gets no button. this keeps the things below the text easy to reach.
 * safety: the text is typed by a user. it is shown as plain text, never as html.
 */
export function ShowMore({ text, lines = 4, className = "" }: ShowMoreProps) {
  // points at the paragraph, to measure it.
  const textRef = useRef<HTMLParagraphElement>(null);
  // a unique name, so the button can say which text it opens.
  const id = useId();
  // true when the whole text is shown.
  const [open, setOpen] = useState(false);
  // true when some of the text is hidden, so a button is needed.
  const [isLong, setIsLong] = useState(false);

  // finds out whether the text is cut off.
  useLayoutEffect(() => {
    const element = textRef.current;
    // an open text is not cut, so there is nothing to measure.
    if (!element || open) return;
    // the full height is bigger than the visible height only when lines are hidden.
    const measure = () => setIsLong(element.scrollHeight > element.clientHeight + 1);
    measure();
    // a "resize observer" measures again when the width changes, for example on a turned phone.
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    // stops watching when the part leaves the screen.
    return () => observer.disconnect();
  }, [text, lines, open]);

  return (
    <div className="flex flex-col items-start gap-1">
      {/* whitespace-pre-wrap keeps the line breaks. wrap-anywhere cuts a very long link. */}
      <p ref={textRef} id={id} className={`w-full whitespace-pre-wrap wrap-anywhere ${open ? "" : CLAMP[lines]} ${className}`}>
        {text}
      </p>
      {isLong && (
        // "aria-expanded" tells a screen reader whether the text is open.
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}
          className="flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
          {open ? "Show less" : "Show more"}
          <ChevronDownIcon className={`h-4 w-4 ${open ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
}
