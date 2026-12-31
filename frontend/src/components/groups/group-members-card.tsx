// "use client" must be the very first line. this card runs in the browser,
// because it asks the api for the members with the login cookie of the browser.
"use client";

// useEffect runs code after a draw. useRef points at a part of the page. useState remembers a value between draws.
import { useEffect, useRef, useState } from "react";
// borrows the colors of the study hub.
import { STAT_COLORS } from "@/components/dashboard/hub-look";
// borrows the view of a person who is not a member, and the shared card frame.
import { GroupMembersPreview } from "@/components/groups/group-members-preview";
import { GroupPanel } from "@/components/groups/group-panel";
// borrows one row of the list, and the names of the leader's two actions.
import { type MemberAction, MemberRow } from "@/components/groups/member-row";
// borrows the shared button look and the "are you sure?" box.
import { flatButtonStyles } from "@/components/ui/button-styles";
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the shared states, so loading, empty, and errors look the same as everywhere else.
// borrows the door picture of the "leave group" button.
import { LogoutIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the one shared api client.
import { api } from "@/lib/api";
// borrows the helpers that read the message and the status code of a failed request.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the three member actions and their error words.
import { getMemberActionError, handOverLeadership, leaveGroup, removeMember } from "@/lib/members";
// borrows the shapes of a group and of one member. "import type" loads no running code.
import type { GroupDetails, GroupMember } from "@/types/group";

// the four situations of the list. only one can be true at a time.
type MembersState =
  | { status: "loading" }
  | { status: "ready"; members: GroupMember[] }
  | { status: "lost-access" }
  | { status: "error"; message: string };

// the message line of the card: good news or a problem.
type Notice = { tone: "info" | "error"; text: string } | null;

// the question that is open right now. only one can be open.
type Asking = { type: MemberAction; userId: number } | { type: "leave" } | null;

// the props the page gives to the card.
type MembersActionsProps = {
  groupId: number;
  // true when the viewer leads the group.
  isLeader: boolean;
  // a number that grows on each quiet reload of the group. the list then reloads too.
  refreshKey: number;
  // loads the whole page again, with the spinner.
  onReloadGroup: () => void;
  // loads the group again quietly.
  onRefreshGroup: () => void;
  onRemoved: () => void;
  onHandedOver: (newLeader: GroupMember) => void;
  onLeft: () => void;
};

// the list also needs a way to write into the message line of the card.
type MembersListProps = MembersActionsProps & {
  onNotice: (notice: Notice) => void;
};

/**
 * loads and shows the members of one group, and runs the member actions.
 * it is used only for a member, so a non-member never even sends this request.
 */
function MembersList({
  groupId,
  isLeader,
  refreshKey,
  onReloadGroup,
  onRefreshGroup,
  onRemoved,
  onHandedOver,
  onLeft,
  onNotice,
}: MembersListProps) {
  // the current situation of the list. it starts as loading.
  const [state, setState] = useState<MembersState>({ status: "loading" });
  // a number that grows on "try again". a change makes the effect below run again.
  const [attempt, setAttempt] = useState(0);
  // the row whose two action buttons are showing.
  const [openId, setOpenId] = useState<number | null>(null);
  // the open question.
  const [asking, setAsking] = useState<Asking>(null);
  // true while an action is on its way to the server.
  const [isBusy, setIsBusy] = useState(false);
  // points at the list, to scroll inside it.
  const listRef = useRef<HTMLUListElement>(null);
  // true when not every member fits, so the list needs to scroll.
  const [isLong, setIsLong] = useState(false);

  // checks the fit again whenever the size of the list changes.
  // "ResizeObserver" is a browser tool that reports size changes.
  useEffect(() => {
    const list = listRef.current;
    // there is no list while loading.
    if (!list) return;
    const observer = new ResizeObserver(() => setIsLong(list.scrollHeight > list.clientHeight + 1));
    observer.observe(list);
    // stops watching when the list goes away.
    return () => observer.disconnect();
  }, [state]);

  // an opened row grows. this scrolls it into view, so its buttons are not left hidden below the edge.
  useEffect(() => {
    if (openId === null) return;
    // the pressed three dots button says it is open, so its row is found through it.
    listRef.current?.querySelector('[aria-expanded="true"]')?.closest("li")?.scrollIntoView({ block: "nearest" });
  }, [openId, asking]);

  // asks the api after the first draw, and again when a number in the list below changes.
  useEffect(() => {
    // turns true when a newer run starts, so a late reply is ignored.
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
        // a failed quiet reload keeps the list already on screen.
        setState((current) =>
          current.status === "ready" ? current : { status: "error", message: getErrorMessage(error) },
        );
      });

    // react runs this before the next run of the effect, and when the list is removed.
    return () => {
      ignore = true;
    };
  }, [groupId, attempt, refreshKey]);

  // closes every open row and question.
  function closeAll() {
    setOpenId(null);
    setAsking(null);
  }

  // handles a refused or failed action.
  function showFailure(error: unknown) {
    onNotice({ tone: "error", text: getMemberActionError(error) });
    setIsBusy(false);
    closeAll();
    // these codes mean the screen is old: the role, the person, or the group has changed.
    const status = getErrorStatus(error);
    if (status === 403 || status === 404 || status === 409) {
      setAttempt((value) => value + 1);
      onRefreshGroup();
    }
  }

  // removes a member, or hands over leadership, after the person said yes.
  async function runAction(action: MemberAction, member: GroupMember) {
    setIsBusy(true);
    onNotice(null);
    try {
      if (action === "remove") {
        await removeMember(groupId, member.user_id);
        // takes the row away at once, without waiting for the reload.
        setState((current) =>
          current.status === "ready"
            ? { status: "ready", members: current.members.filter((item) => item.user_id !== member.user_id) }
            : current,
        );
        onNotice({ tone: "info", text: `${member.name} was removed from the group.` });
        onRemoved();
      } else {
        await handOverLeadership(groupId, member.user_id);
        // swaps the two roles at once. the reload then puts the new leader first.
        setState((current) =>
          current.status === "ready"
            ? {
                status: "ready",
                members: current.members.map((item) => ({
                  ...item,
                  role: item.user_id === member.user_id ? "leader" : "member",
                })),
              }
            : current,
        );
        onNotice({ tone: "info", text: `${member.name} is now the leader.` });
        onHandedOver(member);
      }
      setIsBusy(false);
      closeAll();
    } catch (error) {
      showFailure(error);
    }
  }

  // leaves the group after the person said yes.
  async function runLeave() {
    setIsBusy(true);
    onNotice(null);
    try {
      await leaveGroup(groupId);
      // the buttons stay off, because the page is about to change.
      onLeft();
    } catch (error) {
      showFailure(error);
    }
  }

  // opens the leave question, and reloads the list so the named next leader is up to date.
  function askToLeave() {
    onNotice(null);
    setOpenId(null);
    setAsking({ type: "leave" });
    setAttempt((value) => value + 1);
  }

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

  // the server sends the leader first, then the oldest member. so the first normal member is next in line.
  const nextLeader = state.members.find((member) => member.role === "member");

  // the words of the leave question change with the viewer's role.
  let leaveDetail = "You lose access to the chat at once. To come back, you must ask to join again.";
  if (isLeader) {
    leaveDetail = nextLeader
      ? `${nextLeader.name} will become the leader, as the longest-standing member. To choose someone else, cancel and use "Make leader" first.`
      : "No other member can take over, so the group will be archived. Waiting join requests will be rejected.";
  }


  return (
    <div className="flex flex-1 flex-col gap-4">
      <p className="text-xs text-muted">
        {state.members.length} {state.members.length === 1 ? "member" : "members"}
        {isLong && " · scroll to see all"}
      </p>
      {/* from 768px the card is as tall as its neighbor. this box takes all the free height,
          and the list fills it. 15.5rem (about 4 rows) is the smallest height. */}
      <div className="relative md:min-h-62 md:flex-1">
        {/* "absolute" keeps a long list from making the card taller. on a phone the list is at most 4 rows.
            the thin bar uses the line colour of the theme. */}
        <ul
          ref={listRef}
          className="flex max-h-62 flex-col divide-y divide-line overflow-y-auto pr-2 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin] md:absolute md:inset-0 md:max-h-none"
        >
          {state.members.map((member) => (
            // "key" tells react which row is which.
            <MemberRow
              key={member.user_id}
              member={member}
              // safety: this only chooses what to show. the server lets only the leader act.
              canManage={isLeader && member.role === "member"}
              isOpen={openId === member.user_id}
              asking={asking && asking.type !== "leave" && asking.userId === member.user_id ? asking.type : null}
              isBusy={isBusy}
              onToggle={() => {
                // a second press closes the row again. any other open question closes.
                onNotice(null);
                setAsking(null);
                setOpenId(openId === member.user_id ? null : member.user_id);
              }}
              onAsk={(action) => setAsking({ type: action, userId: member.user_id })}
              onCancel={closeAll}
              onConfirm={(action) => runAction(action, member)}
            />
          ))}
        </ul>
      </div>

      {/* leaving sits at the bottom, away from the everyday buttons. */}
      <div className="border-t border-line pt-4">
        {asking?.type === "leave" ? (
          <ConfirmBox
            question="Leave this group?"
            detail={leaveDetail}
            cancelLabel="Stay"
            confirmLabel="Yes, leave"
            busyLabel="Leaving..."
            isBusy={isBusy}
            onCancel={closeAll}
            onConfirm={runLeave}
          />
        ) : (
          <button type="button" onClick={askToLeave} disabled={isBusy} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            {/* the same door picture as "leave group" in the chat menus. */}
            <LogoutIcon className="h-4 w-4 text-danger" />
            Leave group
          </button>
        )}
      </div>
    </div>
  );
}

