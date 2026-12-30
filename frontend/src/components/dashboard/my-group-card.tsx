// this file draws the card of one group of the person on the study hub.

// borrows the Link component, for moving to the group page without a full reload.
import Link from "next/link";
// borrows the small square with the letters of a subject, the same one the admin pages use.
import { Tile } from "@/components/admin/table-parts";
// borrows the shared colors, card look, labels, and icons of the study hub.
import { CARD_HOVER, COLOR_CARD, CountUp, GrowingBar, HubIcon, type HubIconName, STAT_COLORS, Tag, tint, TopStrip } from "@/components/dashboard/hub-look";
// borrows the exam date helpers.
import { formatExamDate, todayInBangladesh } from "@/lib/exam-date";
// borrows the helper that writes the start time in bangladesh time.
import { formatSessionTime } from "@/lib/session-time";
// borrows the shape of one group of the person. "import type" loads no running code.
import type { MyGroup } from "@/types/dashboard";

// the props: the group to show, and the moment the list was loaded.
type MyGroupCardProps = {
  group: MyGroup;
  now: Date;
};

/**
 * a small colored box with one date: the next session or the exam.
 */
function DateBox({ color, icon, label, value }: { color: string; icon: HubIconName; label: string; value: string }) {
  return (
    <div style={tint(color)} className="rounded-xl border border-[rgba(var(--c),0.3)] bg-[rgba(var(--c),0.08)] px-3 py-2">
      <dt className="flex items-center gap-1.5 text-xs text-muted">
        <span className="text-[rgb(var(--c))]"><HubIcon name={icon} className="h-3 w-3" /></span>
        {label}
      </dt>
      <dd className="font-display text-sm font-semibold text-[rgb(var(--c))]">{value}</dd>
    </div>
  );
}

/**
 * one group of the person: subject, title, role, mode, level, seats, next session, and exam date.
 * safety: the title was typed by a person. react shows it as plain text.
 */
export function MyGroupCard({ group, now }: MyGroupCardProps) {
  const isOnline = group.mode === "online";
  // online is always cyan and in person is always violet (design system, part 5).
  const color = isOnline ? STAT_COLORS.cyan : STAT_COLORS.violet;
  const isFull = group.seats_left <= 0;
  // how full the group is, from 0 to 100.
  const filled = Math.min(100, (group.member_count / group.max_size) * 100);
  // a past exam date is not worth a place on the card. the first part of the long date is day and month.
  const examText =
    group.exam_date !== null && group.exam_date >= todayInBangladesh(now)
      ? formatExamDate(group.exam_date).split(" ").slice(0, 2).join(" ")
      : "Not set";
  // each level has its own color. an unknown level name gets blue.
  const levelColor =
    group.level?.name === "Beginner" ? STAT_COLORS.green : group.level?.name === "Advanced" ? STAT_COLORS.pink : STAT_COLORS.blue;

  return (
    // "relative" (part of the card look) lets the title link stretch over the whole card.
    // "focus-within" draws the border when the keyboard reaches the link inside.
    <article style={tint(color)} className={`${COLOR_CARD} ${CARD_HOVER} flex h-full min-w-0 flex-col gap-4 p-5 focus-within:border-primary focus-within:shadow-glow`}>
      <TopStrip />

      <div className="flex min-w-0 items-start gap-3">
        <Tile name={group.subject.name} seed={group.subject.id} />
        <div className="min-w-0">
          <h3 className="font-display font-semibold wrap-break-word">
            {/* "after:absolute after:inset-0" makes the whole card clickable.
                screen readers still hear only the title as the link name. */}
            <Link href={`/groups/${group.id}`} className="after:absolute after:inset-0 after:rounded-2xl">
              {group.title}
            </Link>
          </h3>
          <p className="text-xs wrap-break-word text-muted">{group.subject.name}</p>
        </div>
      </div>

      <ul className="flex flex-wrap items-center gap-2 *:flex">
        {/* the role of the person. a leader is amber with a crown, a member is blue. */}
        <li>
          {group.my_role === "leader" ? (
            <Tag color={STAT_COLORS.amber} icon="crown">Leader</Tag>
          ) : (
            <Tag color={STAT_COLORS.blue} icon="users">Member</Tag>
          )}
        </li>
        <li>
          <Tag color={color} icon={isOnline ? "online" : "place"}>{isOnline ? "Online" : "In person"}</Tag>
        </li>
        {/* a group may have no level. */}
        {group.level && (
          <li>
            <Tag color={levelColor}>{group.level.name}</Tag>
          </li>
        )}
        {/* a closed group takes no new members. */}
        {group.status === "closed" && (
          <li className="rounded-full border border-line bg-background/60 px-2.5 py-1 text-xs font-semibold text-muted">Closed</li>
        )}
      </ul>

      {/* "mt-auto" pushes the rest to the bottom, so cards in one row line up. */}
      <div className="mt-auto text-xs text-muted">
        <p className="flex justify-between gap-2">
          <span>
            <span className="font-semibold text-foreground">
              <CountUp value={group.member_count} />
            </span>{" "}
            of {group.max_size} members
          </span>
          <span className={`font-semibold ${isFull ? "text-amber-400" : "text-emerald-400"}`}>
            {isFull ? "Full" : `${group.seats_left} ${group.seats_left === 1 ? "seat" : "seats"} left`}
          </span>
        </p>
        {/* the bar repeats the numbers, so screen readers skip it. it turns amber when the group is full. */}
        <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
          <GrowingBar percent={filled} className={isFull ? "bg-amber-400" : "bg-accent"} />
        </div>
      </div>

      <dl className="grid grid-cols-[1.4fr_1fr] gap-2">
        <DateBox
          color={STAT_COLORS.cyan}
          icon="clock"
          label="Next session"
          value={group.next_session_at ? formatSessionTime(group.next_session_at, now) : "None planned"}
        />
        <DateBox color={STAT_COLORS.amber} icon="flag" label="Exam" value={examText} />
      </dl>
    </article>
  );
}
