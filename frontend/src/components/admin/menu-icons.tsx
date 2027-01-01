// the small pictures of the admin row menus. each one is a drawing made of lines (an "svg").

// borrows the type of anything react can draw. "import type" loads no running code.
import type { ReactNode } from "react";

/**
 * the shared frame of every menu picture, so all have the same size and line width.
 * the picture uses the color of the words next to it, so a red row gets a red picture.
 */
function MenuIcon({ children, className = "h-4 w-4" }: { children: ReactNode; className?: string }) {
  return (
    // "aria-hidden" hides the picture from screen readers, because the words already say the action.
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      // "shrink-0" stops long words from squeezing the picture.
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

/** a circle with a line through it, for "suspend". */
export function SuspendIcon({ className }: { className?: string }) {
  return (
    <MenuIcon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 5.6l12.8 12.8" />
    </MenuIcon>
  );
}

/** a circle with a check mark, for "unsuspend". */
export function UnsuspendIcon({ className }: { className?: string }) {
  return (
    <MenuIcon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.5 2.5L16 9.5" />
    </MenuIcon>
  );
}

/** a speech box with a question mark, for "view group questions". */
export function QuestionsIcon({ className }: { className?: string }) {
  return (
    <MenuIcon className={className}>
      <path d="M4 5h16v11H9l-5 4zM10 9a2 2 0 1 1 2.7 1.9c-.5.2-.7.6-.7 1M12 13.5h.01" />
    </MenuIcon>
  );
}

/** a crossed out flag, for "remove flag". */
export function UnflagIcon({ className }: { className?: string }) {
  return (
    <MenuIcon className={className}>
      <path d="M5 21V4M5 4h12l-2 4 2 4H5M3 3l18 18" />
    </MenuIcon>
  );
}

/** an arrow that turns back, for "restore". */
export function RestoreIcon({ className }: { className?: string }) {
  return (
    <MenuIcon className={className}>
      <path d="M4 4v6h6M5 10a8 8 0 1 1-1 5" />
    </MenuIcon>
  );
}
