// "use client" must be the very first line. this part runs in the browser,
// because it needs the login cookie, the page address, and the browser's store.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// useRouter changes the address from code. useSearchParams reads the "?a=1" part of it.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the form itself.
import { GroupForm } from "@/components/groups/group-form";
// borrows the shared empty, error, and loading states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the hook that tells who is logged in.
import { useAuth } from "@/hooks/use-auth";
// borrows the one shared api client, and the error message helper.
import { api } from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
// borrows the draft, the starting values, and the body builder.
import {
  clearGroupDraft,
  EMPTY_GROUP_FORM,
  readGroupDraft,
  readGroupPrefill,
  saveGroupDraft,
  toGroupBody,
  type GroupFormValues,
} from "@/lib/group-form";
// borrows the shapes of the replies.
import type { GroupDetails, LookupOption } from "@/types/group";
// borrows the helper that gives the viewer's own day.
import { todayLocal } from "@/lib/exam-date";

// the state of the two dropdown lists: still loading, ready, or failed.
type Lookups =
  | { status: "loading" }
  | { status: "ready"; subjects: LookupOption[]; levels: LookupOption[] }
  | { status: "error"; message: string };

/**
 * gets the starting values, loads the two lists, and creates the group.
 * the (protected) guard shows this only to a logged-in person.
 */
export function GroupCreate() {
  const router = useRouter();
  const params = useSearchParams();
  const { user } = useAuth();
  // 0 is never a real id. it is only a safe value for the type, because the guard already checked the login.
  const userId = user?.id ?? 0;

  // the starting values, worked out once: empty, then the saved draft, then the search choices on top.
  const [initialValues] = useState<GroupFormValues>(() => ({
    ...EMPTY_GROUP_FORM,
    ...readGroupDraft(userId),
    ...readGroupPrefill(params),
  }));
  const [lookups, setLookups] = useState<Lookups>({ status: "loading" });
  // grows on "try again", so the lists are asked for once more.
  const [attempt, setAttempt] = useState(0);

  // saves the starting values, then cleans the address.
  // without this, a reload would put the search choices back over newer changes.
  useEffect(() => {
    if (window.location.search === "") return;
    saveGroupDraft(userId, initialValues);
    window.history.replaceState(null, "", "/groups/new");
  }, [userId, initialValues]);

  // loads the subject and level lists.
  useEffect(() => {
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;

    // both lists are asked for at the same time.
    Promise.all([
      api.get<{ data: LookupOption[] }>("/subjects"),
      api.get<{ data: LookupOption[] }>("/levels"),
    ])
      .then(([subjects, levels]) => {
        if (!ignore) setLookups({ status: "ready", subjects: subjects.data.data, levels: levels.data.data });
      })
      .catch((error: unknown) => {
        if (!ignore) setLookups({ status: "error", message: getErrorMessage(error) });
      });

    return () => {
      ignore = true;
    };
  }, [attempt]);

  // sends the new group. an error is not caught here, so the form can show it.
  async function createGroup(values: GroupFormValues) {
    // safety: the body holds no leader id. the server takes the leader from the login cookie.
    const reply = await api.post<{ data: GroupDetails }>("/groups", {
        ...toGroupBody(values),
        // the viewer's own day, so the server accepts an exam on "today" in any time zone.
        today: todayLocal(new Date()),
      });
    clearGroupDraft(userId);
    // replace() means that the back button does not return to the used form.
    router.replace(`/groups/${reply.data.data.id}`);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {/* the last word gets the violet to cyan color. */}
          Create your own <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">group</span>
        </h1>
        <p className="text-muted">You will be the group leader. Fields marked (optional) may stay empty.</p>
      </header>

      {lookups.status === "loading" && <LoadingState label="Loading the form..." />}

      {lookups.status === "error" && (
        <ErrorState
          title="Could not load the form"
          message={lookups.message}
          onRetry={() => {
            setLookups({ status: "loading" });
            setAttempt((value) => value + 1);
          }}
        />
      )}

      {/* a group needs a subject, so an empty list means that no group can be made yet. */}
      {lookups.status === "ready" && lookups.subjects.length === 0 && (
        <EmptyState
          title="No subjects yet"
          message="A group needs a subject, and none is available right now."
          action={{ isBack: true, label: "Back to Find groups", href: "/groups" }}
        />
      )}

      {lookups.status === "ready" && lookups.subjects.length > 0 && (
        <GroupForm
          initialValues={initialValues}
          subjects={lookups.subjects}
          levels={lookups.levels}
          submitLabel="Create group"
          busyLabel="Creating group..."
          onChange={(values) => saveGroupDraft(userId, values)}
          onSubmit={createGroup}
        />
      )}
    </div>
  );
}
