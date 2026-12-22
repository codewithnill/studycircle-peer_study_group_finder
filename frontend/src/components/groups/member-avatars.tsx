// "use client" must be the very first line. this part runs in the browser, because it calls the api.
"use client";

// useEffect runs code after a draw. useState remembers the loaded list.
import { useEffect, useState } from "react";
// borrows the one shared api client.
import { api } from "@/lib/api";
// borrows the helper that makes the letters of a name circle.
import { getInitials } from "@/lib/initials";
// borrows the shape of one member.
import type { GroupMember } from "@/types/group";

// how many circles are drawn before the rest become "+N".
const MAX_SHOWN = 5;
// the look of one circle. the ring in the card color separates circles that overlap.
const CIRCLE = "flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ring-2 ring-surface";

/**
 * a row of small circles that shows who is in the group.
 * safety: only members may draw this, and the server refuses the list to everyone else.
 */
export function MemberAvatars({ groupId }: { groupId: number }) {
  // the loaded members. it starts empty.
  const [members, setMembers] = useState<GroupMember[]>([]);

  // asks the api for the members after the first draw.
  useEffect(() => {
    // turns true when the card is gone, so a late reply is ignored.
    let ignore = false;
    api
      .get<{ data: GroupMember[] }>(`/groups/${groupId}/members`)
      .then((response) => {
        if (!ignore) setMembers(response.data.data);
      })
      // the circles are only decoration, so a failure simply shows none.
      // the members card below shows its own error.
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [groupId]);

  // nothing to draw yet.
  if (members.length === 0) return null;

  // the number of members that do not get a circle.
  const hidden = members.length - MAX_SHOWN;

  return (
    // the circles sit side by side with a small overlap.
    <ul aria-label="Group members" className="mt-3 flex -space-x-1">
      {members.slice(0, MAX_SHOWN).map((member) => (
        <li
          key={member.user_id}
          // "title" shows the full name when the mouse rests on the circle.
          title={member.name}
          className={`${CIRCLE} bg-linear-to-br from-primary-strong to-electric text-white`}
        >
          <span aria-hidden="true">{getInitials(member.name)}</span>
          {/* screen readers hear the full name in place of two letters. */}
          <span className="sr-only">{member.name}</span>
        </li>
      ))}
      {hidden > 0 && <li className={`${CIRCLE} bg-surface-raised text-muted`}>+{hidden}</li>}
    </ul>
  );
}