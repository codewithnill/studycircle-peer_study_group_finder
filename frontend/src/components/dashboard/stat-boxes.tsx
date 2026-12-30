// "use client" must be the very first line. the numbers count up in the browser.
"use client";

// this file draws the three colored cards with numbers at the top of the study hub.

// borrows the ReactNode type from react, for the words that are passed into a card. "import type" loads no running code.
import type { ReactNode } from "react";
// borrows the shared colors, card look, and icons of the study hub.
import { CARD_HOVER, COLOR_CARD, CountUp, GrowingBar, HubIcon, type HubIconName, STAT_COLORS, tint, TopStrip } from "@/components/dashboard/hub-look";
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

// the props of one card.
type StatBoxProps = {
  // the name of the fact, for example "Groups".
  label: string;
  // the card color, as three numbers.
  color: string;
  // the drawing in the top right corner.
  icon: HubIconName;
  // the big words or number, and the small lines under it.
  children: ReactNode;
};

/**
 * one card with a number, in its own color. it rises under the mouse, like the admin cards.
 */
function StatBox({ label, color, icon, children }: StatBoxProps) {
  return (
    <div style={tint(color)} className={`${COLOR_CARD} ${CARD_HOVER} flex min-w-0 flex-col p-5`}>
      <TopStrip />
      {/* the icon is decoration only, because the label already says what the card is. */}
      <span aria-hidden="true" className="absolute top-5 right-5 flex h-11 w-11 items-center justify-center rounded-xl border border-[rgba(var(--c),0.35)] bg-[rgba(var(--c),0.16)] text-[rgb(var(--c))]">
        <HubIcon name={icon} className="h-6 w-6" />
      </span>
      <dt className="pr-14 text-sm font-semibold text-muted">{label}</dt>
      {children}
    </div>
  );
}

/**
 * a small dot in the card color, with one line of words.
 */
function Note({ children }: { children: ReactNode }) {
  return (
    <dd className="flex items-center gap-2 text-xs text-muted">
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[rgb(var(--c))]" />
      <span className="min-w-0 wrap-break-word">{children}</span>
    </dd>
  );
}

// the classes of the big number or words. "min-h-16" keeps the three cards level.
const VALUE = "flex min-h-16 items-center font-display font-bold wrap-break-word text-foreground";

/**
 * three quick facts at the top of the page: the groups, the coming sessions, and the next session.
 */
export function StatBoxes({ groups, sessions, sessionTotal, now }: StatBoxesProps) {
  // counts the groups that the person leads.
  const leading = groups.filter((group) => group.my_role === "leader").length;
  // the share of led groups, for the small two color bar.
  const leadingShare = groups.length > 0 ? (leading / groups.length) * 100 : 0;
  // the list is soonest first, so the first entry is the nearest session.
  const next = sessions?.[0];
  // a session that already started is still in the list until it ends.
  const isLive = next !== undefined && new Date(next.scheduled_at) <= now;

  // the words of the third card. a dash means "not known yet".
  let nextText = "—";
  if (sessions) {
    if (!next) nextText = "None planned";
    else if (isLive) nextText = "Happening now";
    else nextText = formatSessionTime(next.scheduled_at, now);
  }

  return (
    // a "dl" is a list of names and values. one column on phones, three from 640px.
    <dl className="grid gap-4 sm:grid-cols-3">
      <StatBox label="Groups" color={STAT_COLORS.violet} icon="users">
        <dd className={`${VALUE} text-4xl tabular-nums`}>
          <CountUp value={groups.length} />
        </dd>
        <Note>
          You lead {leading} · member of {groups.length - leading}
        </Note>
        {/* the bar repeats the two numbers above, so screen readers skip it. amber is leader, violet is member. */}
        <dd aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
          {/* the violet part is the whole bar, and the amber part grows over its left end. */}
          <div className="h-full rounded-full bg-primary">
            <GrowingBar percent={leadingShare} className="bg-amber-400" />
          </div>
        </dd>
      </StatBox>
      <StatBox label="Upcoming sessions" color={STAT_COLORS.green} icon="calendar">
        <dd className={`${VALUE} text-4xl tabular-nums`}>
          {/* a dash until the sessions have loaded. then the count starts from 0. */}
          {sessionTotal === null ? "—" : <CountUp value={sessionTotal} />}
        </dd>
        <Note>From all your groups</Note>
      </StatBox>
      <StatBox label="Next session" color={STAT_COLORS.pink} icon="clock">
        <dd className={`${VALUE} gap-2.5 text-xl`}>
          {/* a green dot marks a session that is running. the words say it too. */}
          {isLive && <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 ring-4 ring-emerald-400/25" />}
          {nextText}
        </dd>
        {next && (
          <Note>
            {next.group_title} · {next.title}
          </Note>
        )}
      </StatBox>
    </dl>
  );
}
