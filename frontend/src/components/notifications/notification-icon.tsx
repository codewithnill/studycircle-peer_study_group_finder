// borrows the ReactNode type from react, for the shapes inside a drawing.
import type { ReactNode } from "react";
// borrows the list of fixed type words. "import type" loads no running code.
import type { NotificationType } from "@/types/notification";

// how one type looks: its color and its drawing.
type TypeLook = {
  color: string;
  drawing: ReactNode;
};

// the calendar shape shared by the two session drawings.
const CALENDAR = <path d="M4 6h16v15H4zM4 10h16M8 3v5M16 3v5" />;

// the look of each type. class names are written in full, because tailwind only finds full names.
const LOOKS: Record<NotificationType, TypeLook> = {
  join_request_received: {
    color: "border-blue-400/35 bg-blue-400/10 text-blue-400",
    drawing: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M18 8v6M15 11h6" />,
  },
  join_request_approved: {
    color: "border-green-400/35 bg-green-400/10 text-green-400",
    drawing: <path d="M20 6 9 17l-5-5" />,
  },
  join_request_rejected: {
    color: "border-red-400/35 bg-red-400/10 text-red-400",
    drawing: <path d="M6 6l12 12M18 6 6 18" />,
  },
  session_created: {
    color: "border-cyan-400/35 bg-cyan-400/10 text-cyan-400",
    drawing: (
      <>
        {CALENDAR}
        <path d="M12 13v5M9.5 15.5h5" />
      </>
    ),
  },
  session_cancelled: {
    color: "border-orange-400/35 bg-orange-400/10 text-orange-400",
    drawing: (
      <>
        {CALENDAR}
        <path d="m9.5 13.5 5 4M14.5 13.5l-5 4" />
      </>
    ),
  },
  leader_post_created: {
    color: "border-pink-400/35 bg-pink-400/10 text-pink-400",
    drawing: <path d="M4 5h16v11H9l-5 4z" />,
  },
  became_leader: {
    color: "border-yellow-400/35 bg-yellow-400/10 text-yellow-400",
    drawing: <path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z" />,
  },
  group_status_changed: {
    color: "border-violet-400/35 bg-violet-400/10 text-violet-400",
    drawing: <path d="M12 4l9 16H3zM12 10v4M12 17h.01" />,
  },
  report_reviewed: {
    color: "border-teal-400/35 bg-teal-400/10 text-teal-400",
    // a shield with a tick: the team has looked at the report.
    drawing: <path d="M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5" />,
  },
};

// used for a type the frontend does not know yet, so a new server word never breaks the page.
const UNKNOWN_LOOK: TypeLook = {
  color: "border-slate-400/35 bg-slate-400/10 text-slate-400",
  drawing: <path d="M12 8h.01M12 11v5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />,
};

/**
 * a colored square with the drawing of one notification type.
 * aria-hidden, because the sentence beside it already says what happened.
 */
export function NotificationIcon({ type }: { type: NotificationType }) {
  const { color, drawing } = LOOKS[type] ?? UNKNOWN_LOOK;

  return (
    <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${color}`}>
      {/* "currentColor" means the lines take the text color of the square. */}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
        {drawing}
      </svg>
    </span>
  );
}
