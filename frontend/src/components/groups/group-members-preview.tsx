// "use client" must be the very first line. the photo of the leader is downloaded in the browser.
"use client";

// this file draws what a person who is not a member sees in the members card.

// borrows the name that opens a profile and shows a small card on hover.
import { StudentNameWithCard } from "@/components/admin/user-hover-card";
// borrows the icons of the study hub.
import { HubIcon } from "@/components/dashboard/hub-look";
// borrows the shared round avatar, so a person has the same color on every page.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the hook that downloads a private photo. it gives null when there is none.
import { usePhoto } from "@/hooks/use-photo";
// borrows the shape of a group. "import type" loads no running code.
import type { GroupDetails } from "@/types/group";

// how many blank circles stand for the hidden members, at most.
const MAX_CIRCLES = 5;

/**
 * shows the seats, the leader, and how many more members there are.
 * safety: it uses only facts that every logged-in person may see. no member list is asked for.
 */
export function GroupMembersPreview({ group }: { group: GroupDetails }) {
  // safety: the server checks the login cookie before it gives any photo.
  const leaderPhoto = usePhoto(`/api/v1/users/${group.leader.id}/avatar`);
  // everyone except the leader.
  const others = Math.max(0, group.member_count - 1);
  const seatsLeft = Math.max(0, group.seats_left);

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div>
        {/* one small block for each seat. the words below say the same, so screen readers skip the blocks. */}
        <div aria-hidden="true" className="grid grid-cols-10 gap-1.5">
          {Array.from({ length: group.max_size }, (_, index) => (
            <span
              key={index}
              // a taken seat is filled, a free seat has a broken line around it.
              className={`h-5 rounded-[3px] ${index < group.member_count ? "bg-linear-to-br from-primary to-primary-strong" : "border border-dashed border-emerald-400"}`}
            />
          ))}
        </div>
        <p className="mt-2.5 flex justify-between gap-3 text-xs">
          <span className="text-muted">
            {group.member_count} {group.member_count === 1 ? "seat" : "seats"} taken
          </span>
          <span className={`font-bold ${seatsLeft === 0 ? "text-amber-400" : "text-emerald-400"}`}>
            {seatsLeft === 0 ? "No seat left" : `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left`}
          </span>
        </p>
      </div>

      {/* the leader of the group. */}
      <div className="flex items-center gap-3 rounded-lg border border-line bg-background/60 p-3">
        <UserAvatar userId={group.leader.id} name={group.leader.name} src={leaderPhoto} className="h-9 w-9 text-xs" />
        <div className="min-w-0 flex-1">
          <p className="text-sm wrap-break-word">
            {/* a name is never underlined. */}
            <StudentNameWithCard id={group.leader.id} name={group.leader.name} className="font-semibold hover:text-accent" onClick={() => {}} />
          </p>
          <p className="text-xs text-muted">Group leader</p>
        </div>
        <span className="rounded-md border border-amber-400/45 bg-amber-400/10 px-2.5 py-1 text-xs font-semibold text-amber-400">Leader</span>
      </div>

      {/* the other members stay hidden. "mt-auto" keeps this line at the bottom of the card. */}
      <div className="mt-auto flex items-center gap-3">
        {/* the circles stand for hidden people. the last circle holds the lock. */}
        {/* "aria-hidden" tells screen readers to skip the drawing, because the words say the same. */}
        <div aria-hidden="true" className="flex shrink-0 -space-x-2.5">
          {/* one place is kept for the lock, so there is one blank circle less than the limit. */}
          {Array.from({ length: Math.min(others, MAX_CIRCLES - 1) }, (_, index) => (
            <span key={index} className="h-8 w-8 rounded-full border-2 border-surface bg-line" />
          ))}
          {/* "relative" draws the lock circle on top of the blank circle beside it. */}
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-linear-to-br from-primary-strong to-electric text-white">
            <HubIcon name="lock" className="h-4 w-4" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          {others > 0 && (
            <p className="text-sm font-semibold">
              {others} more {others === 1 ? "member" : "members"}
            </p>
          )}
          <p className="text-xs text-muted">Only members can see who they are.</p>
        </div>
      </div>
    </div>
  );
}
