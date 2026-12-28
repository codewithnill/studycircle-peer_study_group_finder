// "use client" must be the very first line. this menu reacts to clicks, so it runs in the browser.
"use client";

// borrows react's tools. useEffect runs code after a draw, useId makes a unique name,
// useRef keeps a link to a box on screen, and useState remembers a value between draws.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
// borrows the shared three dots picture.
import { DotsIcon } from "@/components/ui/icons";

// draws one small line picture. "children" are the lines of that picture.
function Icon({ children }: { children: ReactNode }) {
  return (
    // "aria-hidden" hides the picture from screen readers, because the words say the same.
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

// the props of one row of the menu.
type MenuItemProps = {
  icon: ReactNode;
  label: string;
  hint: string;
  danger?: boolean;
  onClick: () => void;
};

// draws one row of the menu: a picture, a name, and a short explanation.
function MenuItem({ icon, label, hint, danger = false, onClick }: MenuItemProps) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-primary/15">
      {/* a dangerous action gets a red square, so it stands out. */}
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${danger ? "bg-danger/15 text-danger" : "bg-primary/20 text-primary"}`}>
        {icon}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className={`text-sm font-semibold ${danger ? "text-danger" : ""}`}>{label}</span>
        <span className="text-xs text-muted">{hint}</span>
      </span>
    </button>
  );
}

// the props: a missing action (undefined) means this person may not do it.
type PostMenuProps = {
  isPinned: boolean;
  onTogglePin?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onReport?: () => void;
};

/**
 * the three dots menu of one post, with "pin", "edit", "delete", and "report".
 */
export function PostMenu({ isPinned, onTogglePin, onEdit, onDelete, onReport }: PostMenuProps) {
  // true while the list is open.
  const [isOpen, setIsOpen] = useState(false);
  // points at the whole menu, to know whether a click landed outside it.
  const boxRef = useRef<HTMLDivElement>(null);
  // a unique name that connects the button to its list, for screen readers.
  const listId = useId();

  // while the list is open, a click outside or the "escape" key closes it.
  useEffect(() => {
    if (!isOpen) return;
    // closes the list when the press is not inside the menu.
    function onPointerDown(event: PointerEvent) {
      if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    // closes the list on "escape".
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    // this cleanup removes the listeners when the list closes.
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  // closes the list first, and then does the chosen action.
  function choose(action: () => void) {
    setIsOpen(false);
    action();
  }

  return (
    <div ref={boxRef} className="relative shrink-0">
      <button type="button" aria-label="Post actions" aria-expanded={isOpen} aria-controls={listId}
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition hover:border-primary hover:text-foreground aria-expanded:border-primary aria-expanded:bg-primary/25 aria-expanded:text-foreground">
        <DotsIcon />
      </button>

      {isOpen && (
        <div id={listId} className="absolute right-0 z-10 mt-2 flex w-64 flex-col rounded-2xl border border-line bg-surface-raised p-1.5 shadow-glow">
          {onTogglePin && (
            <MenuItem label={isPinned ? "Unpin" : "Pin"} hint={isPinned ? "Move it back to the list" : "Keep it at the top"}
              icon={<Icon><path d="M12 17v5M9 3h6l-1 6 4 4v2H6v-2l4-4z" /></Icon>}
              onClick={() => choose(onTogglePin)} />
          )}
          {onEdit && (
            <MenuItem label="Edit" hint="Change the title or message"
              icon={<Icon><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></Icon>}
              onClick={() => choose(onEdit)} />
          )}
          {onDelete && (
            <MenuItem label="Delete" hint="Remove this post" danger
              icon={<Icon><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" /></Icon>}
              onClick={() => choose(onDelete)} />
          )}
          {/* the row with the flag. it shows only for a person who may report this post. */}
          {onReport && (
            <MenuItem label="Report post" hint="Tell the admin about it"
              icon={<Icon><path d="M5 21V4M5 4h12l-2 4 2 4H5" /></Icon>}
              onClick={() => choose(onReport)} />
          )}
        </div>
      )}
    </div>
  );
}
