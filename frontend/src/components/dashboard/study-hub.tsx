// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
// useRef keeps a link to an element on the page.
import { useEffect, useRef, useState } from "react";
// borrows the list of the nearest exams.
import { ExamCountdown } from "@/components/dashboard/exam-countdown";
// borrows the card of one group.
import { MyGroupCard } from "@/components/dashboard/my-group-card";
// borrows the row of one session.
import { SessionItem } from "@/components/dashboard/session-item";
// borrows the three small boxes with numbers.
import { StatBoxes } from "@/components/dashboard/stat-boxes";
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
import { GROUPS_PER_PAGE, listAllMyGroups, listUpcomingSessions, SESSIONS_PREVIEW } from "@/lib/dashboard";
// borrows the shapes of the two lists. "import type" loads no running code.
import type { MyGroup, UpcomingSession } from "@/types/dashboard";

// the answer of the last load of the groups.
type GroupsResult =
  | { status: "ready"; groups: MyGroup[]; loadedAt: Date }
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
  // how many group cards are on screen. "show more" adds 12, "show less" goes back to 12.
  const [visibleGroups, setVisibleGroups] = useState(GROUPS_PER_PAGE);
  // a link to the groups section, so "show less" can scroll back to its heading.
  const groupsSectionRef = useRef<HTMLElement>(null);
  // grows on each reload, so the effects below run again.
  const [attempt, setAttempt] = useState(0);
  const [groupsResult, setGroupsResult] = useState<GroupsResult | null>(null);
  const [sessionsResult, setSessionsResult] = useState<SessionsResult | null>(null);
  // true after "show all" was pressed.
  const [showAllSessions, setShowAllSessions] = useState(false);

  // loads every group of the person.
  useEffect(() => {
    // turns true when the page is left or a newer load starts, so a late reply is ignored.
    let ignore = false;

    listAllMyGroups()
      .then((list) => {
        if (!ignore) setGroupsResult({ status: "ready", groups: list, loadedAt: new Date() });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        // a failed quiet refresh keeps the cards already on screen.
        setGroupsResult((old) =>
          old?.status === "ready" ? old : { status: "error", message: getErrorMessage(error) },
        );
      });

    return () => {
      ignore = true;
    };
  }, [attempt]);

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
    setAttempt((value) => value + 1);
  }

  const groups = groupsResult?.status === "ready" ? groupsResult : null;
  const sessions = sessionsResult?.status === "ready" ? sessionsResult : null;
  // true when the person is in no group at all.
  const hasNoGroups = groups?.groups.length === 0;

  // goes back to the first 12 cards, and to the heading, so the person does not lose the place.
  function showFewerGroups() {
    setVisibleGroups(GROUPS_PER_PAGE);
    groupsSectionRef.current?.scrollIntoView();
  }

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
          {groups && (
            <StatBoxes
              groups={groups.groups}
              sessions={sessions?.sessions ?? null}
              sessionTotal={sessions?.total ?? null}
              now={sessions?.loadedAt ?? groups.loadedAt}
            />
          )}

          {/* "aria-labelledby" gives the section the name of its heading. */}
          <section aria-labelledby="sessions-title" className="flex flex-col gap-4">
            <h2 id="sessions-title" className="font-display text-2xl font-bold tracking-tight">
              Upcoming sessions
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

          {/* it draws nothing when no group has a coming exam. */}
          {groups && <ExamCountdown groups={groups.groups} now={groups.loadedAt} />}

          {/* "scroll-mt-28" leaves room for the sticky header when the page scrolls back here. */}
          <section ref={groupsSectionRef} aria-labelledby="groups-title" className="flex scroll-mt-28 flex-col gap-4">
            <h2 id="groups-title" className="font-display text-2xl font-bold tracking-tight">
              Your groups
            </h2>

            {groupsResult.status === "error" && (
              <ErrorState title="Could not load your groups" message={groupsResult.message} onRetry={retry} />
            )}

            {groups && (
              // one column on phones, two from 640px, three from 1024px.
              <ul id="group-list" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {groups.groups.slice(0, visibleGroups).map((group) => (
                  <li key={group.id} className="min-w-0">
                    <MyGroupCard group={group} now={groups.loadedAt} />
                  </li>
                ))}
              </ul>
            )}

            {/* the two buttons sit together. each shows only when it has something to do. */}
            {groups && groups.groups.length > GROUPS_PER_PAGE && (
              <div className="flex flex-wrap justify-center gap-3">
                {visibleGroups < groups.groups.length && (
                  <button
                    type="button"
                    aria-controls="group-list"
                    onClick={() => setVisibleGroups((count) => count + GROUPS_PER_PAGE)}
                    className={buttonStyles({ variant: "outline", size: "sm" })}
                  >
                    Show more
                  </button>
                )}
                {visibleGroups > GROUPS_PER_PAGE && (
                  <button
                    type="button"
                    aria-controls="group-list"
                    onClick={showFewerGroups}
                    className={buttonStyles({ variant: "outline", size: "sm" })}
                  >
                    Show less
                  </button>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
