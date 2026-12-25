// "use client" must be the very first line. this page loads data in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows Link, to move between pages without a full reload.
import Link from "next/link";
// borrows the top card of a profile.
import { ProfileHero } from "@/components/profile/profile-hero";
// borrows the shared pieces.
import { buttonStyles } from "@/components/ui/button-styles";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows "who is logged in".
import { useAuth } from "@/hooks/use-auth";
// borrows the helper that reads the status number of a failed request.
import { getErrorStatus } from "@/lib/api-error";
// borrows the profile call and the error words.
import { getOwnProfile, getProfileError, getPublicProfile } from "@/lib/profile";
// borrows the shape of a public profile.
import type { PublicProfile } from "@/types/profile";

type State =
  | { status: "loading" }
  | { status: "ready"; profile: PublicProfile }
  | { status: "not-found" }
  | { status: "error"; message: string };

// a user id is a whole number above zero.
const USER_ID_PATTERN = /^[1-9][0-9]*$/;

const COLUMN = "mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6";
const CARD = "flex flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-6";

// the public profile of one student.
export function PublicProfileView({ userId }: { userId: string }) {
  const { user } = useAuth();
  // a wrong id sends no request.
  const isValidId = USER_ID_PATTERN.test(userId);
  const [state, setState] = useState<State>(isValidId ? { status: "loading" } : { status: "not-found" });
  const [attempt, setAttempt] = useState(0);
  // the ids of the own subjects, to mark the ones both people have.
  const [ownIds, setOwnIds] = useState<number[]>([]);
  const isOwn = user !== null && user !== undefined && String(user.id) === userId;

  // loads the own subjects. not needed on the own public view.
  useEffect(() => {
    if (!isValidId || isOwn) return;
    let ignore = false;
    getOwnProfile()
      .then((own) => {
        if (!ignore) setOwnIds(own.subjects.map((subject) => subject.id));
      })
      // the page works without the marks, so a failure is left quiet.
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [isValidId, isOwn]);

  useEffect(() => {
    if (!isValidId) return;
    let ignore = false;
    getPublicProfile(userId)
      .then((profile) => {
        if (!ignore) setState({ status: "ready", profile });
      })
      .catch((caught: unknown) => {
        if (ignore) return;
        // the server gives the same 404 for unknown, suspended, and deleted accounts.
        if (getErrorStatus(caught) === 404) setState({ status: "not-found" });
        else setState({ status: "error", message: getProfileError(caught) });
      });
    return () => {
      ignore = true;
    };
  }, [userId, isValidId, attempt]);

  if (state.status === "loading") {
    return (
      <div className={COLUMN}>
        <LoadingState label="Loading the profile..." />
      </div>
    );
  }

  if (state.status === "not-found") {
    return (
      <div className={COLUMN}>
        <EmptyState
          title="This profile does not exist"
          message="The address may be wrong, or the account is not available."
          action={{ label: "Find groups", href: "/groups" }}
        />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className={COLUMN}>
        <ErrorState
          title="Could not load the profile"
          message={state.message}
          onRetry={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}
        />
      </div>
    );
  }

  const { profile } = state;
  // counts the subjects both people have. it is 0 on the own public view.
  const shared = isOwn ? 0 : profile.subjects.filter((subject) => ownIds.includes(subject.id)).length;

  return (
    <div className={COLUMN}>
      <ProfileHero
        profile={profile}
        // only the owner sees the edit button. the server protects the data itself.
        action={
          user?.id === profile.id ? (
            <Link href="/profile" className={buttonStyles({ variant: "outline", size: "sm" })}>
              Edit my profile
            </Link>
          ) : undefined
        }
      />
      <section aria-labelledby="interests-title" className={CARD}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="interests-title" className="font-display text-lg font-semibold">
            Subjects of interest
          </h2>
          {shared > 0 && (
            <p className="text-sm font-semibold text-accent">
              {shared} {shared === 1 ? "subject" : "subjects"} in common
            </p>
          )}
        </div>
        {profile.subjects.length === 0 ? (
          <p className="text-sm text-muted">No subjects yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {profile.subjects.map((subject) => {
              const isShared = !isOwn && ownIds.includes(subject.id);
              return (
                <li
                  key={subject.id}
                  className={`max-w-full rounded-full border px-3 py-1.5 text-sm font-medium wrap-break-word ${
                    isShared ? "border-accent bg-accent/20 text-accent" : "border-line bg-surface-raised"
                  }`}
                >
                  {/* a tick as well as a color, so the mark does not depend on color alone. */}
                  {isShared && <span aria-hidden="true">✓ </span>}
                  {subject.name}
                  {isShared && <span className="sr-only"> (you have this too)</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
