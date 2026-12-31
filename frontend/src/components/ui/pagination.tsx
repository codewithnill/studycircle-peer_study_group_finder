// "use client" is needed because this piece reacts to clicks and key presses in the browser.
"use client";

// useEffect runs code after a draw. useRef keeps a link to an element. useState remembers a value between draws.
import { useEffect, useRef, useState } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows a shared drawn icon, so the same sign looks the same everywhere.
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";

// the props of the page buttons. this piece only draws them; the parent decides which items belong to a page.
type PaginationProps = {
  // the page on screen. the first page is 1.
  page: number;
  // how many pages there are.
  totalPages: number;
  // runs with the number of the pressed page.
  onChange: (page: number) => void;
  // the name of the list, for screen readers, for example "Your groups pages".
  label: string;
};

// the look of a number that is not on screen now.
const PLAIN_STYLE = "border-line bg-surface/60 text-muted hover:border-primary hover:text-foreground";
// the look of the page on screen, the same as a chosen filter button.
const CURRENT_STYLE = "border-accent/40 bg-accent/10 text-accent";
// the shape shared by every number button and the dots.
const NUMBER_STYLE = "h-9 min-w-9 rounded-lg border px-2 text-sm font-semibold transition";

/**
 * makes a list of whole numbers from "first" to "last".
 */
function range(first: number, last: number) {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

/**
 * decides what the row shows. a number is a page button. a list of numbers is one "…" that hides those pages.
 */
function buildItems(page: number, totalPages: number): (number | number[])[] {
  // up to 7 pages all fit, so no dots are needed.
  if (totalPages <= 7) return range(1, totalPages);
  // near the start: 1 2 3 4 5 … last.
  if (page <= 4) return [...range(1, 5), range(6, totalPages - 1), totalPages];
  // near the end: 1 … and the last five.
  if (page >= totalPages - 3) return [1, range(2, totalPages - 5), ...range(totalPages - 4, totalPages)];
  // in the middle: 1 … before, current, after … last.
  return [1, range(2, page - 2), page - 1, page, page + 1, range(page + 2, totalPages - 1), totalPages];
}

/**
 * "previous", a short row of page numbers, and "next". pressing "…" opens the hidden numbers.
 */
export function Pagination({ page, totalPages, onChange, label }: PaginationProps) {
  // which "…" is open, named by its first hidden page. null means all are closed.
  const [openGap, setOpenGap] = useState<number | null>(null);
  // a link to the whole row, to tell a click inside from a click outside.
  const navRef = useRef<HTMLElement>(null);

  // while a box is open, a click outside or the escape key closes it.
  useEffect(() => {
    if (openGap === null) return;

    function onPointerDown(event: PointerEvent) {
      if (!navRef.current?.contains(event.target as Node)) setOpenGap(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenGap(null);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    // removes both listeners when the box closes, so they do not pile up.
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openGap]);

  // one page needs no buttons.
  if (totalPages <= 1) return null;

  // closes any open box, then shows the chosen page.
  function choose(next: number) {
    setOpenGap(null);
    onChange(next);
  }

  // a disabled button looks faded and cannot be pressed.
  const stepStyle = `${buttonStyles({ variant: "outline", size: "sm" })} disabled:pointer-events-none disabled:opacity-40`;

  return (
    // "relative" lets the box of hidden pages sit just above this row.
    <nav ref={navRef} aria-label={label} className="relative flex flex-wrap items-center justify-center gap-2">
      <button type="button" disabled={page === 1} onClick={() => choose(page - 1)} className={stepStyle}>
        <ChevronLeftIcon className="h-4 w-4 text-accent" />
        Previous
      </button>

      {buildItems(page, totalPages).map((item) => {
        // a single number is a normal page button.
        if (typeof item === "number") {
          return (
            <button
              key={item}
              type="button"
              // a screen reader says "page 3", not only "3".
              aria-label={`Page ${item}`}
              // "aria-current" says which page is on screen, so color is not the only sign.
              aria-current={item === page ? "page" : undefined}
              onClick={() => choose(item)}
              className={`${NUMBER_STYLE} ${item === page ? CURRENT_STYLE : PLAIN_STYLE}`}
            >
              {item}
            </button>
          );
        }

        // otherwise it is a "…" with its hidden pages.
        const first = item[0];
        const isOpen = openGap === first;
        return (
          <div key={`gap-${first}`}>
            <button
              type="button"
              aria-label={`Show pages ${first} to ${item[item.length - 1]}`}
              // "aria-expanded" says whether the box is open.
              aria-expanded={isOpen}
              onClick={() => setOpenGap(isOpen ? null : first)}
              className={`${NUMBER_STYLE} ${PLAIN_STYLE}`}
            >
              …
            </button>
                        {isOpen && (
              // the box opens upwards, because this row is usually at the bottom of the screen.
              <div className="absolute bottom-full left-1/2 z-10 mb-3 w-72 -translate-x-1/2 overflow-hidden rounded-xl border border-accent/30 bg-surface shadow-[0_16px_48px_-12px_rgb(0_0_0/0.8)]">
                {/* the title row says what the box is for, and which pages it holds. */}
                <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-raised px-4 py-3">
                  <p className="text-sm font-semibold text-foreground">Jump to page</p>
                  <p className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                    {first} – {item[item.length - 1]}
                  </p>
                </div>
                {/* a long list scrolls inside this part, and the title stays in place. */}
                <div className="grid max-h-52 grid-cols-5 gap-1.5 overflow-y-auto p-3">
                  {item.map((number) => (
                    <button
                      key={number}
                      type="button"
                      aria-label={`Page ${number}`}
                      onClick={() => choose(number)}
                      className="h-10 rounded-lg border border-transparent bg-background/60 text-sm font-semibold text-muted transition hover:border-accent/60 hover:bg-accent/15 hover:text-accent"
                    >
                      {number}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}

      <button type="button" disabled={page === totalPages} onClick={() => choose(page + 1)} className={stepStyle}>
        Next
        <ChevronRightIcon className="h-4 w-4 text-accent" />
      </button>
    </nav>
  );
}