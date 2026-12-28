// ReactNode is the type for "anything react can draw".
import type { ReactNode } from "react";
// borrows the row of member circles.
import { MemberAvatars } from "@/components/groups/member-avatars";
// borrows the "report" button and its popup.
import { ReportButton } from "@/components/reports/report-button";
// borrows the helpers that write the exam date and the days left.
import { formatExamDate, getExamCountdown } from "@/lib/exam-date";
// borrows the shape of a group. "import type" loads no running code.
import type { GroupDetails } from "@/types/group";

// the classes shared by every small rounded label (chip).
const CHIP = "rounded-full border px-3 py-1 text-xs";

// writes the day a group was made in bangladesh time, for example "22 December 2026".
const CREATED_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "long",
  year: "numeric",
});

// the look of one fact box on the right side.
const FACT_BOX = "rounded-xl border border-line bg-background/60 p-4";

// the note under the title for a group that is not active any more.
const STATUS_NOTES = {
  closed: "This group is closed. It does not take new join requests.",
  archived: "This group is archived. It is kept for history only.",
} as const;

// the props of the card: the group to show, and an optional button for the bottom of the card.
type GroupHeaderCardProps = {
  group: GroupDetails;
  action?: ReactNode;
};

/**
 * the top card of the group page. it answers the first question of a student:
 * "is this group for me?" with the subject, the exam date, and the member count.
 * safety: all text comes from other people. react shows it as plain text, so it never runs as code.
 */
export function GroupHeaderCard({ group, action }: GroupHeaderCardProps) {
  // true when no seat is left.
  const isFull = group.seats_left <= 0;

  return (
    <div className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-6 shadow-glow sm:p-8">
      {/* two columns from 1024px: the words on the left, the facts on the right. one column below that. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="flex min-w-0 flex-col gap-4">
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

          {/* the title and the topic. */}
          <div className="flex min-w-0 flex-col gap-2">
            {/* break-words cuts a very long word, so it never sticks out of a phone screen. */}
            <h1 className="font-display text-3xl font-bold tracking-tight wrap-break-word sm:text-4xl">{group.title}</h1>
            {group.topic && <p className="text-lg wrap-break-word text-muted">{group.topic}</p>}
            {group.status !== "active" && <p className="text-sm text-muted">{STATUS_NOTES[group.status]}</p>}
          </div>

          {/* who leads. the viewer's role is written in the same line, so nothing is said twice. */}
          <p className="text-sm wrap-break-word text-muted">
            Led by <span className="font-semibold text-foreground">{group.leader.name}</span>
            {/* for the leader, "(you)" is enough. */}
            {group.my_role === "leader" && <span className="font-semibold text-accent"> (you)</span>}
            {group.my_role === "member" && <span className="font-semibold text-accent"> · You&apos;re a member</span>}
          </p>

          {/* the meeting place matters only for a group that meets in person. */}
          {group.mode === "in_person" && group.location && (
            <p className="text-sm wrap-break-word text-muted">
              Location: <span className="text-foreground">{group.location}</span>
            </p>
          )}
        </div>

        {/* the facts. "dl" is a list of name and value pairs. "self-start" keeps the boxes at their own height. */}
        <dl className="flex flex-col gap-3 self-start">
          <div className={FACT_BOX}>
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Exam</dt>
            <dd className="mt-1 font-display text-2xl font-bold text-accent">{getExamCountdown(group.exam_date)}</dd>
            {group.exam_date && <dd className="text-sm text-muted">{formatExamDate(group.exam_date)}</dd>}
          </div>
          <div className={FACT_BOX}>
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Members</dt>
            {/* the count comes from the server. the members list can be shorter, because it hides suspended accounts. */}
            <dd className="mt-1 font-display text-2xl font-bold">
              {group.member_count} of {group.max_size}
              {isFull && " (Full)"}
            </dd>
            {/* safety: only members get the circles. */}
            {group.my_role !== null && (
              <dd>
                {/* a new "key" loads the circles again after a change of the count or of the leader. */}
                <MemberAvatars key={`${group.member_count}-${group.leader.id}`} groupId={group.id} />
              </dd>
            )}
          </div>
        </dl>
      </div>

      {/* the bottom line: the age of the group, and the button. on a phone the button takes the full width. */}
      <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted">Created {CREATED_FORMAT.format(new Date(group.created_at))}</p>
          {/* the leader owns the group, so the button draws nothing for the leader. */}
          <ReportButton targetType="group" targetId={group.id} ownerId={group.leader.id} label="Report group" />
        </div>
        {action}
      </div>
    </div>
  );
}