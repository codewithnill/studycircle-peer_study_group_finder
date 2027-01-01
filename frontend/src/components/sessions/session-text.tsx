"use client";

// borrows react's tools: memory, a handle on page elements, running code after drawing, and a unique id maker.
import { useEffect, useId, useRef, useState } from "react";
// borrows a shared drawn icon, so the same sign looks the same everywhere.
import { ChevronDownIcon } from "@/components/ui/icons";

type SessionTextProps = {
  title: string;
  topic: string | null;
  description: string | null;
};

/**
 * the title, topic and description of one session.
 * long text is cut short, and "Show more" opens all of it.
 * safety: the words were typed by people. react shows them as plain text, so they never run as code.
 */
export function SessionText({ title, topic, description }: SessionTextProps) {
  // true after "Show more" is pressed.
  const [isOpen, setIsOpen] = useState(false);
  // true when some words are hidden, so the button is needed.
  const [isCut, setIsCut] = useState(false);
  // "useRef" keeps a handle on the box that holds the three texts, to measure them.
  const boxRef = useRef<HTMLDivElement>(null);
  // "useId" makes a unique id, so the button can say which box it opens.
  const boxId = useId();

  // checks whether any text is cut off, at first and whenever the box changes size (for example a turned phone).
  useEffect(() => {
    const box = boxRef.current;
    // an open box hides nothing, so there is nothing to measure.
    if (!box || isOpen) return;
    // "ResizeObserver" calls this once at the start, and again after each size change.
    const observer = new ResizeObserver(() => {
      // a text is cut when its full size is bigger than the size on screen.
      const hidden = Array.from(box.children).some(
        (part) => part.scrollHeight > part.clientHeight + 1 || part.scrollWidth > part.clientWidth + 1,
      );
      setIsCut(hidden);
    });
    observer.observe(box);
    // stops watching when the card closes or the text opens.
    return () => observer.disconnect();
  }, [isOpen, title, topic, description]);

  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <div ref={boxRef} id={boxId} className="flex w-full min-w-0 flex-col gap-1">
        {/* "line-clamp" stops after that many lines and adds "...". */}
        <h3 className={`font-display text-lg font-semibold wrap-anywhere ${isOpen ? "" : "line-clamp-2"}`}>{title}</h3>
        {/* "truncate" keeps the topic on one line. */}
        {topic && <p className={`text-sm font-semibold text-indigo-300 ${isOpen ? "wrap-anywhere" : "truncate"}`}>{topic}</p>}
        {description && (
          <p className={`text-sm wrap-anywhere whitespace-pre-line text-muted ${isOpen ? "" : "line-clamp-2"}`}>
            {description}
          </p>
        )}
      </div>
      {/* the button shows only when there is something more to see. */}
      {(isCut || isOpen) && (
        <button type="button" aria-expanded={isOpen} aria-controls={boxId}
          className="flex min-h-9 items-center gap-1 text-sm font-semibold text-accent hover:underline"
          onClick={() => setIsOpen((open) => !open)}>
          {isOpen ? "Show less" : "Show more"}
          <ChevronDownIcon className={`h-4 w-4 ${isOpen ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
}
