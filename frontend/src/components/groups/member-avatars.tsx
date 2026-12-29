// "use client" must be the very first line. this part runs in the browser, because it calls the api.
"use client";

// borrows the small label of the project.
import { Tooltip } from "@/components/ui/tooltip";
// useEffect runs code after a draw. useState remembers the loaded list.
import { useEffect, useState } from "react";
// borrows the one shared api client.
import { api } from "@/lib/api";
// borrows the circle of a person: the photo, or colored letters.
import { PersonAvatar } from "@/components/profile/person-avatar";
// borrows the shape of one member.
import type { GroupMember } from "@/types/group";

// how many circles are drawn before the rest become "+N".
const MAX_SHOWN = 5;
// how many names the label of the "+N" circle lists, before it only counts the rest.
const MAX_NAMES = 10;
// the look of one circle. the ring in the card color separates circles that overlap.
const CIRCLE = "h-9 w-9 rounded-full text-xs ring-2 ring-surface";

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
  const hiddenPeople = members.slice(MAX_SHOWN).map((member) => member.name);
  const rest = hiddenPeople.length - MAX_NAMES;
  // one name on each line, then "and 15 more" when the list is longer.
  const hiddenNames = [...hiddenPeople.slice(0, MAX_NAMES), ...(rest > 0 ? [`and ${rest} more`] : [])].join("\n");

  return (
    // the circles sit side by side with a small overlap.
    <ul aria-label="Group members" className="mt-3 flex -space-x-1">
      {members.slice(0, MAX_SHOWN).map((member) => (
        <li key={member.user_id}>
          {/* the label shows the full name when the mouse rests on the circle. */}
          <Tooltip label={member.name} className="flex">
            <PersonAvatar userId={member.user_id} name={member.name} className={CIRCLE} />
          </Tooltip>
          {/* screen readers hear the full name in place of two letters. */}
          <span className="sr-only">{member.name}</span>
        </li>
      ))}
      {hidden > 0 && (
        <li>
          {/* the "+" circle names everybody who has no circle of their own, one on each line. */}
          <Tooltip label={hiddenNames} className="flex">
            {/* "tabIndex" lets the keyboard, or a tap on a phone, reach the circle. */}
            <span tabIndex={0} className={`${CIRCLE} flex cursor-default items-center justify-center bg-surface-raised font-bold text-muted`}>
              <span aria-hidden="true">+{hidden}</span>
              <span className="sr-only">more members: {hiddenNames}</span>
            </span>
          </Tooltip>
        </li>
      )}
    </ul>
  );
}