// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { type KeyboardEvent, useEffect, useEffectEvent, useState } from "react";
// Link moves between pages without loading the whole app again.
import Link from "next/link";
// useRouter changes the address from code. useSearchParams reads the "?chat=open" and "?tab=" parts of it.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the chat side panel, and the type that says why the chat closed.
import { ChatDrawer } from "@/components/groups/chat-drawer";
// borrows the values of the chat window that the header's chat list opens.
import { useChatDock } from "@/components/messages/chat-dock-context";
// borrows the name of the "left a group from the chat list" event.
import { GROUP_LEFT_EVENT } from "@/lib/inbox";
import type { ChatLostReason } from "@/hooks/use-group-chat";
// borrows the "Files" tab, where members share study files.
import { GroupFiles } from "@/components/files/group-files";
// borrows the "Posts" tab: the notice board of the group.
import { GroupPosts } from "@/components/posts/group-posts";
// borrows the "Sessions" tab: the planned study times of the group.
import { GroupSessions } from "@/components/sessions/group-sessions";
// borrows the top card, the "about" card, and the members card of this page.
import { GroupAboutCard } from "@/components/groups/group-about-card";
import { GroupHeaderCard } from "@/components/groups/group-header-card";
// borrows the leader's close, archive, and reopen buttons.
import { GroupStatusButtons } from "@/components/groups/group-status-buttons";
import { GroupMembersCard } from "@/components/groups/group-members-card";
// borrows the panel where the leader answers join requests.
import { GroupRequests } from "@/components/join-requests/group-requests";
// borrows the join button and the message card, for a person who is not a member.
import { JoinAction } from "@/components/join-requests/join-action";
import { JoinCard } from "@/components/join-requests/join-card";
// borrows the shared button look and the chat picture.
import { buttonStyles } from "@/components/ui/button-styles";
import { ChatIcon, PencilIcon, SearchIcon } from "@/components/ui/icons";
// borrows the shared states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the list logic of the leader.
import { useGroupRequests } from "@/hooks/use-group-requests";
// borrows the join request logic, and the hook that notices a return to this tab.
import { useJoinRequest } from "@/hooks/use-join-request";
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the one shared api client, and the error helpers.
import { api } from "@/lib/api";
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the shape of a group. "import type" loads no running code.
import type { GroupDetails, GroupMember } from "@/types/group";

// the four situations of the page.
type GroupState =
  | { status: "loading" }
  | { status: "ready"; group: GroupDetails }
  | { status: "not-found" }
  | { status: "error"; message: string };

// a group id is a whole number with no leading zero.
const GROUP_ID_PATTERN = /^[1-9][0-9]*$/;

// the page column, shared by every state, so nothing jumps sideways.
const COLUMN = "mx-auto w-full max-w-6xl px-4 py-10 sm:px-6";

// the tabs of this page. members get "posts", "sessions" and "files", and only the leader gets "requests".
type Tab = "overview" | "posts" | "sessions" | "files" | "requests";

// the look of one tab button, and the extra look of the open and closed ones.
const TAB_BASE = "-mb-px flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 sm:px-4 py-2.5 font-display text-sm font-semibold";
const TAB_ON = "border-accent";
const TAB_OFF = "border-transparent text-muted hover:text-foreground";

// the props: the id text taken from the address.
type GroupViewProps = {
  groupId: string;
};

/**
 * the whole group page. it loads the group, then shows the cards, the tabs, and the chat panel.
 */
