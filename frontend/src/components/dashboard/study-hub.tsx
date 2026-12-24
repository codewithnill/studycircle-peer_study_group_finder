// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// borrows the card of one group.
import { MyGroupCard } from "@/components/dashboard/my-group-card";
// borrows the row of one session.
import { SessionItem } from "@/components/dashboard/session-item";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the three shared states: nothing to show, something failed, and still loading.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the hook that notices a return to this tab.
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the helper that turns any error into a short safe message.
import { getErrorMessage } from "@/lib/api-error";
// borrows the two api calls and the list sizes.
import { listMyGroups, listUpcomingSessions, SESSIONS_PREVIEW } from "@/lib/dashboard";
// borrows the shapes of the two lists. "import type" loads no running code.
import type { MyGroup, UpcomingSession } from "@/types/dashboard";

// the answer of the last load of the groups. "pages" says how many pages are inside it.
type GroupsResult =
  | { status: "ready"; groups: MyGroup[]; total: number; pages: number; loadedAt: Date }
  | { status: "error"; message: string };

// the answer of the last load of the sessions.
type SessionsResult =
  | { status: "ready"; sessions: UpcomingSession[]; total: number; loadedAt: Date }
  | { status: "error"; message: string };

/**
 * the whole "study hub" page: the coming sessions first, then the groups of the person.
 * it solves one problem: a student sees all groups and next study times in one place.
 */
