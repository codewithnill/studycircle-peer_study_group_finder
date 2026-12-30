// "use client" must be the very first line. the photo of the leader is downloaded in the browser.
"use client";

// this file draws the card of one group in the search results of the "find groups" page.

// borrows the Link component from next.js, for moving between pages without a full reload.
import Link from "next/link";
// borrows the small square with the letters of a subject, the same one the admin pages use.
import { Tile } from "@/components/admin/table-parts";
// borrows the shared colors, card look, labels, icons, and moving numbers of the study hub.
import { CARD_HOVER, COLOR_CARD, CountUp, GrowingBar, HubIcon, STAT_COLORS, Tag, tint, TopStrip } from "@/components/dashboard/hub-look";
// borrows the shared round avatar, so a person has the same color on every page.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the hook that downloads a private photo. it gives null when there is none.
import { usePhoto } from "@/hooks/use-photo";
// borrows the helpers that write the exam date and the days left (counted in bangladesh time).
import { formatExamDate, getExamCountdown } from "@/lib/exam-date";
// borrows the shape of one search result. "import type" loads no running code.
import type { GroupCardData } from "@/types/group";

// the props of the card: the one group to show.
type GroupCardProps = {
  group: GroupCardData;
};

/**
 * one group in the search results. it answers "is this group for me?" at a glance:
 * subject, level, mode, place, leader, free seats, and time left before the exam.
 * safety: all text comes from other people. react shows it as plain text, so it never runs as code.
 */
export function GroupCard({ group }: GroupCardProps) {
  // true when no seat is left.
  const isFull = group.seats_left <= 0;
  const isOnline = group.mode === "online";
  // online is always cyan and in person is always violet (design system, part 5).
  const color = isOnline ? STAT_COLORS.cyan : STAT_COLORS.violet;
  // each level has its own color. an unknown level name gets blue.
  const levelColor =
    group.level?.name === "Beginner" ? STAT_COLORS.green : group.level?.name === "Advanced" ? STAT_COLORS.pink : STAT_COLORS.blue;
  // how full the group is, from 0 to 100.
  const filled = Math.min(100, (group.member_count / group.max_size) * 100);

  // the photo of the leader. without one, the avatar shows the first letters of the name.
  // safety: the server checks the login cookie before it gives any photo.
  const leaderPhoto = usePhoto(`/api/v1/users/${group.leader.id}/avatar`);

  return (
    // "relative" (part of the card look) lets the title link stretch over the whole card.
    // "focus-within" draws the border when the keyboard reaches the link inside.
    <article style={tint(color)} className={`${COLOR_CARD} ${CARD_HOVER} flex h-full min-w-0 flex-col gap-4 p-5 focus-within:border-primary focus-within:shadow-glow`}>
      <TopStrip />

      <div className="flex min-w-0 items-start gap-3">
        <Tile name={group.subject.name} seed={group.subject.id} />
        <div className="min-w-0">
          <h2 className="font-display font-semibold wrap-break-word">
            {/* "after:absolute after:inset-0" stretches the click area of this link over the card.
                screen readers still hear only the title as the link name. */}
            <Link href={`/groups/${group.id}`} className="after:absolute after:inset-0 after:rounded-2xl">
              {group.title}
            </Link>
          </h2>
          <p className="text-xs wrap-break-word text-muted">{group.subject.name}</p>
        </div>
      </div>

      {/* the labels: mode, level, and "full". */}
      <ul className="flex flex-wrap items-center gap-2 *:flex">
        <li>
          <Tag color={color} icon={isOnline ? "online" : "place"}>{isOnline ? "Online" : "In person"}</Tag>
        </li>
        {/* a group may have no level. */}
        {group.level && (
          <li>
            <Tag color={levelColor}>{group.level.name}</Tag>
          </li>
        )}
        {isFull && (
          <li>
            <Tag color={STAT_COLORS.amber}>Full</Tag>
          </li>
        )}
      </ul>

      <div className="flex min-w-0 flex-col gap-1.5">
        {/* one line of the topic. the search box also looks in topics, so this shows why a group matched. */}
        {group.topic && <p className="truncate text-sm font-semibold text-[rgb(var(--c))]">{group.topic}</p>}
        {/* the first 3 lines of the description. "line-clamp-3" cuts the rest and adds "...". */}
        <p className="line-clamp-3 text-sm leading-relaxed wrap-break-word text-muted">{group.description}</p>
        {/* the place, when the group has one. */}
        {group.location && (
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
            <span className="text-[rgb(var(--c))]"><HubIcon name="place" /></span>
            {/* "sr-only" words are heard by screen readers and are not seen. */}
            <span className="sr-only">Location:</span>
            <span className="min-w-0 wrap-break-word">{group.location}</span>
          </p>
        )}
      </div>

      {/* who leads the group. "mt-auto" pushes this and the rest to the bottom, so cards in one row line up. */}
      <div className="mt-auto flex min-w-0 items-center gap-2 text-xs text-muted">
        <UserAvatar userId={group.leader.id} name={group.leader.name} src={leaderPhoto} className="h-7 w-7 text-[10px]" />
        <span className="min-w-0 wrap-break-word">
          Led by <span className="font-semibold text-foreground">{group.leader.name}</span>
        </span>
      </div>

      <div className="text-xs text-muted">
        <p className="flex justify-between gap-2">
          <span>
            <span className="font-semibold text-foreground">
              <CountUp value={group.member_count} />
            </span>{" "}
            of {group.max_size} members
          </span>
          {/* "full" is written as a word, so it does not depend on color alone. */}
          <span className={`font-semibold ${isFull ? "text-amber-400" : "text-emerald-400"}`}>
            {isFull ? "Full" : `${group.seats_left} ${group.seats_left === 1 ? "seat" : "seats"} left`}
          </span>
        </p>
        {/* the bar repeats the numbers, so screen readers skip it. it turns amber when the group is full. */}
        <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
          <GrowingBar percent={filled} className={isFull ? "bg-amber-400" : "bg-accent"} />
        </div>
      </div>

      {/* the exam box: the date on the left and the days left on the right. */}
      <div style={tint(STAT_COLORS.amber)} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[rgba(var(--c),0.3)] bg-[rgba(var(--c),0.08)] px-3 py-2">
        <span className="flex items-center gap-2 text-xs text-muted">
          <span className="text-[rgb(var(--c))]"><HubIcon name="flag" /></span>
          {group.exam_date ? `Exam on ${formatExamDate(group.exam_date)}` : "Exam"}
        </span>
        <span className="font-display text-sm font-semibold text-[rgb(var(--c))]">{getExamCountdown(group.exam_date)}</span>
      </div>
    </article>
  );
}
