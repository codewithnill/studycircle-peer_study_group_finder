// "use client" must be the very first line. the groups are loaded in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows Link, to move between pages without a full reload.
import Link from "next/link";
// borrows the card look, the icons, and the section heading of the study hub.
import { CARD_HOVER, COLOR_CARD, HubIcon, SectionHeading, STAT_COLORS, tint, TopStrip } from "@/components/dashboard/hub-look";
// borrows the shared button look.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the shared API client.
import { api } from "@/lib/api";
// borrows the call that lists every group of the person.
import { listAllMyGroups } from "@/lib/dashboard";
// borrows the error words.
import { getProfileError } from "@/lib/profile";
// borrows the shapes of a group and of a member.
import type { GroupDetails, GroupMember } from "@/types/group";
// borrows the small drawings of the buttons.
import { RetryIcon, SearchIcon, ChevronRightIcon } from "@/components/ui/icons";

// how many member lists are asked for at the same time, to be gentle with the server.
const AT_ONCE = 5;

// the colors of the group rows. they repeat in this order. color is decoration only.
const ROW_COLORS = [STAT_COLORS.violet, STAT_COLORS.cyan, STAT_COLORS.green, STAT_COLORS.amber, STAT_COLORS.pink, STAT_COLORS.blue];

type State =
  | { status: "loading" }
  | { status: "ready"; groups: GroupDetails[] }
  | { status: "error"; message: string };

// finds the groups where both the logged-in person and the other person are members.
// safety: only the own groups are checked. the server shows a member list to members only,
// so no private group of the other person can be seen this way.
async function findSharedGroups(userId: number): Promise<GroupDetails[]> {
  const mine = await listAllMyGroups();
  const sharedIds: number[] = [];
  // goes through the own groups, a few at a time.
  for (let start = 0; start < mine.length; start += AT_ONCE) {
    const part = mine.slice(start, start + AT_ONCE);
    const lists = await Promise.all(
      part.map((group) => api.get<{ data: GroupMember[] }>(`/groups/${group.id}/members`)),
    );
    // keeps the group when the other person is in its member list.
    lists.forEach((response, index) => {
      if (response.data.data.some((member) => member.user_id === userId)) sharedIds.push(part[index].id);
    });
  }
  // asks for the subject and the mode of the shared groups only.
  const details = await Promise.all(sharedIds.map((id) => api.get<{ data: GroupDetails }>(`/groups/${id}`)));
  return details.map((response) => response.data.data);
}

// "Groups you are both in": each row opens the group.
export function SharedGroups({ userId }: { userId: number }) {
  const [state, setState] = useState<State>({ status: "loading" });
  // raised by "Try again".
  const [attempt, setAttempt] = useState(0);

  // loads the groups, and again after "Try again".
  useEffect(() => {
    // "ignore" drops an answer that arrives after the page is gone.
    let ignore = false;
    findSharedGroups(userId)
      .then((groups) => {
        if (!ignore) setState({ status: "ready", groups });
      })
      .catch((caught: unknown) => {
        if (!ignore) setState({ status: "error", message: getProfileError(caught) });
      });
    return () => {
      ignore = true;
    };
  }, [userId, attempt]);

  return (
    <section aria-labelledby="shared-title" className="flex flex-col gap-4">
      <SectionHeading
        id="shared-title"
        color={STAT_COLORS.violet}
        icon="users"
        title="Groups you are both in"
        total={state.status === "ready" ? state.groups.length : undefined}
      />

      {state.status === "loading" ? (
        <p role="status" className="rounded-2xl border border-line bg-surface/70 p-6 text-sm text-muted">
          Looking for groups...
        </p>
      ) : state.status === "error" ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface/70 p-6 text-sm">
          <p className="text-danger">{state.message}</p>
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
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface/70 p-6 text-center">
          <p className="text-sm text-muted">You are not in any group together yet.</p>
          <Link href="/groups" className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            <SearchIcon className="h-4 w-4 text-accent" />
            Find study groups
          </Link>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {state.groups.map((group, index) => (
            <li key={group.id} className="min-w-0">
              <Link
                href={`/groups/${group.id}`}
                style={tint(ROW_COLORS[index % ROW_COLORS.length])}
                className={`${COLOR_CARD} ${CARD_HOVER} flex h-full items-center gap-4 p-4`}
              >
                <TopStrip />
                {/* the icon square is decoration only. */}
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[rgba(var(--c),0.4)] bg-[rgba(var(--c),0.16)] text-[rgb(var(--c))]">
                  <HubIcon name="users" className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 wrap-break-word">
                  <span className="block font-semibold">{group.title}</span>
                  <span className="block text-sm text-muted">
                    {group.subject.name} · {group.mode === "online" ? "Online" : "In person"}
                  </span>
                </span>
                {/* the arrow is decoration only. */}
                <ChevronRightIcon className="h-5 w-5 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
