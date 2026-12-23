// "use client" must be the very first line. this card runs in the browser,
// because it asks the api for the members with the login cookie of the browser.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// borrows the shared states, so loading, empty, and errors look the same as everywhere else.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the one shared api client.
import { api } from "@/lib/api";
// borrows the helpers that read the message and the status code of a failed request.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the helper that makes the letters of a name circle.
import { getInitials } from "@/lib/initials";
// borrows the shape of one member. "import type" loads no running code.
import type { GroupMember } from "@/types/group";

// the four situations of the list. only one can be true at a time.
type MembersState =
  | { status: "loading" }
  | { status: "ready"; members: GroupMember[] }
  | { status: "lost-access" }
  | { status: "error"; message: string };

// the props: which group, and a way to load the whole page again.
type MembersListProps = {
  groupId: number;
  onReloadGroup: () => void;
};

/**
 * loads and shows the members of one group. it is used only for a member,
 * so a non-member never even sends this request.
 */
function MembersList({ groupId, onReloadGroup }: MembersListProps) {
  // the current situation of the list. it starts as loading.
  const [state, setState] = useState<MembersState>({ status: "loading" });
  // a number that grows on "Try again". a change makes the effect below run again.
  const [attempt, setAttempt] = useState(0);

  // asks the api after the first draw, and again when the group or the attempt changes.
  useEffect(() => {
    // turns true when the card leaves the screen, so a late reply is ignored.
    let ignore = false;

    api
      .get<{ data: GroupMember[] }>(`/groups/${groupId}/members`)
      .then((response) => {
        if (!ignore) setState({ status: "ready", members: response.data.data });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        // safety: 404 here means the person is not a member any more (left or removed).
        if (getErrorStatus(error) === 404) {
          setState({ status: "lost-access" });
          return;
        }
        setState({ status: "error", message: getErrorMessage(error) });
      });

    // react runs this before the next run of the effect, and when the card is removed.
    return () => {
      ignore = true;
    };
  }, [groupId, attempt]);

  if (state.status === "loading") {
    return <LoadingState label="Loading members..." />;
  }

  if (state.status === "lost-access") {
    return (
      <ErrorState
        title="Members only"
        message="You can no longer see the members of this group."
        onRetry={onReloadGroup}
      />
    );
  }

  if (state.status === "error") {
    return (
      <ErrorState
        title="Could not load the members"
        message={state.message}
        onRetry={() => {
          // shows the spinner again, then asks the api once more.
          setState({ status: "loading" });
          setAttempt((value) => value + 1);
        }}
      />
    );
  }

  // a group with people inside always has a leader, so this is only a safety net.
  if (state.members.length === 0) {
    return <EmptyState title="No members to show" message="Please check again later." />;
  }

  return (
    <ul className="flex flex-col divide-y divide-line">
      {state.members.map((member) => {
        // joins the department and the year, and leaves out whichever is missing.
        const details = [member.department, member.academic_year ? `Year ${member.academic_year}` : null]
          .filter(Boolean)
          .join(" · ");

        return (
          // "key" tells react which row is which.
          <li key={member.user_id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            {/* the letter avatar. Array.from keeps a letter made of two code units in one piece.
                it is only decoration, because the full name is written next to it. */}
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary-strong to-electric font-display font-bold text-white"
            >
            {getInitials(member.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold wrap-break-word">{member.name}</p>
              {details && <p className="text-xs wrap-break-word text-muted">{details}</p>}
            </div>
            {member.role === "leader" && (
              <span className="shrink-0 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                Leader
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// the props of the card: the list props, plus whether the viewer is a member.
type GroupMembersCardProps = MembersListProps & {
  isMember: boolean;
};

/**
 * the members card. a member sees the list. a non-member sees one short note.
 */
export function GroupMembersCard({ isMember, groupId, onReloadGroup }: GroupMembersCardProps) {
  return (
    <section aria-labelledby="members-title" className="flex flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-6">
      <h2 id="members-title" className="font-display text-lg font-semibold">
        Members
      </h2>
      {/* safety: this only chooses what to show. the server refuses a non-member by itself. */}
      {isMember ? (
        <MembersList groupId={groupId} onReloadGroup={onReloadGroup} />
      ) : (
        <p className="text-sm text-muted">Only members can see this list.</p>
      )}
    </section>
  );
}
