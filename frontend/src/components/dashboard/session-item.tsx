// "use client" must be the very first line. this part runs in the browser,
// because the saved clock style lives in the browser.
"use client";

// borrows the Link component, for moving to the group page without a full reload.
import Link from "next/link";
// borrows the shared colors, labels, and icons of the study hub.
import { HubIcon, STAT_COLORS, Tag, tint } from "@/components/dashboard/hub-look";
// borrows the saved 12 or 24 hour choice.
import { useTimeFormat } from "@/hooks/use-time-format";
// borrows the helper that gives the day of a moment in bangladesh, like "2026-12-30".
import { todayInBangladesh } from "@/lib/exam-date";
// borrows the helper that writes the start time in bangladesh time.
import { formatSessionTime } from "@/lib/session-time";
// borrows the shape of one session. "import type" loads no running code.
import type { UpcomingSession } from "@/types/dashboard";

// the short month names for the date block. january is at place 0.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// the props: the session to show, and the moment the list was loaded.
type SessionItemProps = {
  session: UpcomingSession;
  now: Date;
};

/**
 * one coming session. the whole row is a link to the sessions tab of its group.
 * safety: the titles and the place were typed by people. react shows them as plain text, so they never run as code.
 */
export function SessionItem({ session, now }: SessionItemProps) {
  // the clock style picked on the sessions tab.
  const [timeFormat] = useTimeFormat();
  // true when the session has started and has not ended yet.
  const isLive = new Date(session.scheduled_at) <= now && now < new Date(session.ends_at);
  const isOnline = session.mode === "online";
  // online is always cyan and in person is always violet (design system, part 5).
  const color = isOnline ? STAT_COLORS.cyan : STAT_COLORS.violet;
  // splits "2026-12-30" into its parts and keeps the month and the day.
  const [, month, day] = todayInBangladesh(new Date(session.scheduled_at)).split("-").map(Number);

  return (
    <Link
      href={`/groups/${session.group_id}?tab=sessions`}
      style={tint(color)}
      // one column on phones. from 640px the date, the words, and the labels sit in one row.
      className="flex flex-col gap-4 rounded-2xl border border-l-4 border-line border-l-[rgb(var(--c))] bg-surface/80 bg-linear-to-r from-[rgba(var(--c),0.13)] to-transparent to-45% p-4 transition duration-200 hover:-translate-y-1 hover:brightness-125 motion-reduce:hover:translate-y-0 hover:border-[rgba(var(--c),0.7)] hover:shadow-[0_10px_28px_-16px_rgba(var(--c),0.8)] sm:flex-row sm:items-center"
    >
      {/* the date block repeats the date of the time line, so screen readers skip it. */}
      <span aria-hidden="true" className="w-16 shrink-0 overflow-hidden rounded-xl border border-[rgba(var(--c),0.45)] bg-[rgba(var(--c),0.1)] text-center">
        <span className="block bg-[rgb(var(--c))] py-0.5 text-xs font-bold text-background uppercase">{MONTHS[month - 1]}</span>
        <span className="block py-1.5 font-display text-2xl font-bold">{day}</span>
      </span>

      {/* "min-w-0" lets a very long word wrap and not stretch the row. */}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {/* the time comes first, because "when" is the main question. */}
        <p className="font-display text-sm font-semibold text-[rgb(var(--c))]">
          {formatSessionTime(session.scheduled_at, now, timeFormat)}
        </p>
        <h3 className="font-display text-lg font-semibold wrap-break-word">{session.title}</h3>
        <p className="text-sm wrap-break-word text-muted">{session.group_title}</p>
        {/* three short facts: how long, where, and how many people said yes. */}
        <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <li className="flex items-center gap-1.5">
            <span className="text-[rgb(var(--c))]"><HubIcon name="clock" /></span>
            {session.duration_minutes} min
          </li>
          <li className="flex min-w-0 items-center gap-1.5">
            <span className="text-[rgb(var(--c))]"><HubIcon name={isOnline ? "online" : "place"} /></span>
            <span className="min-w-0 wrap-break-word">{session.location ?? "Online meeting"}</span>
          </li>
          <li className="flex items-center gap-1.5">
            <span className="text-[rgb(var(--c))]"><HubIcon name="users" /></span>
            {session.attending_count} attending
          </li>
        </ul>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {isLive && (
          <Tag color={STAT_COLORS.green}>
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400" />
            Happening now
          </Tag>
        )}
        <Tag color={color} icon={isOnline ? "online" : "place"}>
          {isOnline ? "Online" : "In person"}
        </Tag>
        {session.i_am_attending && (
          <Tag color={STAT_COLORS.amber} icon="check">
            You are going
          </Tag>
        )}
        {/* a small arrow that hints at the link. it is hidden on phones. */}
        <span className="hidden text-muted sm:block"><HubIcon name="next" className="h-5 w-5" /></span>
      </div>
    </Link>
  );
}
