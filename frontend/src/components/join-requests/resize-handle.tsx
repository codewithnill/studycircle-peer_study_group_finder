// "use client" must be the very first line. this part listens to the mouse and the keyboard.
"use client";

// useState remembers a value between draws.
import { useState, type PointerEvent } from "react";

// the normal, smallest and largest width of the list, in pixels.
const NORMAL_WIDTH = 256;
const MIN_WIDTH = 224;
const MAX_WIDTH = 480;
// how far one press of an arrow key moves the line.
const KEY_STEP = 16;
// the name under which the browser keeps the chosen width.
const STORAGE_KEY = "studycircle.requests-list-width";

// keeps a width between the smallest and the largest one.
function limit(width: number) {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(width)));
}

// reads the width that was saved last time.
function readSaved() {
  // "try" matters, because a browser may block its storage. then the normal width is used.
  try {
    const saved = Number(window.localStorage.getItem(STORAGE_KEY));
    return saved ? limit(saved) : NORMAL_WIDTH;
  } catch {
    return NORMAL_WIDTH;
  }
}

/**
 * remembers the width of the list, and saves it in this browser.
 */
export function useListWidth() {
  // the saved width is read once, when the list first shows.
  const [width, setWidth] = useState(readSaved);

  // shows the new width and keeps it for the next visit.
  function change(next: number) {
    const safe = limit(next);
    setWidth(safe);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(safe));
    } catch {
      // nothing to do: the width still works until the page is closed.
    }
  }

  // goes back to the normal width.
  function reset() {
    change(NORMAL_WIDTH);
  }

  return { width, change, reset };
}

/**
 * the line that can be pulled to make the list wider or narrower. only wide screens show it.
 * it must sit inside the list box, which needs the "relative" class.
 */
export function ResizeHandle({ controls }: { controls: ReturnType<typeof useListWidth> }) {
  // true while the mouse button holds the line.
  const [isDragging, setIsDragging] = useState(false);

  // starts the pull.
  function start(event: PointerEvent<HTMLDivElement>) {
    // only the main mouse button pulls.
    if (event.button !== 0) return;
    // stops the browser from selecting text while the mouse moves.
    event.preventDefault();
    // "capture" keeps sending the mouse moves here, even when the mouse leaves the thin line.
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  }

  // follows the mouse.
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!isDragging) return;
    // the new width is the distance from the left edge of the list to the mouse.
    const list = event.currentTarget.parentElement!.getBoundingClientRect();
    controls.change(event.clientX - list.left);
  }

  return (
    // "separator" with a value tells screen readers that this line can be moved.
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Width of the student list"
      aria-valuenow={controls.width}
      aria-valuemin={MIN_WIDTH}
      aria-valuemax={MAX_WIDTH}
      tabIndex={0}
      title="Drag to resize. Double-click to reset."
      onPointerDown={start}
      onPointerMove={move}
      // runs when the button is let go, or when the browser takes the mouse away.
      onLostPointerCapture={() => setIsDragging(false)}
      onDoubleClick={controls.reset}
      // the left and right arrow keys move the line without a mouse.
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        controls.change(controls.width + (event.key === "ArrowRight" ? KEY_STEP : -KEY_STEP));
      }}
      // "touch-none" lets a finger pull the line without scrolling the page.
      className="group absolute inset-y-0 left-full z-10 hidden w-2.5 cursor-col-resize touch-none outline-none md:block"
    >
      {/* the visible line turns violet on hover, keyboard focus, and while it is pulled. */}
      <span className={`block h-full w-0.5 transition group-hover:bg-primary group-focus-visible:bg-primary ${isDragging ? "bg-primary" : ""}`} />
    </div>
  );
}
