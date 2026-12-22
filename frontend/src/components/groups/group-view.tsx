// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// borrows the top card and the members card of this page.
import { GroupHeaderCard } from "@/components/groups/group-header-card";
import { GroupMembersCard } from "@/components/groups/group-members-card";
// borrows the shared states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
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
 * the whole group page. it loads the group once, then shows the cards.
 */
export function GroupView({ groupId }: GroupViewProps) {
  // safety: the address can hold any text. only digits are ever placed into an api path.
  const isValidId = GROUP_ID_PATTERN.test(groupId);
  // the current situation. a bad id is "not found" at once, with no request.
  const [state, setState] = useState<GroupState>(isValidId ? { status: "loading" } : { status: "not-found" });
  // a number that grows on each reload, so the effect below runs again.
  const [attempt, setAttempt] = useState(0);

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
        setState({ status: "error", message: getErrorMessage(error) });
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
        {/* the search page is not built yet, so the button goes to the home page. */}
        <EmptyState
          title="This group does not exist"
          message="The address may be wrong, or the group was removed."
          action={{ label: "Go to the home page", href: "/" }}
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

  return (
    <div className={`${COLUMN} flex flex-col gap-6`}>
      <GroupHeaderCard group={group} />

      {/* the place for the leader actions (edit, join requests, members). they are built later,
          so nothing is drawn here yet. */}

      {/* the tab bar. only "Overview" exists now. later tabs (chat, sessions, posts, files) are added here. */}
      <div role="tablist" aria-label="Group sections" className="flex gap-1 border-b border-line">
        <button
          type="button"
          role="tab"
          id="tab-overview"
          aria-selected="true"
          aria-controls="panel-overview"
          className="-mb-px border-b-2 border-accent px-4 py-2.5 font-display text-sm font-semibold text-foreground"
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
  );
}
