// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// borrows the list of the nearest exams.
import { ExamCountdown } from "@/components/dashboard/exam-countdown";
// borrows the two parts with filters: the groups and the sessions.
import { GroupsSection } from "@/components/dashboard/groups-section";
import { SessionsSection } from "@/components/dashboard/sessions-section";
// borrows the shared colored heading of the study hub.
import { SectionHeading, STAT_COLORS } from "@/components/dashboard/hub-look";
// borrows the three colored cards with numbers.
import { StatBoxes } from "@/components/dashboard/stat-boxes";
// borrows the three shared states: nothing to show, something failed, and still loading.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the hook that notices a return to this tab.
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the helper that turns any error into a short safe message.
import { getErrorMessage } from "@/lib/api-error";
// borrows the two api calls.
import { listAllMyGroups, listUpcomingSessions } from "@/lib/dashboard";
// borrows the shapes of the two lists. "import type" loads no running code.
import type { MyGroup, UpcomingSession } from "@/types/dashboard";
// borrows the small drawings of the buttons.
import { SearchIcon, AddGroupIcon } from "@/components/ui/icons";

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
  // grows on each reload, so the effects below run again.
  const [attempt, setAttempt] = useState(0);
  const [groupsResult, setGroupsResult] = useState<GroupsResult | null>(null);
  const [sessionsResult, setSessionsResult] = useState<SessionsResult | null>(null);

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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {/* the second word gets the violet to cyan color. */}
          Study <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">hub</span>
        </h1>
        <p className="text-muted">Your groups and upcoming study sessions.</p>
      </header>

      {/* one spinner until the groups are known, so a new student never sees a session list flash by. */}
      {!groupsResult && <LoadingState label="Loading your study hub..." />}

      {/* a student with no groups gets one clear message and two ways forward. */}
      {hasNoGroups && (
        <EmptyState
          title="You are not in a group yet"
          message="Find a group to join, or create your own and invite others."
          action={{ icon: <SearchIcon className="h-4 w-4" />, label: "Find groups", href: "/groups" }}
          secondaryAction={{ icon: <AddGroupIcon className="h-4 w-4 text-accent" />, label: "Create a group", href: "/groups/new" }}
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
            <SectionHeading id="sessions-title" color={STAT_COLORS.cyan} icon="calendar" title="Upcoming sessions" total={sessions?.total} />

            {!sessionsResult && <LoadingState label="Loading your sessions..." />}

            {sessionsResult?.status === "error" && (
              <ErrorState title="Could not load your sessions" message={sessionsResult.message} onRetry={retry} />
            )}

            {sessions && <SessionsSection sessions={sessions.sessions} now={sessions.loadedAt} />}
          </section>

          {/* it draws nothing when no group has a coming exam. */}
          {groups && <ExamCountdown groups={groups.groups} now={groups.loadedAt} />}

          <section aria-labelledby="groups-title" className="flex flex-col gap-4">
            <SectionHeading id="groups-title" color={STAT_COLORS.violet} icon="users" title="Your groups" total={groups?.groups.length} />

            {groupsResult.status === "error" && (
              <ErrorState title="Could not load your groups" message={groupsResult.message} onRetry={retry} />
            )}

            {groups && <GroupsSection groups={groups.groups} now={groups.loadedAt} />}
          </section>
        </>
      )}
    </div>
  );
}
