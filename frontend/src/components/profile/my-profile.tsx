// "use client" must be the very first line. this page loads data in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows the pieces of the page.
import { AccountCard } from "@/components/profile/account-card";
import { AdminShortcuts } from "@/components/profile/admin-shortcuts";
import { ProfileForm } from "@/components/profile/profile-details";
import { ProfileHero } from "@/components/profile/profile-hero";
import { ProfileProgress } from "@/components/profile/profile-progress";
import { SubjectsCard } from "@/components/profile/subjects-card";
import { SuggestedGroups } from "@/components/profile/suggested-groups";
// borrows the shared button look, error card, and loading card.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { PencilIcon } from "@/components/ui/icons";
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

// the id of the "Edit profile" button, so the focus can return to it.
const EDIT_BUTTON_ID = "profile-edit-button";

const COLUMN = "mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6";

// the page "My profile": view and edit the own profile.
export function MyProfile() {
  const { updateUser } = useAuth();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  // true right after a good save, to show a short message.
  const [isSaved, setIsSaved] = useState(false);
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
  // an admin gets shortcuts to the admin pages in place of the student parts.
  const isAdmin = profile.role === "admin";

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

  // closes the form and puts the keyboard focus back on "Edit profile".
  function closeForm() {
    setIsEditing(false);
    setTarget({ id: EDIT_BUTTON_ID });
  }

  return (
    <div className={COLUMN}>
      <ProfileHero
        profile={profile}
        tag={isAdmin ? "Administrator" : undefined}
        // admins have no completion list, so they get no tag.
        isComplete={!isAdmin && getProfileItems(profile).every((item) => item.done)}
        onPhotoChange={changePhoto}
        action={
          <button
            id={EDIT_BUTTON_ID}
            type="button"
            onClick={() => {
              setIsSaved(false);
              setIsEditing(true);
              setTarget({ id: "profile-name" });
            }}
            className={flatButtonStyles({ size: "sm" })}
          >
            <PencilIcon className="h-4 w-4" />
            Edit profile
          </button>
        }
      />

      {isSaved && (
        <p role="status" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
          Your profile was saved.
        </p>
      )}
      {isEditing && (
        <ProfileForm
          profile={profile}
          onClose={closeForm}
          onSaved={(next) => {
            setState({ status: "ready", profile: next });
            setIsSaved(true);
            closeForm();
            // the header shows the new name without a reload.
            updateUser({
              name: next.name,
              department: next.department,
              academic_year: next.academic_year,
              bio: next.bio,
            });
          }}
        />
      )}

      {isAdmin ? (
        <AdminShortcuts />
      ) : (
        <>
          {/* side by side from 1024px wide. at 100% the completeness card draws nothing, so subjects takes the full width. */}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
            <div className="flex min-w-0 flex-1 flex-col *:flex-1">
              <SubjectsCard subjects={profile.subjects} onChange={(subjects) => patch({ subjects })} />
            </div>
            <ProfileProgress items={getProfileItems(profile)} onPick={jumpTo} />
          </div>

          <SuggestedGroups subjects={profile.subjects} />
        </>
      )}

      <AccountCard profile={profile} />
    </div>
  );
}