// the props of the card: the action props, plus whether the viewer is a member.
type GroupMembersCardProps = MembersActionsProps & {
  // the group, for the counts and the leader.
  group: GroupDetails;
  isMember: boolean;
};

/**
 * the members card. a member sees the list. a non-member sees the seats and the leader.
 */
export function GroupMembersCard({ group, isMember, ...listProps }: GroupMembersCardProps) {
  // the message line lives here, so it stays even when the list changes.
  const [notice, setNotice] = useState<Notice>(null);
  // points at the message line.
  const noticeRef = useRef<HTMLParagraphElement>(null);

  // scrolls a new message into view, because the pressed button can be far below it on a phone.
  useEffect(() => {
    noticeRef.current?.scrollIntoView({ block: "nearest" });
  }, [notice]);

  return (
    <GroupPanel
      color={STAT_COLORS.violet}
      icon="users"
      title="Members"
      titleId="members-title"
      aside={
        // the count comes from the server.
        <p className="font-display text-xl font-bold">
          {group.member_count}
          <span className="text-sm text-muted"> / {group.max_size}</span>
        </p>
      }
    >
      {/* safety: this only chooses what to show. the server refuses a non-member by itself. */}
      {isMember ? (
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-6">
          {notice && (
            // "alert" and "status" make a screen reader read the message out.
            <p
              ref={noticeRef}
              role={notice.tone === "error" ? "alert" : "status"}
              className={`rounded-xl border px-4 py-3 text-sm wrap-break-word ${
                notice.tone === "error" ? "border-danger/40 bg-danger/10" : "border-accent/40 bg-accent/10"
              }`}
            >
              {notice.text}
            </p>
          )}
          <MembersList {...listProps} onNotice={setNotice} />
        </div>
      ) : (
        <GroupMembersPreview group={group} />
      )}
    </GroupPanel>
  );
}
