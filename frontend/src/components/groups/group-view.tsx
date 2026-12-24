// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// useRouter changes the address from code. useSearchParams reads the "?chat=open" part of it.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the chat side panel, and the type that says why the chat closed.
import { ChatDrawer } from "@/components/groups/chat-drawer";
import type { ChatLostReason } from "@/hooks/use-group-chat";
// borrows the top card and the members card of this page.
import { GroupHeaderCard } from "@/components/groups/group-header-card";
import { GroupMembersCard } from "@/components/groups/group-members-card";
// borrows the join button and the message card, for a person who is not a member.
import { JoinAction } from "@/components/join-requests/join-action";
import { JoinCard } from "@/components/join-requests/join-card";
// borrows the shared button look and the chat picture.
import { buttonStyles } from "@/components/ui/button-styles";
import { ChatIcon } from "@/components/ui/icons";
// borrows the shared states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the join request logic, and the hook that notices a return to this tab.
import { useJoinRequest } from "@/hooks/use-join-request";
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the one shared api client, and the error helpers.
import { api } from "@/lib/api";
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the shape of a group. "import type" loads no running code.
import type { GroupDetails } from "@/types/group";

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
  // "chat is open" is kept in the address, so a reload keeps the chat open.
  const wantsChat = useSearchParams().get("chat") === "open";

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

  // true only for a loaded group where the person is not inside.
  const isOutsider = state.status === "ready" && state.group.my_role === null;
  // hooks must run on every draw, so this stays above the early returns below.
  const join = useJoinRequest(state.status === "ready" && isOutsider ? state.group.id : null, refreshGroup);

  // coming back to the tab checks for an approval. after one, the member view shows by itself.
  useRefreshOnReturn(() => {
    if (!isOutsider) return;
    join.refresh();
    refreshGroup();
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
          action={{ label: "Find groups", href: "/groups" }}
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

  // changes the address without adding a new step to the Back button, and without scrolling up.
  function setChatOpen(open: boolean) {
    router.replace(open ? `/groups/${group.id}?chat=open` : `/groups/${group.id}`, { scroll: false });
  }

  return (
    // while the chat is open on a wide screen, the page moves left, so the panel hides nothing.
    <div>
      <div className={`${COLUMN} flex flex-col gap-6`}>
        <GroupHeaderCard
          group={group}
          action={
            // members get the chat button. everyone else gets the join controls.
            isMember ? (
              <button type="button" onClick={() => setChatOpen(!isChatOpen)} aria-expanded={isChatOpen} className={buttonStyles()}>
                <ChatIcon />
                Open chat
              </button>
            ) : (
              <JoinAction group={group} join={join} />
            )
          }
        />

        {!isMember && <JoinCard group={group} join={join} />}

        {/* the place for the leader actions (edit, join requests, members). they are built later,
            so nothing is drawn here yet. */}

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

        {/* the tab bar. later tabs (sessions, posts, files) are added beside "Overview". */}
        <div role="tablist" aria-label="Group sections" className="flex gap-1 border-b border-line">
          <button
            type="button"
            role="tab"
            id="tab-overview"
            aria-selected="true"
            aria-controls="panel-overview"
            className="-mb-px border-b-2 border-accent px-4 py-2.5 font-display text-sm font-semibold"
          >
            Overview
          </button>
        </div>

        {/* the content of the "Overview" tab. one column on a phone, and a wide and a narrow column from 768px. */}
        <div
          role="tabpanel"
          id="panel-overview"
          aria-labelledby="tab-overview"
          className="grid items-start gap-5 md:grid-cols-3"
        >
          <section
            aria-labelledby="about-title"
            className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-surface/70 p-6 md:col-span-2"
          >
            <h2 id="about-title" className="font-display text-lg font-semibold">
              About this group
            </h2>
            {/* whitespace-pre-line keeps the line breaks that the leader typed. */}
            <p className="text-sm leading-relaxed wrap-break-word whitespace-pre-line text-muted">{group.description}</p>
          </section>

          <GroupMembersCard groupId={group.id} isMember={group.my_role !== null} onReloadGroup={reload} />
        </div>
      </div>

      {/* the panel is drawn only while open, so the live connection opens and closes with it. */}
      {isChatOpen && <ChatDrawer group={group} onClose={() => setChatOpen(false)} onLost={handleChatLost} />}
    </div>
  );
}
