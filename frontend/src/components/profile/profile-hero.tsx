// "use client" must be the very first line. the photos are loaded in the browser.
"use client";

// borrows ReactNode, the type for "anything React can draw".
import type { ReactNode } from "react";
// borrows the place to drag and zoom a new cover.
import { CoverCropper } from "@/components/profile/cover-cropper";
// borrows the small menu and the save buttons that change a photo.
import { PhotoMenu, PhotoSave } from "@/components/profile/photo-control";
// borrows the round picture.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the shared "are you sure?" box.
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the hook that downloads a private photo, and the hook that changes one.
import { usePhoto } from "@/hooks/use-photo";
import { usePhotoEditor } from "@/hooks/use-photo-editor";
// borrows the word for the two kinds of photo.
import type { PhotoKind } from "@/lib/profile";
// borrows the shape of a public profile.
import type { PublicProfile } from "@/types/profile";
// borrows the shared drawn tick, so every tick looks the same.
import { CheckIcon } from "@/components/ui/icons";

type ProfileHeroProps = {
  profile: PublicProfile;
  // a word shown in place of the department and the year, for example "Administrator".
  tag?: string;
  // optional buttons shown beside the name.
  action?: ReactNode;
  // the colors of the strip shown when there is no cover photo.
  coverColors?: string;
  // given only on the own profile. it turns the photo buttons on.
  onPhotoChange?: (kind: PhotoKind, url: string | null) => void;
  // true when nothing is missing from the own profile. it shows a small tag beside the name.
  isComplete?: boolean;
};

// the small colored tag used for the department and the year.
const TAG = "max-w-full rounded-full border px-3 py-1 text-xs font-semibold wrap-break-word";

// the top banner of a profile: a clear cover, the profile photo over it, the name, and two tags.
// both profile pages use it, so they look the same.
export function ProfileHero({ profile, tag, action, onPhotoChange, isComplete = false, coverColors = "from-primary-strong/50 via-surface-raised to-electric/40" }: ProfileHeroProps) {
  // downloads both photos. a null address sends no request.
  const avatar = usePhoto(profile.avatar_url);
  const cover = usePhoto(profile.cover_url);
  // hooks must always run in the same order, so both are made even when no button is shown.
  const avatarEditor = usePhotoEditor("avatar", (url) => onPhotoChange?.("avatar", url));
  const coverEditor = usePhotoEditor("cover", (url) => onPhotoChange?.("cover", url));
  const editors = [avatarEditor, coverEditor];
  // a chosen file is shown in place of the saved photo, before it is sent.
  const avatarShown = avatarEditor.chosen?.preview ?? avatar;

  return (
    // no "overflow-hidden" here, so an open photo menu is never cut off.
    <div className="rounded-3xl border border-line bg-surface shadow-glow">
      {coverEditor.chosen ? (
        // the "key" starts the cropper fresh for every new file.
        <CoverCropper key={coverEditor.chosen.preview} editor={coverEditor} />
      ) : (
        // the same 4 by 1 shape on every screen, so the cover looks exactly as it was placed.
        <div className={`relative aspect-4/1 w-full rounded-t-3xl bg-linear-to-r ${coverColors}`}>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={`Cover photo of ${profile.name}`} className="absolute inset-0 h-full w-full rounded-t-3xl object-cover" />
          )}
          {onPhotoChange && (
            // top corner on a phone, where the cover is low. bottom corner from 640px.
            <div className="absolute top-2 right-2 flex justify-end sm:top-auto sm:right-3 sm:bottom-3">
              <PhotoMenu kind="cover" hasPhoto={profile.cover_url !== null} editor={coverEditor} />
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col items-center gap-3 px-5 pb-6 text-center sm:flex-row sm:items-start sm:gap-5 sm:px-8 sm:text-left">
        <div className="flex shrink-0 flex-col items-center gap-2">
          {/* the negative margin pulls the circle up over the cover. while a new cover is being placed,
              the circle stays below, so it does not hide the zoom controls. */}
          <div className={`relative ${coverEditor.chosen ? "mt-4" : "-mt-8 sm:-mt-16"}`}>
            <UserAvatar userId={profile.id} name={profile.name} src={avatarShown} className="h-28 w-28 text-3xl ring-4 ring-surface sm:h-32 sm:w-32" />
            {onPhotoChange && !avatarEditor.chosen && (
              <div className="absolute right-0 bottom-0">
                <PhotoMenu kind="avatar" hasPhoto={profile.avatar_url !== null} editor={avatarEditor} />
              </div>
            )}
          </div>
          {onPhotoChange && avatarEditor.chosen && (
            <div className="max-w-56">
              <PhotoSave editor={avatarEditor} />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-center gap-2 sm:items-start sm:pt-3">
          <div className="flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start">
            <h1 className="max-w-full font-display text-2xl font-bold tracking-tight wrap-break-word sm:text-3xl">{profile.name}</h1>
            {isComplete && (
              <span className="flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                <CheckIcon className="h-3.5 w-3.5" />
                Profile complete
              </span>
            )}
          </div>
          {tag ? (
            <p className={`${TAG} border-primary/40 bg-primary/10`}>{tag}</p>
          ) : (
            <ul className="flex max-w-full flex-wrap justify-center gap-2 sm:justify-start">
              {profile.department && <li className={`${TAG} border-primary/40 bg-primary/10`}>{profile.department}</li>}
              {profile.academic_year && (
                <li className={`${TAG} border-accent/40 bg-accent/10 text-accent`}>Year {profile.academic_year}</li>
              )}
            </ul>
          )}
          {/* safety: the bio is shown as plain text, so typed html never runs as code. */}
          {profile.bio && (
            <p className="max-w-3xl text-sm leading-relaxed wrap-break-word whitespace-pre-line text-muted">{profile.bio}</p>
          )}
        </div>
        {action && <div className="flex flex-wrap justify-center gap-2 sm:pt-4">{action}</div>}
      </div>

      {/* the questions and messages of the two photos, under the banner text. */}
      {onPhotoChange &&
        editors.map((editor) => (
          <div key={editor.word} className="px-5 sm:px-8">
            {editor === avatarEditor && editor.chosen && (
              <p className="pb-4 text-sm wrap-break-word text-muted">
                Preview of your new {editor.word}. It is cut from the center. Press “Save {editor.word}” to keep it.
              </p>
            )}
            {editor.isAsking && (
              <div className="pb-4">
                <ConfirmBox
                  question={`Remove your ${editor.word}?`}
                  detail="The default picture is shown in its place."
                  cancelLabel="Keep photo"
                  confirmLabel="Yes, remove"
                  busyLabel="Removing..."
                  isBusy={editor.isBusy}
                  onCancel={editor.keep}
                  onConfirm={editor.remove}
                />
              </div>
            )}
            {editor.error && (
              <p role="alert" className="pb-4 text-sm text-danger">
                {editor.error}
              </p>
            )}
            {editor.notice && (
              <p role="status" className="pb-4 text-sm text-accent">
                {editor.notice}
              </p>
            )}
          </div>
        ))}
    </div>
  );
}
