"use client";

// borrows the Link component, for moving to the group page without a full reload.
import Link from "next/link";
// borrows the saved 12 or 24 hour choice.
import { useTimeFormat } from "@/hooks/use-time-format";
// borrows the helper that writes the start time in bangladesh time.
import { formatSessionTime } from "@/lib/session-time";
// borrows the shape of one session. "import type" loads no running code.
import type { UpcomingSession } from "@/types/dashboard";

// the props: the session to show, and the moment the list was loaded.
type SessionItemProps = {
  session: UpcomingSession;
  now: Date;
};

/**
 * one coming session. the whole row is a link to the sessions tab of its group.
 * safety: the titles were typed by people. react shows them as plain text, so they never run as code.
 */
export function SessionItem({ session, now }: SessionItemProps) {
  // the clock style picked on the sessions tab.
  const [timeFormat] = useTimeFormat();
  // true when the session has started and has not ended yet.
  const isLive = new Date(session.scheduled_at) <= now && now < new Date(session.ends_at);

  return (
    <Link
      href={`/groups/${session.group_id}?tab=sessions`}
      // one column on phones. from 640px the words sit on the left and the labels on the right.
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/70 p-5 transition duration-200 hover:border-primary/60 hover:shadow-glow sm:flex-row sm:items-center sm:justify-between"
    >
      {/* "min-w-0" lets a very long word wrap and not stretch the row. */}
      <div className="flex min-w-0 flex-col gap-1">
        {/* the time comes first, because "when" is the main question. */}
        <p className="font-display text-sm font-semibold text-accent">
          {formatSessionTime(session.scheduled_at, now, timeFormat)}
        </p>
        <h3 className="font-display text-lg font-semibold wrap-break-word">{session.title}</h3>
        <p className="text-sm wrap-break-word text-muted">{session.group_title}</p>
      </div>

      <div className="flex shrink-0 flex-wrap gap-2">
        {/* the words carry the meaning, so color is never the only sign. */}
        {isLive && (
          <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            Happening now
          </span>
        )}
        {/* online is always cyan and in person is always violet (design system, part 5). */}
        {session.mode === "online" ? (
          <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            Online
          </span>
        ) : (
          <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-foreground">
            In person
          </span>
        )}
      </div>
    </Link>
  );
}
