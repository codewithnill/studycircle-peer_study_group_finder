// "use client" must be the very first line. this part reacts to the mouse and the keyboard.
"use client";

// useEffect and useLayoutEffect run code after a draw. useRef holds the two boxes. useState says if the label is open.
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
// borrows createPortal. it draws something at the end of the page, so no scroll box cuts it off.
import { createPortal } from "react-dom";

// the free space in pixels between the label and the thing, or the edge of the window.
const GAP = 8;

/**
 * the small label of the project, shown in place of the plain one of the browser.
 * it wraps one thing, and opens under it when the mouse or the keyboard reaches it.
 */
export function Tooltip({ label, className, children }: { label: ReactNode; className?: string; children: ReactNode }) {
  // the box of the page that the label is drawn in, or null while it is closed.
  const [root, setRoot] = useState<Element | null>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);

  // a popup ("dialog") lies above the whole page, so a label inside it is drawn inside it.
  function open() {
    setRoot(anchorRef.current?.closest("dialog") ?? document.body);
  }
  const close = () => setRoot(null);

  // places the label under the middle of the thing, inside the window. above it when there is no room below.
  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const tip = tipRef.current;
    if (!root || !anchor || !tip) return;
    const box = anchor.getBoundingClientRect();
    const left = box.left + box.width / 2 - tip.offsetWidth / 2;
    const below = box.bottom + GAP;
    tip.style.left = `${Math.max(GAP, Math.min(left, window.innerWidth - tip.offsetWidth - GAP))}px`;
    tip.style.top = `${below + tip.offsetHeight > window.innerHeight ? box.top - GAP - tip.offsetHeight : below}px`;
  }, [root, label]);

  // a scroll or a new window size would leave the label in the wrong place, so it closes.
  useEffect(() => {
    if (!root) return;
    const hide = () => setRoot(null);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [root]);

  return (
    <span
      ref={anchorRef}
      className={className}
      // only a mouse can hover. a finger would leave the label stuck on the screen.
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") open();
      }}
      onPointerLeave={close}
      onPointerDown={close}
      onFocus={open}
      onBlur={close}
    >
      {children}
      {/* an empty label draws nothing. */}
      {root &&
        label &&
        createPortal(
          // "aria-hidden", because each thing already has its own words for screen readers.
          <span
            ref={tipRef}
            aria-hidden="true"
            className="pointer-events-none fixed z-80 block w-max max-w-64 rounded-lg border border-line bg-surface-raised px-2.5 py-1 text-left text-xs font-medium whitespace-pre-line text-foreground shadow-lg shadow-black/50 wrap-anywhere"
          >
            {label}
          </span>,
          root,
        )}
    </span>
  );
}
