// "use client" must be the very first line. this page loads data in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows the router, to move to another page from code.
import { useRouter } from "next/navigation";
// borrows the card look, the icon, and the colors of the study hub.
import { COLOR_CARD, HubIcon, STAT_COLORS, tint, TopStrip } from "@/components/dashboard/hub-look";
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
import { flatButtonStyles } from "@/components/ui/button-styles";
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
// borrows the small drawings of the buttons.
import { RetryIcon, SearchIcon, CheckIcon } from "@/components/ui/icons";

type State =
  | { status: "loading" }
  | { status: "ready"; profile: PublicProfile }
  | { status: "not-found" }
  | { status: "error"; message: string };

// a user id is a whole number above zero.
const USER_ID_PATTERN = /^[1-9][0-9]*$/;

const COLUMN = "mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6";
const CARD = `${COLOR_CARD} flex flex-col gap-4 p-6`;
// the colors of the subject chips. they repeat in this order. color is decoration only.
const CHIP_COLORS = [STAT_COLORS.cyan, STAT_COLORS.violet, STAT_COLORS.pink, STAT_COLORS.green, STAT_COLORS.amber, STAT_COLORS.blue];

/**
 * the address /users/[id]. an admin gets the page with records and numbers.
 * everyone else gets the public profile.
 * safety: this only chooses what to draw. the server refuses the admin data to anyone else.
 */
export function PublicProfileView({ userId }: { userId: string }) {
  const { user } = useAuth();
  // the own address goes on to the view below, which sends every person to "my profile".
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
  // nobody has a public page of their own to look at. "my profile" is enough.
  const isOwn = user !== null && user !== undefined && String(user.id) === userId;
  const router = useRouter();

  // sends a person from their own public address to "my profile".
  // "replace" keeps the back button from coming here again.
  useEffect(() => {
    if (isOwn) router.replace("/profile");
  }, [isOwn, router]);

  // loads the own profile. not needed on the own address.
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
    // nothing is asked for on the own address.
    if (!isValidId || isOwn) return;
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
  }, [userId, isValidId, isOwn, attempt]);

  // nothing of the public page is drawn while a person is being sent away.
  if (state.status === "loading" || isOwn) {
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
          action={{ icon: <SearchIcon className="h-4 w-4" />, label: "Find groups", href: "/groups" }}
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
        // students can report this person. the server protects the data itself.
        action={<ReportButton targetType="user" targetId={profile.id} ownerId={profile.id} label="Report user" />}
      />
      {/* compares the two people. the own profile must arrive first. */}
      {own ? (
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
            className={flatButtonStyles({ variant: "outline", size: "sm" })}
          >
            <RetryIcon className="h-4 w-4 text-accent" />
            Try again
          </button>
        </div>
      ) : (
        <p role="status" className="text-sm text-muted">
          Comparing your profiles...
        </p>
      )}
      <section aria-labelledby="interests-title" style={tint(STAT_COLORS.cyan)} className={CARD}>
        <TopStrip />
        <div className="flex flex-wrap items-center gap-3">
          {/* the icon square is decoration only. */}
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[rgba(var(--c),0.4)] bg-[rgba(var(--c),0.16)] text-[rgb(var(--c))]">
            <HubIcon name="book" className="h-5 w-5" />
          </span>
          <h2 id="interests-title" className="min-w-0 flex-1 font-display text-lg font-semibold">
            Subjects of interest
          </h2>
          <p className="rounded-full bg-[rgb(var(--c))] px-2.5 py-0.5 text-xs font-bold text-background">{profile.subjects.length}</p>
        </div>
        {profile.subjects.length === 0 ? (
          <p className="text-sm text-muted">No subjects yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {profile.subjects.map((subject, index) => {
              const isShared = ownIds.includes(subject.id);
              return (
                <li
                  key={subject.id}
                  style={tint(CHIP_COLORS[index % CHIP_COLORS.length])}
                  // a shared subject has a full color edge and bold words.
                  className={`max-w-full rounded-full border bg-[rgba(var(--c),0.16)] px-3 py-1.5 text-sm wrap-break-word ${
                    isShared ? "border-[rgb(var(--c))] font-bold" : "border-[rgba(var(--c),0.45)] font-medium"
                  }`}
                >
                  {/* a tick as well as a color, so the mark does not depend on color alone. */}
                  {isShared && <CheckIcon className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />}
                  {subject.name}
                  {isShared && <span className="sr-only"> (you have this too)</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {/* the "key" starts the list fresh when another profile is opened. */}
      <SharedGroups key={profile.id} userId={profile.id} />
    </div>
  );
}