export function StudyHub() {
  // how many pages of groups are wanted. "show more" adds one.
  const [pages, setPages] = useState(1);
  // grows on each reload, so the effects below run again.
  const [attempt, setAttempt] = useState(0);
  const [groupsResult, setGroupsResult] = useState<GroupsResult | null>(null);
  const [sessionsResult, setSessionsResult] = useState<SessionsResult | null>(null);
  // true after "show all" was pressed.
  const [showAllSessions, setShowAllSessions] = useState(false);
  // the message of a failed "show more" or quiet refresh. the cards stay on screen.
  const [groupsNotice, setGroupsNotice] = useState<string | null>(null);

  // loads every wanted page of groups.
  useEffect(() => {
    // turns true when the page is left or a newer load starts, so a late reply is ignored.
    let ignore = false;

    // one request for each page: [1], then [1, 2], and so on.
    Promise.all(Array.from({ length: pages }, (_, index) => listMyGroups(index + 1)))
      .then((replies) => {
        if (ignore) return;
        // a map keeps one card per id, in case a new join moved a group to the next page.
        const byId = new Map(replies.flatMap((reply) => reply.data).map((group) => [group.id, group]));
        setGroupsNotice(null);
        setGroupsResult({
          status: "ready",
          groups: [...byId.values()],
          total: replies[0].meta.total,
          pages,
          loadedAt: new Date(),
        });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        const message = getErrorMessage(error);
        setGroupsNotice(message);
        // cards already on screen are kept. the full error card shows only when there is nothing else.
        setGroupsResult((old) => (old?.status === "ready" ? old : { status: "error", message }));
      });

    return () => {
      ignore = true;
    };
  }, [pages, attempt]);

  // loads the coming sessions.
  useEffect(() => {
    let ignore = false;

    listUpcomingSessions()
      .then((reply) => {
        if (ignore) return;
        setSessionsResult({ status: "ready", sessions: reply.data, total: reply.meta.total, loadedAt: new Date() });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        // a failed quiet refresh keeps the list already on screen.
        setSessionsResult((old) =>
          old?.status === "ready" ? old : { status: "error", message: getErrorMessage(error) },
        );
      });

    return () => {
      ignore = true;
    };
  }, [attempt]);

  // loads both lists again when the person comes back to this tab, so old times do not stay on screen.
  useRefreshOnReturn(() => setAttempt((value) => value + 1));

  // asks for both lists once more, and shows the spinner in place of an error card.
  function retry() {
    setGroupsResult((old) => (old?.status === "error" ? null : old));
    setSessionsResult((old) => (old?.status === "error" ? null : old));
    setGroupsNotice(null);
    setAttempt((value) => value + 1);
  }

  const groups = groupsResult?.status === "ready" ? groupsResult : null;
  const sessions = sessionsResult?.status === "ready" ? sessionsResult : null;
  // true when the person is in no group at all.
  const hasNoGroups = groups?.total === 0;
  // true while the next page of groups is on the way.
  const isLoadingMore = groups !== null && groups.pages < pages && !groupsNotice;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Study hub</h1>
        <p className="text-muted">Your groups and upcoming study sessions.</p>
      </header>

      {/* one spinner until the groups are known, so a new student never sees a session list flash by. */}
      {!groupsResult && <LoadingState label="Loading your study hub..." />}

      {/* a student with no groups gets one clear message and two ways forward. */}
      {hasNoGroups && (
        <EmptyState
          title="You are not in a group yet"
          message="Find a group to join, or create your own and invite others."
          action={{ label: "Find groups", href: "/groups" }}
          secondaryAction={{ label: "Create a group", href: "/groups/new" }}
        />
      )}

      {groupsResult && !hasNoGroups && (
        <>
          {/* "aria-labelledby" gives the section the name of its heading. */}
          <section aria-labelledby="sessions-title" className="flex flex-col gap-4">
            <h2 id="sessions-title" className="font-display text-2xl font-bold tracking-tight">
              Upcoming sessions{sessions ? ` (${sessions.total})` : ""}
            </h2>

            {!sessionsResult && <LoadingState label="Loading your sessions..." />}

            {sessionsResult?.status === "error" && (
              <ErrorState title="Could not load your sessions" message={sessionsResult.message} onRetry={retry} />
            )}

            {sessions && sessions.sessions.length === 0 && (
              <EmptyState
                title="No upcoming sessions"
                message="A session shows here when a group leader plans one."
              />
            )}

            {sessions && sessions.sessions.length > 0 && (
              <ul id="session-list" className="flex flex-col gap-3">
                {/* only the first 3, until "show all" is pressed. */}
                {sessions.sessions
                  .slice(0, showAllSessions ? undefined : SESSIONS_PREVIEW)
                  .map((session) => (
                    <li key={session.id}>
                      <SessionItem session={session} now={sessions.loadedAt} />
                    </li>
                  ))}
              </ul>
            )}

            {sessions && sessions.sessions.length > SESSIONS_PREVIEW && (
              <button
                type="button"
                // tells screen readers whether the full list is open.
                aria-expanded={showAllSessions}
                aria-controls="session-list"
                onClick={() => setShowAllSessions((value) => !value)}
                className={`${buttonStyles({ variant: "outline", size: "sm" })} self-center`}
              >
                {showAllSessions ? "Show less" : "Show all"}
              </button>
            )}

            {/* said only when the server holds more than one request can bring. */}
            {sessions && showAllSessions && sessions.total > sessions.sessions.length && (
              <p className="text-center text-sm text-muted">
                Showing the next {sessions.sessions.length} sessions.
              </p>
            )}
          </section>

          <section aria-labelledby="groups-title" className="flex flex-col gap-4">
            <h2 id="groups-title" className="font-display text-2xl font-bold tracking-tight">
              Your groups{groups ? ` (${groups.total})` : ""}
            </h2>

            {groupsResult.status === "error" && (
              <ErrorState title="Could not load your groups" message={groupsResult.message} onRetry={retry} />
            )}

            {groups && (
              // one column on phones, two from 640px, three from 1024px.
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {groups.groups.map((group) => (
                  <li key={group.id} className="min-w-0">
                    <MyGroupCard group={group} now={groups.loadedAt} />
                  </li>
                ))}
              </ul>
            )}

            {groups && groupsNotice && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger"
              >
                <p>{groupsNotice}</p>
                <button type="button" onClick={retry} className={buttonStyles({ variant: "outline", size: "sm" })}>
                  Try again
                </button>
              </div>
            )}

            {groups && groups.groups.length < groups.total && !groupsNotice && (
              <button
                type="button"
                // one press at a time.
                disabled={isLoadingMore}
                onClick={() => setPages(groups.pages + 1)}
                className={`${buttonStyles({ variant: "outline" })} self-center`}
              >
                {isLoadingMore ? "Loading..." : "Show more"}
              </button>
            )}
          </section>
        </>
      )}
    </div>
  );
}
