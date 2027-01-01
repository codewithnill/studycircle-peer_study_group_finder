// "use client" must be the very first line. the groups are loaded in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows Link, to move between pages without a full reload.
import Link from "next/link";
// borrows the group card of the search page, so both places look the same.
import { GroupCard } from "@/components/groups/group-card";
// borrows the shared button look.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { RetryIcon, SearchIcon } from "@/components/ui/icons";
// borrows the section heading with an icon, and the colors, of the study hub.
import { SectionHeading, STAT_COLORS } from "@/components/dashboard/hub-look";
// borrows the shared API client.
import { api } from "@/lib/api";
// borrows the call that lists every group of the person.
import { listAllMyGroups } from "@/lib/dashboard";
// borrows the error words.
import { getProfileError } from "@/lib/profile";
// borrows the shapes of a group card and of a subject.
import type { GroupCardData, GroupSearchReply } from "@/types/group";
import type { ProfileSubject } from "@/types/profile";

// how many groups are suggested.
const SHOWN = 3;
// how many groups are read per subject. full and joined groups are dropped afterwards.
const READ_PER_SUBJECT = 12;

type State =
  | { status: "loading" }
  | { status: "ready"; key: string; groups: GroupCardData[] }
  | { status: "error"; key: string; message: string };

// takes one group of each subject in turn, so one subject does not fill every place.
function pickGroups(lists: GroupCardData[][], joined: Set<number>): GroupCardData[] {
  // only groups with a free seat that the person is not in.
  const open = lists.map((list) => list.filter((group) => group.seats_left > 0 && !joined.has(group.id)));
  const picked: GroupCardData[] = [];
  for (let row = 0; row < READ_PER_SUBJECT && picked.length < SHOWN; row += 1) {
    for (const list of open) {
      if (list[row] && picked.length < SHOWN) picked.push(list[row]);
    }
  }
  return picked;
}

// "Groups for your subjects": a short list that helps to find a study group right from the profile.
export function SuggestedGroups({ subjects }: { subjects: ProfileSubject[] }) {
  const [state, setState] = useState<State>({ status: "loading" });
  // raised by "Try again".
  const [attempt, setAttempt] = useState(0);
  // the subject ids as one text, like "2,5". it changes only when the subjects change.
  const key = subjects.map((subject) => subject.id).join(",");

  // loads the suggestions, and again when the subjects change.
  useEffect(() => {
    if (key === "") return;
    let ignore = false;
    // one search per subject, all sent together, plus the list of joined groups.
    const searches = key.split(",").map((id) =>
      api
        .get<GroupSearchReply>("/groups", { params: { subject_id: id, limit: READ_PER_SUBJECT } })
        .then((response) => response.data.data),
    );
    Promise.all([listAllMyGroups(), Promise.all(searches)])
      .then(([mine, lists]) => {
        const joined = new Set(mine.map((group) => group.id));
        if (!ignore) setState({ status: "ready", key, groups: pickGroups(lists, joined) });
      })
      .catch((caught: unknown) => {
        if (!ignore) setState({ status: "error", key, message: getProfileError(caught) });
      });
    return () => {
      ignore = true;
    };
  }, [key, attempt]);

  // an answer for older subjects counts as still loading.
  const isLoading = state.status === "loading" || state.key !== key;

  return (
    <section aria-labelledby="suggested-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionHeading id="suggested-title" color={STAT_COLORS.violet} icon="users" title="Groups for your subjects" />
        <Link href="/groups" className={flatButtonStyles({ variant: "outline", size: "sm" })}>
          <SearchIcon className="h-4 w-4 text-accent" />
          Find more groups
        </Link>
      </div>

      {key === "" ? (
        <p className="rounded-2xl border border-line bg-surface/70 p-6 text-sm text-muted">
          Add a subject above to see study groups for it.
        </p>
      ) : isLoading ? (
        <p role="status" className="text-sm text-muted">
          Looking for groups...
        </p>
      ) : state.status === "error" ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          <p>{state.message}</p>
          <button
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
            className={flatButtonStyles({ variant: "outline", size: "sm" })}
          >
            <RetryIcon className="h-4 w-4 text-accent" />
            Try again
          </button>
        </div>
      ) : state.groups.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface/70 p-6 text-sm text-muted">
          No open groups match your subjects yet.
        </p>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {state.groups.map((group) => (
            <li key={group.id} className="min-w-0">
              <GroupCard group={group} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
