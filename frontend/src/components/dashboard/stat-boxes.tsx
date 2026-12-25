// borrows the ReactNode type from react, for the icon that is passed into a box. "import type" loads no running code.
import type { ReactNode } from "react";
// borrows the shared "two people" drawing for the groups box.
import { GroupsIcon } from "@/components/ui/icons";
// borrows the helper that writes the start time in bangladesh time.
import { formatSessionTime } from "@/lib/session-time";
// borrows the shapes of a group and a session. "import type" loads no running code.
import type { MyGroup, UpcomingSession } from "@/types/dashboard";

// the props. "sessions" and "sessionTotal" are null while the sessions are loading or could not load.
type StatBoxesProps = {
  groups: MyGroup[];
  sessions: UpcomingSession[] | null;
  sessionTotal: number | null;
  now: Date;
};

// the props of one stat box.
type StatBoxProps = {
  // the name of the fact, for example "Groups".
  label: string;
  // the small drawing on the left.
  icon: ReactNode;
  // the big words or number, with their own size and color.
  children: ReactNode;
};

/**
 * the look of one stat box. it is different from the cards below on purpose:
 * a violet to blue tint, a glow, and a filled icon square. it has no hover effect, because it is not a link.
 */
function StatBox({ label, icon, children }: StatBoxProps) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 p-5 shadow-glow">
      {/* "aria-hidden" hides the drawing from screen readers, because the label already says what it is. */}
      <span
        aria-hidden="true"
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary-strong to-electric text-white"
      >
        {icon}
      </span>
      {/* "min-w-0" lets long words wrap inside the box. */}
      <div className="flex min-w-0 flex-col gap-0.5">
        <dt className="text-xs font-semibold tracking-wider text-accent uppercase">{label}</dt>
        {children}
      </div>
    </div>
  );
}

/**
 * a small calendar drawing, for the upcoming sessions box.
 */
function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}

/**
 * a small clock drawing, for the next session box.
 */
function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

/**
 * three quick facts at the top of the page: the groups, the coming sessions, and the next session.
 */
export function StatBoxes({ groups, sessions, sessionTotal, now }: StatBoxesProps) {
  // counts the groups that the person leads.
  const leading = groups.filter((group) => group.my_role === "leader").length;
  // the list is soonest first, so the first entry is the nearest session.
  const next = sessions?.[0];

  // the words of the third box. a dash means "not known yet".
  let nextText = "—";
  if (sessions) {
    if (!next) nextText = "None planned";
    // a session that already started is still in the list until it ends.
    else if (new Date(next.scheduled_at) <= now) nextText = "Happening now";
    else nextText = formatSessionTime(next.scheduled_at, now);
  }

  return (
    // a "dl" is a list of names and values. one column on phones, three from 640px.
    <dl className="grid gap-4 sm:grid-cols-3">
      <StatBox label="Groups" icon={<GroupsIcon className="h-7 w-7" />}>
        <dd className="font-display text-3xl font-bold text-foreground">{groups.length}</dd>
        <dd className="text-xs text-muted">You lead {leading}</dd>
      </StatBox>
      <StatBox label="Upcoming sessions" icon={<CalendarIcon />}>
        <dd className="font-display text-3xl font-bold text-foreground">{sessionTotal ?? "—"}</dd>
        <dd className="text-xs text-muted">From all your groups</dd>
      </StatBox>
      <StatBox label="Next session" icon={<ClockIcon />}>
        <dd className="font-display text-lg font-bold wrap-break-word text-foreground">{nextText}</dd>
        {next && <dd className="text-xs wrap-break-word text-muted">{next.group_title}</dd>}
      </StatBox>
    </dl>
  );
}