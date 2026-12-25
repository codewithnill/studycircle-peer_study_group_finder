// borrows the Link component from next.js, for moving between pages without a full reload.
import Link from "next/link";
// borrows the helpers that write the exam date and the days left (counted in bangladesh time).
import { formatExamDate, getExamCountdown } from "@/lib/exam-date";
// borrows the shape of one search result. "import type" loads no running code.
import type { GroupCardData } from "@/types/group";

// the classes shared by every small rounded label (chip).
const CHIP = "rounded-full border px-3 py-1 text-xs";

// the props of the card: the one group to show.
type GroupCardProps = {
  group: GroupCardData;
};

/**
 * one group in the search results. it answers "is this group for me?" at a glance:
 * subject, level, mode, place, free seats, and time left before the exam.
 * safety: all text comes from other people. react shows it as plain text, so it never runs as code.
 */
export function GroupCard({ group }: GroupCardProps) {
  // true when no seat is left.
  const isFull = group.seats_left <= 0;

  return (
    // "relative" lets the link below stretch over the whole card.
    // "focus-within" draws the border when the keyboard reaches the link inside.
    <article className="relative flex h-full min-w-0 flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-6 transition duration-200 focus-within:border-primary focus-within:shadow-glow hover:border-primary/60 hover:shadow-glow">
      {/* the chips: subject, level, and mode. */}
      <ul className="flex flex-wrap gap-2">
        <li className={`${CHIP} border-line bg-surface-raised font-medium text-foreground`}>{group.subject.name}</li>
        {/* a group may have no level. */}
        {group.level && (
          <li className={`${CHIP} border-line bg-surface-raised font-medium text-foreground`}>{group.level.name}</li>
        )}
        {/* online is always cyan and in person is always violet (design system, part 5). */}
        {group.mode === "online" ? (
          <li className={`${CHIP} border-accent/40 bg-accent/10 font-semibold text-accent`}>Online</li>
        ) : (
          <li className={`${CHIP} border-primary/40 bg-primary/10 font-semibold text-foreground`}>In person</li>
        )}
      </ul>

      <div className="flex min-w-0 flex-col gap-1.5">
        <h2 className="font-display text-lg font-semibold wrap-break-word">
          {/* "after:absolute after:inset-0" stretches the click area of this link over the card.
              screen readers still hear only the title as the link name. */}
          <Link href={`/groups/${group.id}`} className="after:absolute after:inset-0 after:rounded-2xl">
            {group.title}
          </Link>
        </h2>
        {/* one line of the topic. the search box also looks in topics, so this shows why a group matched. */}
        {group.topic && <p className="truncate text-sm text-muted">{group.topic}</p>}
        {/* the place, when the group has one. */}
        {group.location && <p className="text-sm wrap-break-word text-muted">Location: {group.location}</p>}
        {/* the first 3 lines of the description. "line-clamp-3" cuts the rest and adds "...".
            the full text is on the group page. */}
        <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed wrap-break-word text-muted">{group.description}</p>
      </div>

      {/* the two facts. "mt-auto" pushes them to the bottom, so cards in one row line up. */}
      <dl className="mt-auto grid grid-cols-2 divide-x divide-line rounded-xl border border-line bg-background/60">
        <div className="p-3">
          <dt className="text-xs text-muted">Exam</dt>
          <dd className="font-display text-sm font-semibold text-accent">{getExamCountdown(group.exam_date)}</dd>
          {group.exam_date && <dd className="text-xs text-muted">{formatExamDate(group.exam_date)}</dd>}
        </div>
        <div className="p-3">
          <dt className="text-xs text-muted">Seats</dt>
          {/* "full" is written as a word, so it does not depend on color alone. */}
          <dd className={`font-display text-sm font-semibold ${isFull ? "text-danger" : "text-foreground"}`}>
            {isFull ? "Full" : `${group.seats_left} ${group.seats_left === 1 ? "seat" : "seats"} left`}
          </dd>
          <dd className="text-xs text-muted">
            {group.member_count} of {group.max_size} members
          </dd>
        </div>
      </dl>
    </article>
  );
}
