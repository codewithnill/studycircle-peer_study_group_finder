// "use client" must be the very first line. the menu reacts to clicks and keys, so it runs in the browser.
"use client";

// useEffect runs code after a draw, useId makes a unique name, useRef keeps a link to a box on screen,
// useState remembers a value between draws, "KeyboardEvent" describes a key press,
// and "ReactNode" describes anything react can draw.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
// createPortal draws something at the end of the page, outside its parent box.
import { createPortal } from "react-dom";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the small down arrow picture.
import { ChevronDownIcon } from "@/components/ui/icons";

// one row of the menu: its words, its small picture, what a click does, and whether it is a risky choice.
export type MenuItem = {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  danger?: boolean;
};

// the size of the menu in pixels, used to decide where it fits.
const MENU_WIDTH = 210;
const ROW_HEIGHT = 40;
// the free space between the arrow and the menu.
const GAP = 6;

/**
 * a small arrow button that opens a short list of actions.
 * "label" tells a screen reader who or what the actions are for.
 */
export function ActionMenu({ label, items }: { label: string; items: MenuItem[] }) {
  // where the menu is drawn. "null" means closed.
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  // points at the arrow button and at the menu box.
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  // a unique name that connects the button to its menu.
  const id = useId();

  // closes the menu. "giveFocusBack" returns the keyboard to the arrow.
  function close(giveFocusBack = false) {
    setPosition(null);
    if (giveFocusBack) buttonRef.current?.focus();
  }

  // opens or closes the menu when the arrow is pressed.
  function toggle() {
    if (position) return close();
    const box = buttonRef.current?.getBoundingClientRect();
    if (!box) return;
    // below the arrow, or above it when the window ends first.
    const height = items.length * ROW_HEIGHT + 12;
    const fitsBelow = box.bottom + GAP + height <= window.innerHeight;
    setPosition({
      top: fitsBelow ? box.bottom + GAP : box.top - GAP - height,
      left: Math.max(GAP, box.right - MENU_WIDTH),
    });
  }

  // while open: puts the keyboard on the first row, and closes on an outside press, a scroll, or a new window size.
  useEffect(() => {
    if (!position) return;
    menuRef.current?.querySelector("button")?.focus({ preventScroll: true });
    const onPress = (event: PointerEvent) => {
      const target = event.target as Node;
      // a press on the menu or on the arrow is not "outside".
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setPosition(null);
    };
    const onMove = () => setPosition(null);
    document.addEventListener("pointerdown", onPress);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    // removes the listeners when the menu closes.
    return () => {
      document.removeEventListener("pointerdown", onPress);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [position]);

  // "escape" and "tab" close the menu. the up and down arrows move between rows.
  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    // stops the page from scrolling.
    event.preventDefault();
    const rows = Array.from(menuRef.current?.querySelectorAll("button") ?? []);
    const step = event.key === "ArrowDown" ? 1 : -1;
    // "%" wraps around from the last row to the first.
    const next = (rows.indexOf(document.activeElement as HTMLButtonElement) + step + rows.length) % rows.length;
    rows[next]?.focus();
  }

  return (
    <>
      {/* "aria-expanded" tells a screen reader whether the list is open. */}
      <button ref={buttonRef} type="button" onClick={toggle} aria-label={label} aria-expanded={position !== null}
        aria-controls={position ? id : undefined} className={buttonStyles({ variant: "outline", size: "sm" })}>
        <ChevronDownIcon className="h-4 w-4" />
      </button>
      {/* drawn at the end of the page, so the scrolling table cannot cut it off. */}
      {position &&
        createPortal(
          <div ref={menuRef} id={id} onKeyDown={handleKey} style={{ top: position.top, left: position.left, width: MENU_WIDTH }}
            className="fixed z-50 flex flex-col rounded-xl border border-primary bg-surface p-1.5 shadow-glow">
            {items.map((item) => (
              <button key={item.label} type="button"
                onClick={() => {
                  // the keyboard goes back to the arrow first, so a popup can return there later.
                  close(true);
                  item.onSelect();
                }}
                className={`flex h-10 items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium hover:bg-primary/15 focus-visible:bg-primary/15 ${item.danger ? "text-danger" : "text-foreground"}`}>
                {/* the picture comes first, so a row can be found at a glance. */}
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
