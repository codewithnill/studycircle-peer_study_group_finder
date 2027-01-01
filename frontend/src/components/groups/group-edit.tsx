// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// useRouter changes the address from code.
import { useRouter } from "next/navigation";
// borrows the one shared group form, the same as on the create page.
import { GroupForm } from "@/components/groups/group-form";
// borrows the shared states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the one shared api client, and the error helpers.
import { api } from "@/lib/api";
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the helpers that fill the form and build the request body.
import { groupToFormValues, toGroupUpdateBody, type GroupFormValues } from "@/lib/group-form";
// borrows the call that reads the group's join questions.
import { listJoinQuestions } from "@/lib/join-requests";
// borrows the shapes of the replies. "import type" loads no running code.
import type { GroupDetails, LookupOption } from "@/types/group";
// borrows the small drawings of the buttons.
import { SearchIcon, CheckIcon } from "@/components/ui/icons";
// borrows the helper that gives the viewer's own day.
import { todayLocal } from "@/lib/exam-date";

// the four situations of the page.
type EditState =
  | { status: "loading" }
  | { status: "ready"; group: GroupDetails; subjects: LookupOption[]; levels: LookupOption[]; questions: string[] }
  | { status: "not-found" }
  | { status: "error"; message: string };

// a group id is a whole number with no leading zero.
const GROUP_ID_PATTERN = /^[1-9][0-9]*$/;

// the page column, the same width as the create page.
const COLUMN = "mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 sm:px-6";

/**
 * adds the group's own subject or level when the list does not hold it.
 * the lists carry only active rows, so a group with a hidden one could not be saved without this.
 */
function withCurrent(rows: LookupOption[], current: LookupOption | null): LookupOption[] {
  if (!current || rows.some((row) => row.id === current.id)) return rows;
  return [...rows, current];
}

/**
 * loads the group with its saved values, and saves the changes. it is for the leader only.
 */
export function GroupEdit({ groupId }: { groupId: string }) {
  const router = useRouter();
  // safety: the address can hold any text. only digits are ever placed into an api path.
  const isValidId = GROUP_ID_PATTERN.test(groupId);
  // the current situation. a bad id is "not found" at once, with no request.
  const [state, setState] = useState<EditState>(isValidId ? { status: "loading" } : { status: "not-found" });
  // a number that grows on each reload, so the effect below runs again.
  const [attempt, setAttempt] = useState(0);

  // asks for the group and the two lists at the same time.
  useEffect(() => {
    if (!isValidId) return;
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;

    Promise.all([
      api.get<{ data: GroupDetails }>(`/groups/${groupId}`),
      api.get<{ data: LookupOption[] }>("/subjects"),
      api.get<{ data: LookupOption[] }>("/levels"),
    ])
      .then(async ([group, subjects, levels]) => {
        const details = group.data.data;
        // only the leader gets a form, so only then are the questions asked for.
        // without them the form must not open, or a save would remove the saved ones.
        const questions = details.my_role === "leader" ? await listJoinQuestions(details.id) : [];
        if (ignore) return;
        setState({
          status: "ready",
          group: details,
          subjects: withCurrent(subjects.data.data, details.subject),
          levels: withCurrent(levels.data.data, details.level),
          questions: questions.map((item) => item.question),
        });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        if (getErrorStatus(error) === 404) {
          setState({ status: "not-found" });
          return;
        }
        // a failed quiet reload keeps the form, so typed changes are not lost.
        setState((current) =>
          current.status === "ready" ? current : { status: "error", message: getErrorMessage(error) },
        );
      });

    return () => {
      ignore = true;
    };
  }, [groupId, isValidId, attempt]);

  // sends the changes. the form shows any error that is thrown from here.
  async function saveGroup(values: GroupFormValues) {
    try {
      // "today" is the viewer's own day. the server uses it only to check the exam date.
      await api.patch(`/groups/${groupId}`, { ...toGroupUpdateBody(values), today: todayLocal(new Date()) });
    } catch (error) {
      // 403 or 404 means the role or the group changed, so the page checks again.
      const status = getErrorStatus(error);
      if (status === 403 || status === 404) setAttempt((value) => value + 1);
      throw error;
    }
    // "replace" keeps the back button from returning to the used form.
    router.replace(`/groups/${groupId}`);
  }

  if (state.status === "loading") {
    return (
      <div className={COLUMN}>
        <LoadingState label="Loading the form..." />
      </div>
    );
  }

  if (state.status === "not-found") {
    return (
      <div className={COLUMN}>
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
        <ErrorState
          title="Could not load the form"
          message={state.message}
          onRetry={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}
        />
      </div>
    );
  }

  const { group } = state;

  // safety: a member or a stranger gets no form. the server also refuses their save with 403.
  if (group.my_role !== "leader") {
    return (
      <div className={COLUMN}>
        <EmptyState
          title="Only the group leader can edit this group"
          message="You can still see the group on its page."
          action={{ isBack: true, label: "Back to the group", href: `/groups/${group.id}` }}
        />
      </div>
    );
  }

  // an archived group is kept for history only, so the leader gets no form.
  // safety: this only hides the form. the server does not yet refuse such a save.
  if (group.status === "archived") {
    return (
      <div className={COLUMN}>
        <EmptyState
          title="This group is archived"
          message="An archived group is kept for history only, so it cannot be edited."
          action={{ isBack: true, label: "Back to the group", href: `/groups/${group.id}` }}
        />
      </div>
    );
  }

  return (
    <div className={COLUMN}>
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Edit group</h1>
        <p className="text-muted wrap-break-word">
          {group.title}. Fields marked (optional) may stay empty.
        </p>
      </header>

      <GroupForm
        // the form always starts from the saved values. no draft is kept.
        initialValues={groupToFormValues(group, state.questions)}
        subjects={state.subjects}
        levels={state.levels}
        submitLabel="Save changes"
        busyLabel="Saving..."
        submitIcon={<CheckIcon className="h-5 w-5" />}
        // nothing can be saved until the leader changes something.
        requireChange
        cancelHref={`/groups/${group.id}`}
        savedExamDate={group.exam_date ?? ""}
        onSubmit={saveGroup}
      />
    </div>
  );
}
