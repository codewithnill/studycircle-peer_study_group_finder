// "use client" must be the very first line. this page loads data in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows Link, to move between pages without a full reload.
import Link from "next/link";
// borrows the router, to move to another page from code.
import { useRouter } from "next/navigation";
// borrows the page the admin sees about one person.
import { AdminStudentView } from "@/components/admin/admin-student-view";
// borrows the top card of a profile.
import { ProfileHero } from "@/components/profile/profile-hero";
// borrows the comparison card and the list of shared groups.
import { SharedGroups } from "@/components/profile/shared-groups";
import { YouAndThem } from "@/components/profile/you-and-them";
// borrows the "report" button and its popup.
import { ReportButton } from "@/components/reports/report-button";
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
import type { OwnProfile, PublicProfile } from "@/types/profile";

type State =
  | { status: "loading" }
  | { status: "ready"; profile: PublicProfile }
  | { status: "not-found" }
  | { status: "error"; message: string };

// a user id is a whole number above zero.
const USER_ID_PATTERN = /^[1-9][0-9]*$/;

const COLUMN = "mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6";
const CARD = "flex flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-6";

/**
 * the address /users/[id]. an admin gets the page with records and numbers.
 * everyone else gets the public profile.
 * safety: this only chooses what to draw. the server refuses the admin data to anyone else.
 */
export function PublicProfileView({ userId }: { userId: string }) {
  const { user } = useAuth();
  // the own address of an admin goes on to the public view, which sends them to "my profile".
  if (user?.role === "admin" && String(user.id) !== userId) return <AdminStudentView userId={userId} />;
  return <StudentProfileView userId={userId} />;
}

// the public profile of one student.
function StudentProfileView({ userId }: { userId: string }) {
  const { user } = useAuth();
  // a wrong id sends no request.
  const isValidId = USER_ID_PATTERN.test(userId);
  const [state, setState] = useState<State>(isValidId ? { status: "loading" } : { status: "not-found" });
  const [attempt, setAttempt] = useState(0);
  // the own profile, needed to compare the two people.
  const [own, setOwn] = useState<OwnProfile | null>(null);
  const [ownError, setOwnError] = useState("");
  const [ownAttempt, setOwnAttempt] = useState(0);
  const isOwn = user !== null && user !== undefined && String(user.id) === userId;
  // an admin has no public page of their own to look at.
  const isOwnAdmin = isOwn && user?.role === "admin";
  const router = useRouter();

  // sends an admin from their own public address to "my profile".
  useEffect(() => {
    if (isOwnAdmin) router.replace("/profile");
  }, [isOwnAdmin, router]);

  // loads the own profile. not needed on the own public view.
  useEffect(() => {
    if (!isValidId || isOwn) return;
    let ignore = false;
    getOwnProfile()
      .then((profile) => {
        if (!ignore) setOwn(profile);
      })
      .catch((caught: unknown) => {
        if (!ignore) setOwnError(getProfileError(caught));
      });
    return () => {
      ignore = true;
    };
  }, [isValidId, isOwn, ownAttempt]);

  // loads the profile of the other person.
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

  // nothing of the public page is drawn while the admin is being sent away.
  if (state.status === "loading" || isOwnAdmin) {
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
  // the ids of the own subjects, to mark the ones both people have.
  const ownIds = own?.subjects.map((subject) => subject.id) ?? [];

  return (
    <div className={COLUMN}>
      <ProfileHero
        profile={profile}
        // the owner sees the edit button, and other students see "report user". the server protects the data itself.
        action={
          user?.id === profile.id ? (
            <Link href="/profile" className={buttonStyles({ variant: "outline", size: "sm" })}>
              Edit my profile
            </Link>
          ) : (
            <ReportButton targetType="user" targetId={profile.id} ownerId={profile.id} label="Report user" />
          )
        }
      />
      {/* nothing to compare on the own public view. */}
      {!isOwn &&
        (own ? (
          <YouAndThem me={own} them={profile} />
        ) : ownError ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
            <p className="text-danger">Could not compare the profiles. {ownError}</p>
            <button
              type="button"
              onClick={() => {
                setOwnError("");
                setOwnAttempt((value) => value + 1);
              }}
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              Try again
            </button>
          </div>
        ) : (
          <p role="status" className="text-sm text-muted">
            Comparing your profiles...
          </p>
        ))}
      <section aria-labelledby="interests-title" className={CARD}>
        <h2 id="interests-title" className="font-display text-lg font-semibold">
          Subjects of interest
        </h2>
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
      {/* the "key" starts the list fresh when another profile is opened. */}
      {!isOwn && <SharedGroups key={profile.id} userId={profile.id} />}
    </div>
  );
}
