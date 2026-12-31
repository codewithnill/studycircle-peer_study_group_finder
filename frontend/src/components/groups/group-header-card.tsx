// "use client" must be the very first line. the photo of the leader is downloaded in the browser.
"use client";

// ReactNode is the type for "anything react can draw".
import type { ReactNode } from "react";
// borrows the name that opens a profile and shows a small card on hover.
import { StudentNameWithCard } from "@/components/admin/user-hover-card";
// borrows the colors, labels, and icons of the study hub.
import { HubIcon, STAT_COLORS, Tag, tint } from "@/components/dashboard/hub-look";
// borrows the button that copies the address of the group.
import { CopyLinkButton } from "@/components/groups/copy-link-button";
// borrows the row of member circles.
import { MemberAvatars } from "@/components/groups/member-avatars";
// borrows the shared round avatar, so a person has the same color on every page.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the "report" button and its popup.
import { ReportButton } from "@/components/reports/report-button";
// borrows the hook that downloads a private photo. it gives null when there is none.
import { usePhoto } from "@/hooks/use-photo";
// borrows the list of avatar colors, so a subject square uses the same set.
import { AVATAR_GRADIENTS } from "@/lib/avatar";
// borrows the helpers that write the exam date and the days left.
import { formatExamDate, getExamCountdown } from "@/lib/exam-date";
// borrows the shape of a group. "import type" loads no running code.
import type { GroupDetails } from "@/types/group";

// the note under the title for a group that is not active any more.
const STATUS_NOTES = {
  closed: "This group is closed. It does not take new join requests.",
  archived: "This group is archived. It is kept for history only.",
} as const;

// the two letters of a subject, for example "TH" for "Thermodynamics".
function subjectLetters(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length > 1) return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
  return words[0].slice(0, 2).toUpperCase();
}

// the short words in the brackets after the exam date, for example "in 74 days".
function examWords(examDate: string): string {
  const countdown = getExamCountdown(examDate);
  return countdown.endsWith(" days left") ? `in ${countdown.replace(" left", "")}` : countdown.toLowerCase();
}

// the props of the card: the group to show, an optional button for the top right corner,
// and optional buttons of the leader for the right end of the lower strip.
type GroupHeaderCardProps = {
  group: GroupDetails;
  action?: ReactNode;
  manage?: ReactNode;
};

/**
 * the top card of the group page. it answers the first question of a student:
 * "is this group for me?" with the subject, the topic, the leader, the exam date, and the member count.
 * safety: all text comes from other people. react shows it as plain text, so it never runs as code.
 */
