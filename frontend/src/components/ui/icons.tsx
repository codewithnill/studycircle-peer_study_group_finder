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

/** a door with an arrow going in, for "Log in". */
export function LoginIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="m10 8 4 4-4 4" />
      <path d="M14 12H4" />
    </Icon>
  );
}

/** one person with a plus sign, for "Sign up". */
export function PersonAddIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M19 8v6M16 11h6" />
    </Icon>
  );
}

/** four boxes, for the admin "Dashboard". */
export function DashboardIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <rect x="4" y="4" width="7" height="9" rx="1.5" />
      <rect x="13" y="4" width="7" height="5" rx="1.5" />
      <rect x="13" y="11" width="7" height="9" rx="1.5" />
      <rect x="4" y="15" width="7" height="5" rx="1.5" />
    </Icon>
  );
}

/** four squares, for the "Features" link. */
export function GridIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
    </Icon>
  );
}

/** a play button in a circle, for the "How it works" link. */
export function PlayIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="m10 8.5 6 3.5-6 3.5Z" />
    </Icon>
  );
}

/** a question mark in a circle, for the "FAQ" link. */
export function HelpIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7" />
      <path d="M12 17h.01" />
    </Icon>
  );
}

/** the letter "i" in a circle, for the "About" link. */
export function InfoIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5h.01" />
    </Icon>
  );
}

/** an envelope, for the contact link and the team email. */
export function MailIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </Icon>
  );
}

/** one person, for the "My profile" link. */
export function PersonIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20a8 8 0 0 1 16 0" />
    </Icon>
  );
}

/** an open eye, for "View" and "Show again". */
export function EyeIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </Icon>
  );
}

/** a crossed out eye, for "Hide". */
export function EyeOffIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-3 3.6M6.5 7.5A16 16 0 0 0 2.5 12S6 18 12 18a9.5 9.5 0 0 0 3.5-.7" />
      <path d="M10 10a2.8 2.8 0 0 0 4 4" />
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

/** a large plus sign without a box, for the "Add" button. */
export function PlusSignIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" className={className}>
      <path d="M12 4v16M4 12h16" />
    </svg>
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

/**
 * a small arrow that points down, for the actions of a message.
 */
export function ChevronDownIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  );
}

/**
 * a bin, for "Delete".
 */
export function TrashIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" />
    </Icon>
  );
}

/**
 * a paper plane, for "Send".
 */
export function SendIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M21 3 3 10l7 3 3 7Z" />
      <path d="M10 13 21 3" />
    </Icon>
  );
}

/**
 * a tick, for something that worked.
 */
export function CheckIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icon>
  );
}

/**
 * a clock, for "please wait".
 */
export function ClockIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </Icon>
  );
}

/**
 * a magnifying glass with a cross, for something that is gone.
 */
export function NotFoundIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5M8.5 8.5l5 5M13.5 8.5l-5 5" />
    </Icon>
  );
}

/**
 * a warning triangle, for a problem.
 */
export function WarningIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12 3.5 2.5 20h19Z" />
      <path d="M12 10v4.5M12 17.5h.01" />
    </Icon>
  );
}

/**
 * a crossed out radio signal, for "no connection".
 */
export function NoConnectionIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5-2.7M19 13a10 10 0 0 0-3-2M2 9.5a15 15 0 0 1 4-2.6M22 9.5A15 15 0 0 0 10.5 5.6M12 20h.01" />
    </Icon>
  );
}

/**
 * a closed lock, for details that cannot be changed here.
 */
export function LockIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3" />
    </Icon>
  );
}

/** a ringing bell (with lines around it), for the notifications link in the header. */
export function BellIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      {/* the bell and its small clapper. */}
      <path d="M7 10a5 5 0 0 1 10 0c0 5 2 6.5 2 6.5H5S7 15 7 10z" />
      <path d="M10.5 20a1.7 1.7 0 0 0 3 0M12 5V3" />
      {/* the two lines that show it is ringing. */}
      <path d="M3.5 8.5C3.7 6.6 4.6 5 6 3.8M20.5 8.5c-.2-1.9-1.1-3.5-2.5-4.7" />
    </Icon>
  );
}

/** two ticks, for "Mark all as read". */
export function DoubleTickIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m2 13 5 5L18 7" />
      <path d="m12 16 2 2L23 8" />
    </Icon>
  );
}

/**
 * a speech bubble with three dots, for the message button of the header.
 */
export function MessagesIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12 3.5c-5 0-8.5 3.4-8.5 8 0 2.5 1.1 4.6 2.9 6V21l3-1.6c.8.2 1.7.4 2.6.4 5 0 8.5-3.6 8.5-8.3S17 3.5 12 3.5z" />
      <path d="M8 11.7h.01M12 11.7h.01M16 11.7h.01" strokeWidth={2.6} />
    </Icon>
  );
}

/**
 * an envelope with a dot, for "mark as unread".
 */
export function UnreadIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M20 12.5V18H4V6h9M4 7l8 6 4-3" />
      <circle cx="18.5" cy="6" r="2.5" fill="currentColor" />
    </Icon>
  );
}

/**
 * a crossed bell, for "mute".
 */
