"use client";

// borrows react's tools: memory, a handle on page elements, running code after drawing, and a unique id maker.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

// draws one small line icon. "children" are the shapes inside it.
function Icon({ children }: { children: ReactNode }) {
  return (
    // "currentColor" paints the icon in the colour of the text around it. screen readers skip it.
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      {children}
    </svg>
  );
}

type MenuItemProps = {
  icon: ReactNode;
  // the colours of the square behind the icon.
  tile: string;
  label: string;
  hint: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

// one row of the menu: an icon, the action, and a short explanation under it.
function MenuItem({ icon, tile, label, hint, danger = false, disabled = false, onClick }: MenuItemProps) {
  return (
    <button type="button" disabled={disabled} onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-primary/15 disabled:cursor-not-allowed disabled:hover:bg-transparent">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tile}`}>{icon}</span>
      <span className="flex min-w-0 flex-col">
        {/* a greyed label shows that the action is not open yet. */}
        <span className={`text-sm font-semibold ${danger ? "text-danger" : disabled ? "text-muted/60" : ""}`}>{label}</span>
        <span className="text-xs text-muted">{hint}</span>
      </span>
    </button>
  );
}

type SessionMenuProps = {
  // a session can be marked as completed only after it starts.
  hasStarted: boolean;
  // false after the end time, because a finished session should not be moved.
  canEdit: boolean;
  onEdit: () => void;
  onCancelSession: () => void;
  onComplete: () => void;
};

/**
 * the leader's "Manage" button and the list of actions it opens.
 * safety: hiding this from members is only for tidiness. the server checks the leader on every action.
 */
export function SessionMenu({ hasStarted, canEdit, onEdit, onCancelSession, onComplete }: SessionMenuProps) {
  // true while the list is open.
  const [isOpen, setIsOpen] = useState(false);
  // "useRef" keeps a handle on the menu's box, to know whether a click was inside it.
  const boxRef = useRef<HTMLDivElement>(null);
  // "useId" makes a unique id, so the button can say which list it opens.
  const listId = useId();

  // while the list is open, a click outside or the escape key closes it.
  useEffect(() => {
    if (!isOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    // stops listening when the list closes, so no listener is left behind.
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  // closes the list first, then does the chosen action.
  function choose(action: () => void) {
    setIsOpen(false);
    action();
  }

  return (
    // on a phone "ml-auto" keeps the button at the right edge, so the list never leaves the screen.
    <div ref={boxRef} className="relative ml-auto sm:ml-0">
      <button type="button" aria-expanded={isOpen} aria-controls={listId}
        className="flex h-9 items-center gap-2 rounded-full border border-primary/60 bg-primary/15 px-3.5 text-sm font-semibold transition hover:border-primary hover:bg-primary/25"
        onClick={() => setIsOpen((open) => !open)}>
        {/* the icon shows two sliders, a common sign for settings. */}
        <Icon>
          <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="8" cy="17" r="2" />
        </Icon>
        Manage
        <span aria-hidden="true">{isOpen ? "▴" : "▾"}</span>
      </button>

      {isOpen && (
        <div id={listId} className="absolute right-0 z-10 mt-2 flex w-64 flex-col rounded-2xl border border-line bg-surface-raised p-1.5 shadow-glow">
          {canEdit && (
            <MenuItem label="Edit" hint="Change time, place or text" tile="bg-primary/20 text-primary"
              icon={<Icon><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></Icon>}
              onClick={() => choose(onEdit)} />
          )}
          {/* a lock is shown until the session starts, and a tick after that. */}
          <MenuItem label="Mark as completed" hint={hasStarted ? "Then mark who came" : "Opens after it starts"}
            disabled={!hasStarted} tile={hasStarted ? "bg-accent/15 text-accent" : "bg-background text-muted/60"}
            icon={
              <Icon>
                {hasStarted ? (
                  <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>
                ) : (
                  <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>
                )}
              </Icon>
            }
            onClick={() => choose(onComplete)} />
          {/* a line keeps the risky action away from the others. */}
          <div className="mx-2 my-1 h-px bg-line" />
          <MenuItem label="Cancel session" hint="Members will be told" danger tile="bg-danger/15 text-danger"
            icon={<Icon><circle cx="12" cy="12" r="9" /><path d="m15 9-6 6M9 9l6 6" /></Icon>}
            onClick={() => choose(onCancelSession)} />
        </div>
      )}
    </div>
  );
}