export function GroupHeaderCard({ group, action, manage }: GroupHeaderCardProps) {
  // true when no seat is left.
  const isFull = group.seats_left <= 0;
  const isOnline = group.mode === "online";
  // online is always cyan and in person is always violet (design system, part 5).
  const color = isOnline ? STAT_COLORS.cyan : STAT_COLORS.violet;
  // each level has its own color. an unknown level name gets blue.
  const levelColor =
    group.level?.name === "Beginner" ? STAT_COLORS.green : group.level?.name === "Advanced" ? STAT_COLORS.pink : STAT_COLORS.blue;
  // safety: the server checks the login cookie before it gives any photo.
  const leaderPhoto = usePhoto(`/api/v1/users/${group.leader.id}/avatar`);

  return (
    // no "overflow-hidden" here, so the names shown over the member circles are never cut off.
    <div style={tint(color)} className="relative rounded-2xl border border-line bg-surface shadow-[0_18px_40px_-22px_rgba(var(--c),0.75)]">
      {/* the color line on top. it is decoration only. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
        {/* the outer part is cut to the round corners, so the line follows them. */}
        <span className="block h-1 bg-linear-to-r from-primary to-accent" />
      </span>

      {/* the upper part: the words on the left, the buttons on the right. one column on a phone. */}
      <div className="flex flex-col gap-6 px-5 py-8 sm:px-9 sm:py-11 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:gap-5">
          {/* the letters of the subject. the name of the subject is written beside it. */}
          <span
            aria-hidden="true"
            className={`flex h-19 w-19 shrink-0 items-center justify-center rounded-lg bg-linear-to-br font-display text-2xl font-bold text-white ${AVATAR_GRADIENTS[group.subject.id % AVATAR_GRADIENTS.length]}`}
          >
            {subjectLetters(group.subject.name)}
          </span>
          <div className="flex min-w-0 flex-col gap-3">
            {/* break-words cuts a very long word, so it never sticks out of a phone screen. */}
            <h1 className="font-display text-3xl font-bold tracking-tight wrap-break-word sm:text-4xl">{group.title}</h1>
            <dl className="flex flex-wrap gap-x-7 gap-y-1 text-sm">
              <div className="flex min-w-0 gap-1.5">
                <dt className="text-muted">Subject:</dt>
                <dd className="min-w-0 font-semibold wrap-break-word">{group.subject.name}</dd>
              </div>
              {group.topic && (
                <div className="flex min-w-0 gap-1.5">
                  <dt className="text-muted">Topic:</dt>
                  <dd className="min-w-0 font-semibold wrap-break-word">{group.topic}</dd>
                </div>
              )}
            </dl>
            {/* the labels. a list is used, so screen readers can tell how many there are. */}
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
              {group.status !== "active" && (
                <li>
                  <Tag color={STAT_COLORS.pink}>{group.status === "closed" ? "Closed" : "Archived"}</Tag>
                </li>
              )}
            </ul>
            {group.status !== "active" && <p className="text-sm text-muted">{STATUS_NOTES[group.status]}</p>}
          </div>
        </div>
        {/* the copy button first, then the button of the page (join, or chat). */}
        <div className="flex shrink-0 flex-wrap items-start gap-3 lg:justify-end">
          <CopyLinkButton groupId={group.id} />
          {action}
        </div>
      </div>

      {/* the lower strip: who leads, the exam, the member count, and the report button. */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-b-2xl border-t border-line bg-background/60 px-5 py-5 text-sm text-muted sm:px-9">
        <div className="flex min-w-0 items-center gap-2.5">
          <UserAvatar userId={group.leader.id} name={group.leader.name} src={leaderPhoto} className="h-9 w-9 text-xs" />
          <p className="min-w-0 wrap-break-word">
            Led by{" "}
            {/* a name is never underlined. nothing else needs to happen on a click, so "onClick" is empty. */}
            <StudentNameWithCard id={group.leader.id} name={group.leader.name} className="font-semibold text-foreground hover:text-accent" onClick={() => {}} />
            {/* for the leader, "(you)" is enough. */}
            {group.my_role === "leader" && <span className="font-semibold text-accent"> (you)</span>}
            {group.my_role === "member" && <span className="font-semibold text-accent"> · You&apos;re a member</span>}
          </p>
        </div>
        <p className="flex items-center gap-2">
          <span className="text-amber-400"><HubIcon name="flag" /></span>
          {group.exam_date ? (
            <span>
              Exam on <span className="font-semibold text-foreground">{formatExamDate(group.exam_date)}</span>{" "}
              <span className="font-semibold text-amber-400">({examWords(group.exam_date)})</span>
            </span>
          ) : (
            "No exam date"
          )}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex items-center gap-2">
            <span className="text-emerald-400"><HubIcon name="users" /></span>
            <span>
              <span className="font-semibold text-foreground">
                {group.member_count} of {group.max_size}
              </span>{" "}
              members
            </span>
          </p>
          {/* safety: only members get the circles. the leader of an open or closed group does not get them here,
              so the leader's buttons fit in the same row. the members card below shows the same people. */}
          {group.my_role !== null && !(group.my_role === "leader" && group.status !== "archived") && (
            <div className="*:mt-0">
              {/* a new "key" loads the circles again after a change of the count or of the leader. */}
              <MemberAvatars key={`${group.member_count}-${group.leader.id}`} groupId={group.id} />
            </div>
          )}
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          {/* the close, archive, or reopen buttons. only the page of the leader hands them in. */}
          {manage}
          {/* the leader owns the group, so the button draws nothing for the leader. */}
          <ReportButton targetType="group" targetId={group.id} ownerId={group.leader.id} label="Report group" />
        </div>
      </div>
    </div>
  );
}
