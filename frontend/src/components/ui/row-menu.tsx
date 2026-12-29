// "use client" must be the very first line. this part listens to the mouse and the keyboard.
"use client";

// useEffect runs code after a draw. useRef holds the two boxes. useState remembers where the menu is.
import { useEffect, useRef, useState } from "react";
// borrows the three dots, and the type of a drawing.
import { DotsIcon } from "@/components/ui/icons";

// one choice of the menu.
export type RowMenuItem = {
  label: string;
  Icon: (props: { className?: string }) => React.ReactNode;
  onSelect: () => void;
  // a choice that removes something is shown in red, under a line.
  isDanger?: boolean;
};

// the width of the menu in pixels, and the height of one choice.
const MENU_WIDTH = 224;
const ITEM_HEIGHT = 44;

/**
 * a "three dots" button that opens a small menu with drawings and words.
 * the menu is placed on the screen itself ("fixed"), so a scroll box never cuts it off.
 */
type RowMenuProps = {
  label: string;
  items: RowMenuItem[];
  className: string;
  // the drawing of the button. three dots when nothing else is given.
  TriggerIcon?: RowMenuItem["Icon"];
};

export function RowMenu({ label, items, className, TriggerIcon = DotsIcon }: RowMenuProps) {
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isOpen = place !== null;

  // opens under the button, or above it when the screen ends.
  function toggle() {
    if (isOpen) return setPlace(null);
    const box = buttonRef.current!.getBoundingClientRect();
    const height = items.length * ITEM_HEIGHT + 24;
    const below = box.bottom + 4;
    setPlace({
      top: below + height > window.innerHeight ? Math.max(8, box.top - height - 4) : below,
      left: Math.max(8, box.right - MENU_WIDTH),
    });
  }

  // while open: the first choice gets the keyboard, and a click elsewhere or a scroll closes the menu.
  useEffect(() => {
    if (!isOpen) return;
    menuRef.current?.querySelector("button")?.focus({ preventScroll: true });
    const close = () => setPlace(null);
    function handlePointer(event: PointerEvent) {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) close();
    }
    document.addEventListener("pointerdown", handlePointer);
    // "true" also hears the scroll of an inner box.
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className={`pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface-raised text-muted transition hover:text-foreground ${className} ${isOpen ? "opacity-100!" : ""}`}
      >
        <TriggerIcon />
      </button>
      {place && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={label}
          style={{ top: place.top, left: place.left, width: MENU_WIDTH }}
          // escape closes only the menu, not the list around it.
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            // "preventDefault" tells the list that this press is used up.
            event.preventDefault();
            setPlace(null);
            buttonRef.current?.focus();
          }}
          className="pointer-events-auto fixed z-70 rounded-xl border border-line bg-surface-raised p-1.5 shadow-2xl shadow-black/70"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setPlace(null);
                item.onSelect();
              }}
              className={`flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold transition hover:bg-surface ${
                item.isDanger ? "mt-1 border-t border-line text-danger" : "text-foreground"
              }`}
            >
              <item.Icon className="h-4.5 w-4.5 shrink-0" />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
