// borrows the ReactNode type from react, for the shapes inside an icon.
import type { ReactNode } from "react";

// the props every icon accepts: the classes that set its size.
type IconProps = {
  className?: string;
};

/**
 * the shared frame of an icon: a 24 x 24 drawing made of lines (design system, part 5).
 * aria-hidden, because every icon here sits next to words that already say the same thing.
 */
function Icon({ className = "h-5 w-5", children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      // "currentColor" means the lines take the color of the text around them.
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

/** a magnifying glass, for "Find groups". */
export function SearchIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Icon>
  );
}

/** two people, for "Study hub". */
export function GroupsIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4" />
      <path d="M18 14.2a6.5 6.5 0 0 1 3.5 5.8" />
    </Icon>
  );
}

/** a door with an arrow going out, for "Log out". */
export function LogoutIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" />
      <path d="M15 8l4 4-4 4" />
      <path d="M19 12H9" />
    </Icon>
  );
}

/**
 * a speech bubble, used on the chat button.
 */
export function ChatIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12Z" />
    </Icon>
  );
}

/**
 * a sheet with a tick, for "My requests".
 */
export function RequestsIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="m9 12 2 2 4-4" />
    </Icon>
  );
}

/**
 * three dots in a row, for the actions of one member.
 */
export function DotsIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M5 12h.01" strokeWidth={3} />
      <path d="M12 12h.01" strokeWidth={3} />
      <path d="M19 12h.01" strokeWidth={3} />
    </Icon>
  );
}

/**
 * a plus inside a square, for "Create group".
 */
export function PlusIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M12 9v6M9 12h6" />
    </Icon>
  );
}

/**
 * a flag on a pole, for "Report".
 */
export function FlagIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M5 21V4" />
      <path d="M5 4h12l-2 4 2 4H5" />
    </Icon>
  );
}
