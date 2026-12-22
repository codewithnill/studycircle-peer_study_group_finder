// ReactNode is the type for "anything react can draw".
import type { ReactNode } from "react";
// borrows the helpers that write the exam date and the days left.
import { formatExamDate, getExamCountdown } from "@/lib/exam-date";
// borrows the shape of a group. "import type" loads no running code.
import type { GroupDetails } from "@/types/group";

// the classes shared by every small rounded label (chip).
const CHIP = "rounded-full border px-3 py-1 text-xs";

// the words shown for the viewer's role. "none" is used when the viewer is not a member.
const ROLE_LABELS = { leader: "Leader", member: "Member", none: "Not a member" } as const;

// the note under the title for a group that is not active any more.
const STATUS_NOTES = {
  closed: "This group is closed. It does not take new join requests.",
  archived: "This group is archived. It is kept for history only.",
} as const;

// the props of the card: the group to show, and an optional button.
type GroupHeaderCardProps = {
  group: GroupDetails;
  action?: ReactNode;
};

/**
 * the top card of the group page. it answers the first question of a student:
 * "is this group for me?" with the subject, the exam date, and the free seats.
 * safety: all text comes from other people. react shows it as plain text, so it never runs as code.
 */
export function GroupHeaderCard({ group, action }: GroupHeaderCardProps) {
  // picks the role words. "??" means: use "none" when my_role is null.
  const roleLabel = ROLE_LABELS[group.my_role ?? "none"];

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6 shadow-glow sm:p-8">
      {/* the chips. a list is used, so screen readers can tell how many there are. */}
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
        {group.status !== "active" && (
          <li className={`${CHIP} border-line bg-background/60 font-semibold text-muted`}>
            {group.status === "closed" ? "Closed" : "Archived"}
          </li>
        )}
      </ul>

      {/* the title, the topic, and the leader. */}
      <div className="flex min-w-0 flex-col gap-2">
        {/* break-words cuts a very long word, so it never sticks out of a phone screen. */}
        <h1 className="font-display text-3xl font-bold tracking-tight wrap-break-word sm:text-4xl">{group.title}</h1>
        {group.topic && <p className="text-lg wrap-break-word text-muted">{group.topic}</p>}
        {group.status !== "active" && <p className="text-sm text-muted">{STATUS_NOTES[group.status]}</p>}
      </div>

      {/* who leads, and the role of the viewer. they sit side by side when there is room. */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="min-w-0 wrap-break-word text-muted">
          Led by <span className="font-semibold text-foreground">{group.leader.name}</span>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-muted">
            Your role: <span className="font-semibold text-accent">{roleLabel}</span>
          </p>
          {action}
        </div>
      </div>

      {/* the three facts. one column on a phone, three columns from 640px.
          "dl" is a list of name and value pairs, which fits facts like these. */}
      <dl className="grid grid-cols-1 divide-y divide-line rounded-xl border border-line bg-background/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Exam</dt>
          <dd className="mt-1 font-display text-lg font-semibold">{getExamCountdown(group.exam_date)}</dd>
          {group.exam_date && <dd className="text-sm text-muted">{formatExamDate(group.exam_date)}</dd>}
        </div>
        <div className="p-4">
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Members</dt>
          {/* the count comes from the server. the members list can be shorter, because it hides suspended accounts. */}
          <dd className="mt-1 font-display text-lg font-semibold">
            {group.member_count} of {group.max_size}
          </dd>
        </div>
        <div className="p-4">
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Seats left</dt>
          <dd className="mt-1 font-display text-lg font-semibold">{group.seats_left}</dd>
        </div>
      </dl>

      {/* the meeting place matters only for a group that meets in person. */}
      {group.mode === "in_person" && group.location && (
        <p className="text-sm wrap-break-word text-muted">
          Location: <span className="text-foreground">{group.location}</span>
        </p>
      )}
    </div>
  );
}