export function BellOffIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M8.5 6.5A5 5 0 0 1 17 10c0 2 .4 3.4.9 4.4M15 17H5s2-1.5 2-6.500M10.500 20a1.700 1.700 0 0 0 3 0M4 4l16 16" />
    </Icon>
  );
}

/**
 * a push pin, for "pin chat".
 */
export function PinIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7" />
    </Icon>
  );
}

/** a person with a minus sign, for removing a member. */
export function PersonRemoveIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      {/* the head, the shoulders, and the minus sign. */}
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21a7 7 0 0 1 14 0M17 11h5" />
    </Icon>
  );
}

/** a person with an arrow that points up, for making a member the leader. */
export function PersonUpIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      {/* the head, the shoulders, and the arrow. */}
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21a7 7 0 0 1 14 0M19 14V6M16 9l3-3 3 3" />
    </Icon>
  );
}

/** an arrow that goes up from a tray, for "upload". */
export function UploadIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
    </Icon>
  );
}

/**
 * a star for ratings. "isFilled" paints the inside.
 */
export function StarIcon({ className = "h-5 w-5", isFilled = false }: IconProps & { isFilled?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill={isFilled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" className={className}>
      <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z" />
    </svg>
  );
}

/**
 * a pencil, for "edit".
 */
export function PencilIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M4 20h4L19 9l-4-4L4 16Z" />
      <path d="m13.5 6.5 4 4" />
    </Icon>
  );
}

/**
 * an arrow going down into a tray, for "download".
 */
export function DownloadIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12 4v11" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 20h16" />
    </Icon>
  );
}

/**
 * a folder with a plus, for "choose files".
 */
export function FolderPlusIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
      <path d="M12 11v5M9.5 13.5h5" />
    </Icon>
  );
}

/**
 * two ticks with lines, for "choose many".
 */
export function SelectManyIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m3 6 2 2 3-3" />
      <path d="m3 16 2 2 3-3" />
      <path d="M12 6h9M12 17h9" />
    </Icon>
  );
}

/**
 * a cross, for "remove" and "cancel".
 */
export function CloseIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Icon>
  );
}

/**
 * an arrow to the left, for every way back.
 */
export function BackIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      {/* the long line first, then the head of the arrow. */}
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </Icon>
  );
}

/**
 * a key, for setting a password.
 */
export function KeyIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      {/* the round head of the key. */}
      <circle cx="8" cy="15" r="4.500" />
      {/* the long stem and one tooth. */}
      <path d="M11 12l9-9M16 7l3 3" />
    </Icon>
  );
}

/**
 * two sliders, for "filters".
 */
export function SlidersIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </Icon>
  );
}

/**
 * a crossed circle, for "dismiss".
 */
export function BanIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M6 6l12 12" />
    </Icon>
  );
}

/**
 * a house, for the home page.
 */
export function HomeIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />
    </Icon>
  );
}

/**
 * two people, for making a group.
 */
export function AddGroupIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM3 20c0-3.300 2.700-6 6-6s6 2.700 6 6M16 4.300a3.500 3.500 0 0 1 0 6.400M17.500 14.400c2.100.8 3.500 3 3.500 5.600" />
    </Icon>
  );
}

/**
 * a camera, for an online meeting.
 */
export function VideoIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M3 7h12v10H3Z" />
      <path d="m15 10 6-3v10l-6-3" />
    </Icon>
  );
}

/**
 * lines with dots, for a list.
 */
export function ListIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </Icon>
  );
}

/**
 * a page with a table, for an excel file.
 */
export function SheetIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M5 3h14v18H5Z" />
      <path d="M5 9h14M5 15h14M12 9v12" />
    </Icon>
  );
}

/**
 * a page with lines, for a pdf file.
 */
export function DocumentIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M6 3h9l4 4v14H6Z" />
      <path d="M15 3v4h4M9 13h7M9 17h5" />
    </Icon>
  );
}

/**
 * a round arrow, for "try again".
 */
export function RetryIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M20 11a8 8 0 1 0-2.3 5.700" />
      <path d="M20 4v7h-7" />
    </Icon>
  );
}

/** a small arrow to the right, for "open this". */
export function ChevronRightIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m9 6 6 6-6 6" />
    </Icon>
  );
}

/** a small arrow to the left, for "one step back". */
export function ChevronLeftIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m15 6-6 6 6 6" />
    </Icon>
  );
}

/** two arrows to the left, for "one year back". */
export function DoubleChevronLeftIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m12 6-6 6 6 6M19 6l-6 6 6 6" />
    </Icon>
  );
}

/** two arrows to the right, for "one year on". */
export function DoubleChevronRightIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m5 6 6 6-6 6M12 6l6 6-6 6" />
    </Icon>
  );
}

/** three lines, for the button that opens the menu on a phone. */
export function MenuLinesIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Icon>
  );
}

/**
 * an open lock, for "reopen".
 */
export function UnlockIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 7.7-1.5" />
    </Icon>
  );
}

/**
 * a storage box, for "archive".
 */
export function ArchiveIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M3 4h18v4H3zM5 8v12h14V8M10 12h4" />
    </Icon>
  );
}