export function GroupView({ groupId }: GroupViewProps) {
  // safety: the address can hold any text. only digits are ever placed into an api path.
  const isValidId = GROUP_ID_PATTERN.test(groupId);
  // the current situation. a bad id is "not found" at once, with no request.
  const [state, setState] = useState<GroupState>(isValidId ? { status: "loading" } : { status: "not-found" });
  // a number that grows on each reload, so the effect below runs again.
  const [attempt, setAttempt] = useState(0);
  // why the chat was closed for this person, or null while everything is fine.
  const [lostReason, setLostReason] = useState<ChatLostReason | null>(null);
  const router = useRouter();
  // the chat opened from the chat list in the header, if there is one.
  const { dockGroupId, closeChat: closeDockChat } = useChatDock();
  // the part of the address after "?".
  const searchParams = useSearchParams();
  // "chat is open" is kept in the address, so a reload keeps the chat open.
  const wantsChat = searchParams.get("chat") === "open";
  // the open tab is kept in the address too.
  const wantedTab = searchParams.get("tab");
  // true after the files tab found that this person is not a member any more.
  const [lostFiles, setLostFiles] = useState(false);
  // true after the posts tab found that this person is not a member any more.
  const [lostPosts, setLostPosts] = useState(false);
  // true after the sessions tab found that this person is not a member any more.
  const [lostSessions, setLostSessions] = useState(false);
  // which list of the sessions tab is open. it is kept in the address, so a reload keeps it.
  const sessionWhen = searchParams.get("when") === "past" ? "past" : "upcoming";

  // the person left this group from the chat list, so the page is loaded again quietly.
  useEffect(() => {
    function handleLeft(event: Event) {
      if ((event as CustomEvent<number>).detail === Number(groupId)) setAttempt((value) => value + 1);
    }
    window.addEventListener(GROUP_LEFT_EVENT, handleLeft);
    return () => window.removeEventListener(GROUP_LEFT_EVENT, handleLeft);
  }, [groupId]);

  // only one chat window is shown at a time. this runs when a chat is picked from the list.
  const followDock = useEffectEvent((pickedId: number) => {
    if (state.status !== "ready") return;
    const params = new URLSearchParams(searchParams.toString());
    // the chat of this page's group: the page shows it itself.
    if (pickedId === state.group.id && state.group.my_role !== null) {
      closeDockChat();
      params.set("chat", "open");
    } else if (params.has("chat")) {
      // another group: the chat of this page closes, and the picked one takes its place.
      params.delete("chat");
    } else {
      return;
    }
    const query = params.toString();
    router.replace(query ? `/groups/${state.group.id}?${query}` : `/groups/${state.group.id}`, { scroll: false });
  });
  useEffect(() => {
    if (dockGroupId !== null) followDock(dockGroupId);
  }, [dockGroupId]);

  // asks the api for the group.
  useEffect(() => {
    if (!isValidId) return;
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;

    api
      .get<{ data: GroupDetails }>(`/groups/${groupId}`)
      .then((response) => {
        if (!ignore) setState({ status: "ready", group: response.data.data });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        // 404 covers an unknown, removed, or deleted group, and an archived group of other people.
        if (getErrorStatus(error) === 404) {
          setState({ status: "not-found" });
          return;
        }
        // a failed quiet reload keeps the page already on screen.
        setState((current) =>
          current.status === "ready" ? current : { status: "error", message: getErrorMessage(error) },
        );
      });

    return () => {
      ignore = true;
    };
  }, [groupId, isValidId, attempt]);

  // shows the spinner again and asks the api once more.
  function reload() {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  /**
   * runs when the chat says this person has lost access. the chat closes at once,
   * then the group is loaded again quietly, so the role and the counts are right.
   */
  function handleChatLost(reason: ChatLostReason) {
    setLostReason(reason);
    // safety: the role is cleared first, so the chat is gone even when the reload below fails.
    setState((current) =>
      current.status === "ready" ? { status: "ready", group: { ...current.group, my_role: null } } : current,
    );
    // no spinner here, so the explanation stays on screen.
    setAttempt((value) => value + 1);
  }

  // loads the group again without the spinner.
  function refreshGroup() {
    setAttempt((value) => value + 1);
  }

  // runs when the files tab is refused. the tab closes at once, then the group is loaded again.
  function handleFilesLost() {
    setLostFiles(true);
    // safety: the role is cleared first, so no file stays on screen even when the reload fails.
    setState((current) =>
      current.status === "ready" ? { status: "ready", group: { ...current.group, my_role: null } } : current,
    );
    refreshGroup();
  }

  // runs when the posts tab is refused. the tab closes at once, then the group is loaded again.
  function handlePostsLost() {
    setLostPosts(true);
    // safety: the role is cleared first, so no post stays on screen even when the reload fails.
    setState((current) =>
      current.status === "ready" ? { status: "ready", group: { ...current.group, my_role: null } } : current,
    );
    refreshGroup();
  }

  // runs after the leader closed, archived, or reopened the group.
  function handleStatusChanged(changed: GroupDetails) {
    // the server already sent the changed group, so it is shown at once.
    setState({ status: "ready", group: changed });
    refreshGroup();
    // closing and archiving reject the waiting requests, so their list is loaded again.
    requests.refresh();
  }

  // shows the new switch value at once, then checks with the server.
  function handlePostSwitch(value: boolean) {
    setState((current) =>
      current.status === "ready" ? { status: "ready", group: { ...current.group, members_can_post: value } } : current,
    );
    refreshGroup();
  }

  // updates the counts at once after the leader removed a member, then checks with the server.
  // runs when the sessions tab is refused. the tab closes at once, then the group is loaded again.
  function handleSessionsLost() {
    setLostSessions(true);
    setState((current) =>
      current.status === "ready" ? { status: "ready", group: { ...current.group, my_role: null } } : current,
    );
    refreshGroup();
  }

  function handleMemberRemoved() {
    setState((current) =>
      current.status === "ready"
        ? {
            status: "ready",
            group: {
              ...current.group,
              member_count: current.group.member_count - 1,
              seats_left: current.group.seats_left + 1,
            },
          }
        : current,
    );
    refreshGroup();
  }

  // after a handover the viewer is a normal member, so the leader tabs and buttons go away at once.
  function handleHandedOver(newLeader: GroupMember) {
    setState((current) =>
      current.status === "ready"
        ? {
            status: "ready",
            group: { ...current.group, my_role: "member", leader: { id: newLeader.user_id, name: newLeader.name } },
          }
        : current,
    );
    refreshGroup();
  }

  // a person who left goes to the search page. "replace" keeps the back button from returning to this group.
  function handleLeft() {
    router.replace("/groups");
  }

  // true only for a loaded group where the person is not inside.
  const isOutsider = state.status === "ready" && state.group.my_role === null;
  // hooks must run on every draw, so this stays above the early returns below.
  const join = useJoinRequest(state.status === "ready" && isOutsider ? state.group.id : null, refreshGroup);

  // true only for a loaded group led by this person.
  const isLeader = state.status === "ready" && state.group.my_role === "leader";
  // the waiting requests. for everyone else the id is null, so nothing is asked.
  const requests = useGroupRequests(state.status === "ready" && isLeader ? state.group.id : null, refreshGroup);

  // coming back to the browser tab checks for news.
  useRefreshOnReturn(() => {
    // the leader may have new requests.
    if (isLeader) {
      requests.refresh();
      refreshGroup();
      return;
    }
    // an outsider may have been approved. then the member view shows by itself.
    if (isOutsider) {
      join.refresh();
      refreshGroup();
      return;
    }
    // a member may have become the leader, or may have been removed.
    if (state.status === "ready") refreshGroup();
  });

  if (state.status === "loading") {
    return (
      <div className={COLUMN}>
        <LoadingState label="Loading the group..." />
      </div>
    );
  }

  if (state.status === "not-found") {
    return (
      <div className={COLUMN}>
        {/* the button leads to the search page, where another group can be found. */}
        <EmptyState
          title="This group does not exist"
          message="The address may be wrong, or the group was removed."
          action={{ icon: <SearchIcon className="h-4 w-4" />, label: "Find groups", href: "/groups" }}
        />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className={COLUMN}>
        <ErrorState title="Could not load the group" message={state.message} onRetry={reload} />
      </div>
    );
  }

  // from here on, the group is loaded.
  const { group } = state;
  const isMember = group.my_role !== null;
  // safety: a non-member never sees the chat, even with "?chat=open" typed in the address.
  const isChatOpen = wantsChat && isMember;

  // the tabs this person may see, in the order on screen.
  const tabs: Tab[] = ["overview"];
  if (isMember) tabs.push("posts", "sessions", "files");
  if (isLeader) tabs.push("requests");
  // safety: a tab typed into the address by a person who may not see it still shows the overview.
  const activeTab: Tab = tabs.find((tab) => tab === wantedTab) ?? "overview";

  // changes the address without adding a new step to the Back button, and without scrolling up.
  // the tab and the chat are written together, so changing one does not lose the other.
  function setAddress(tab: Tab, chatOpen: boolean, when: "upcoming" | "past" = sessionWhen) {
    const params = new URLSearchParams();
    // the overview is the normal view, so it is not written into the address.
    if (tab !== "overview") params.set("tab", tab);
    if (chatOpen) params.set("chat", "open");
    // only the sessions tab uses "when", and "upcoming" is the normal view.
    if (tab === "sessions" && when === "past") params.set("when", "past");
    const query = params.toString();
    router.replace(query ? `/groups/${group.id}?${query}` : `/groups/${group.id}`, { scroll: false });
  }

  // opens or closes the chat and keeps the tab.
  function setChatOpen(open: boolean) {
    setAddress(activeTab, open);
  }

  // shows one tab. opening the requests also checks for new ones.
  function openTab(tab: Tab) {
    if (tab === "requests") requests.refresh();
    setAddress(tab, isChatOpen);
  }

  // the left and right arrow keys move between the tabs, as keyboard users expect.
  function handleTabKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (tabs.length < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    // one step to the right or to the left. "%" jumps from one end to the other.
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(tabs.indexOf(activeTab) + step + tabs.length) % tabs.length];
    openTab(next);
    // moves the keyboard focus to the newly opened tab.
    document.getElementById(`tab-${next}`)?.focus();
  }

  return (
    // while the chat is open on a wide screen, the page moves left, so the panel hides nothing.
    <div>
      <div className={`${COLUMN} flex flex-col gap-6`}>
        <GroupHeaderCard
          group={group}
          manage={
            // safety: this only chooses what to show. the server lets only the leader change the status.
            isLeader && <GroupStatusButtons group={group} onChanged={handleStatusChanged} onFailed={refreshGroup} />
          }
          action={
            // members get the chat button. everyone else gets the join controls.
            isMember ? (
              // on a phone the buttons stand under each other, and side by side from 640px.
              <div className="flex flex-col gap-3 sm:flex-row">
                {/* safety: this only chooses what to show. the server lets only the leader save. */}
                {/* an archived group is kept for history only, so it gets no edit button. */}
                {isLeader && group.status !== "archived" && (
                  <Link href={`/groups/${group.id}/edit`} className={buttonStyles({ variant: "outline" })}>
                    <PencilIcon className="h-4 w-4 text-primary" />
                    Edit group
                  </Link>
                )}
                <button type="button" onClick={() => {
                    // a chat opened from the list gives its place to this one.
                    closeDockChat();
                    setChatOpen(!isChatOpen);
                  }}
                  aria-expanded={isChatOpen} className={buttonStyles()}>
                  <ChatIcon />
                  Open chat
                </button>
              </div>
            ) : (
              <JoinAction group={group} join={join} />
            )
          }
        />

        {!isMember && <JoinCard group={group} join={join} />}

        {/* shown after this person lost access while the page was open. */}
        {lostReason && !isMember && (
          <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/5 px-4 py-4 text-sm">
            <p className="font-display text-base font-semibold">The chat is closed for you</p>
            <p className="mt-1 text-muted">
              {lostReason === "removed"
                ? "The group leader removed you from this group. Only members can read and send messages."
                : "You are no longer a member of this group. Only members can read and send messages."}
            </p>
          </div>
        )}

        {/* shown after the files tab found that this person lost access. */}
        {lostFiles && !isMember && (
          <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/5 px-4 py-4 text-sm">
            <p className="font-display text-base font-semibold">The files are closed for you</p>
            <p className="mt-1 text-muted">You are not a member of this group. Only members can see its files.</p>
          </div>
        )}

        {/* shown after the sessions tab found that this person lost access. */}
        {lostSessions && !isMember && (
          <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/5 px-4 py-4 text-sm">
            <p className="font-display text-base font-semibold">The sessions are closed for you</p>
            <p className="mt-1 text-muted">You are not a member of this group. Only members can see its sessions.</p>
          </div>
        )}

        {/* shown after the posts tab found that this person lost access. */}
        {lostPosts && !isMember && (
          <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/5 px-4 py-4 text-sm">
            <p className="font-display text-base font-semibold">The posts are closed for you</p>
            <p className="mt-1 text-muted">You are not a member of this group. Only members can see its posts.</p>
          </div>
        )}

        {/* the tab bar. */}
        <div role="tablist" aria-label="Group sections" onKeyDown={handleTabKeys} className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line">
          <button
            type="button"
            role="tab"
            id="tab-overview"
            aria-selected={activeTab === "overview"}
            aria-controls="panel-overview"
            // only the open tab is reached with the "tab" key. the arrows reach the other one.
            tabIndex={activeTab === "overview" ? 0 : -1}
            onClick={() => openTab("overview")}
            className={`${TAB_BASE} ${activeTab === "overview" ? TAB_ON : TAB_OFF}`}
          >
            Overview
          </button>
          {isMember && (
            <button
              type="button"
              role="tab"
              id="tab-posts"
              aria-selected={activeTab === "posts"}
              aria-controls="panel-posts"
              tabIndex={activeTab === "posts" ? 0 : -1}
              onClick={() => openTab("posts")}
              className={`${TAB_BASE} ${activeTab === "posts" ? TAB_ON : TAB_OFF}`}
            >
              Posts
            </button>
          )}
          {isMember && (
            <button
              type="button"
              role="tab"
              id="tab-sessions"
              aria-selected={activeTab === "sessions"}
              aria-controls="panel-sessions"
              tabIndex={activeTab === "sessions" ? 0 : -1}
              onClick={() => openTab("sessions")}
              className={`${TAB_BASE} ${activeTab === "sessions" ? TAB_ON : TAB_OFF}`}
            >
              Sessions
            </button>
          )}
          {isMember && (
            <button
              type="button"
              role="tab"
              id="tab-files"
              aria-selected={activeTab === "files"}
              aria-controls="panel-files"
              tabIndex={activeTab === "files" ? 0 : -1}
              onClick={() => openTab("files")}
              className={`${TAB_BASE} ${activeTab === "files" ? TAB_ON : TAB_OFF}`}
            >
              Files
            </button>
          )}
          {isLeader && (
            <button
              type="button"
              role="tab"
              id="tab-requests"
              aria-selected={activeTab === "requests"}
              aria-controls="panel-requests"
              tabIndex={activeTab === "requests" ? 0 : -1}
              onClick={() => openTab("requests")}
              className={`${TAB_BASE} ${activeTab === "requests" ? TAB_ON : TAB_OFF}`}
            >
              Requests
              {/* the count of waiting requests. it is hidden when there are none. */}
              {requests.total !== null && requests.total > 0 && (
                <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-xs text-accent">
                  {requests.total}
                </span>
              )}
            </button>
          )}
        </div>

        {/* the content of the "Overview" tab. one column on a phone, and a wide and a narrow column from 768px. */}
        {activeTab === "overview" && (
          <div
            role="tabpanel"
            id="panel-overview"
            aria-labelledby="tab-overview"
            // two thirds for "about" and one third for the members, from 768px. both are the same height.
            className="grid gap-5 md:grid-cols-3"
          >
            <GroupAboutCard group={group} className="md:col-span-2" />

            <GroupMembersCard
              group={group}
              groupId={group.id}
              isMember={group.my_role !== null}
              isLeader={isLeader}
              refreshKey={attempt}
              onReloadGroup={reload}
              onRefreshGroup={refreshGroup}
              onRemoved={handleMemberRemoved}
              onHandedOver={handleHandedOver}
              onLeft={handleLeft}
            />
          </div>
        )}

        {/* the content of the "Posts" tab, for members only. */}
        {activeTab === "posts" && (
          <div role="tabpanel" id="panel-posts" aria-labelledby="tab-posts">
            <GroupPosts
              groupId={group.id}
              isLeader={isLeader}
              isArchived={group.status === "archived"}
              membersCanPost={group.members_can_post}
              onSwitched={handlePostSwitch}
              onLost={handlePostsLost}
              onGroupChanged={refreshGroup}
            />
          </div>
        )}

        {/* the content of the "Sessions" tab, for members only. */}
        {activeTab === "sessions" && (
          <div role="tabpanel" id="panel-sessions" aria-labelledby="tab-sessions">
            <GroupSessions
              // a new "key" loads the list again, because closing or archiving cancels sessions.
              key={group.status}
              groupId={group.id}
              groupMode={group.mode}
              isLeader={isLeader}
              isArchived={group.status === "archived"}
              when={sessionWhen}
              onWhenChange={(when) => setAddress("sessions", isChatOpen, when)}
              onLost={handleSessionsLost}
              onGroupChanged={refreshGroup}
            />
          </div>
        )}

        {/* the content of the "Files" tab, for members only. */}
        {activeTab === "files" && (
          <div role="tabpanel" id="panel-files" aria-labelledby="tab-files">
            <GroupFiles
              groupId={group.id}
              isArchived={group.status === "archived"}
              onLost={handleFilesLost}
              onGroupChanged={refreshGroup}
            />
          </div>
        )}

        {/* the content of the "Requests" tab, for the leader only. */}
        {activeTab === "requests" && (
          <div role="tabpanel" id="panel-requests" aria-labelledby="tab-requests">
            <GroupRequests group={group} controls={requests} onGroupChanged={refreshGroup} />
          </div>
        )}
      </div>

      {/* the panel is drawn only while open, so the live connection opens and closes with it. */}
      {isChatOpen && dockGroupId === null && <ChatDrawer group={group} onClose={() => setChatOpen(false)} onLost={handleChatLost} />}
    </div>
  );
}
