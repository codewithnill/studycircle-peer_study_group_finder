// "use client" must be the very first line. this page loads data in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows the pieces of the page.
import { PhotoControl } from "@/components/profile/photo-control";
import { ProfileDetails } from "@/components/profile/profile-details";
import { ProfileHero } from "@/components/profile/profile-hero";
import { ProfileProgress } from "@/components/profile/profile-progress";
import { SubjectsCard } from "@/components/profile/subjects-card";
// borrows the shared error and loading cards.
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows "who is logged in", to update the header after a rename.
import { useAuth } from "@/hooks/use-auth";
// borrows the profile calls and helpers.
import {
  getOwnProfile,
  getProfileError,
  getProfileItems,
  PHOTO_CHANGED_EVENT,
  PROFILE_TARGETS,
  type PhotoKind,
  type ProfileItem,
} from "@/lib/profile";
// borrows the shape of the own profile.
import type { OwnProfile } from "@/types/profile";

type State =
  | { status: "loading" }
  | { status: "ready"; profile: OwnProfile }
  | { status: "error"; message: string };

const COLUMN = "mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 sm:px-6";

// the page "My profile": view and edit the own profile.
export function MyProfile() {
  const { updateUser } = useAuth();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  // the place to jump to. a new object each time, so a second press jumps again.
  const [target, setTarget] = useState<{ id: string } | null>(null);

  useEffect(() => {
    let ignore = false;
    getOwnProfile()
      .then((profile) => {
        if (!ignore) setState({ status: "ready", profile });
      })
      .catch((caught: unknown) => {
        if (!ignore) setState({ status: "error", message: getProfileError(caught) });
      });
    return () => {
      ignore = true;
    };
  }, [attempt]);

  // runs after the screen is drawn, so a freshly opened form already exists.
  useEffect(() => {
    if (!target) return;
    const element = document.getElementById(target.id);
    element?.scrollIntoView({ block: "center" });
    // the scroll is done above, so focus must not scroll again.
    element?.focus({ preventScroll: true });
  }, [target]);

  if (state.status === "loading") {
    return (
      <div className={COLUMN}>
        <LoadingState label="Loading your profile..." />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className={COLUMN}>
        <ErrorState
          title="Could not load your profile"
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

  // changes some fields of the profile on screen.
  function patch(changes: Partial<OwnProfile>) {
    setState((current) =>
      current.status === "ready" ? { status: "ready", profile: { ...current.profile, ...changes } } : current,
    );
  }

  // runs after an upload or a removal.
  function changePhoto(kind: PhotoKind, url: string | null) {
    patch({ [`${kind}_url`]: url });
    // tells the header to load the new circle.
    if (kind === "avatar") window.dispatchEvent(new Event(PHOTO_CHANGED_EVENT));
  }

  // opens the right place for a missing item.
  function jumpTo(key: ProfileItem["key"]) {
    // three of the items live inside the edit form.
    if (key === "department" || key === "year" || key === "bio") setIsEditing(true);
    setTarget({ id: PROFILE_TARGETS[key] });
  }

  return (
    <div className={COLUMN}>
      <ProfileHero profile={profile} />
      <ProfileProgress items={getProfileItems(profile)} onPick={jumpTo} />

      <section aria-labelledby="photos-title" className="flex flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-6">
        <div>
          <h2 id="photos-title" className="font-display text-lg font-semibold">
            Photos
          </h2>
          <p id="photo-rules" className="text-sm text-muted">
            PNG or JPEG, up to 5 MB each. Every logged-in student can see them. Hidden details, such as the place a
            photo was taken, are removed.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <PhotoControl kind="avatar" hasPhoto={profile.avatar_url !== null} onChange={(url) => changePhoto("avatar", url)} />
          <PhotoControl kind="cover" hasPhoto={profile.cover_url !== null} onChange={(url) => changePhoto("cover", url)} />
        </div>
      </section>

      <ProfileDetails
        profile={profile}
        isEditing={isEditing}
        onEdit={() => setIsEditing(true)}
        onClose={() => setIsEditing(false)}
        onSaved={(next) => {
          setState({ status: "ready", profile: next });
          setIsEditing(false);
          // the header shows the new name without a reload.
          updateUser({
            name: next.name,
            department: next.department,
            academic_year: next.academic_year,
            bio: next.bio,
          });
        }}
      />

      <SubjectsCard subjects={profile.subjects} onChange={(subjects) => patch({ subjects })} />
    </div>
  );
}
