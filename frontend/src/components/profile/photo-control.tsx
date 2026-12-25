// "use client" must be the very first line. choosing and sending a file happens in the browser.
"use client";

// borrows useEffect (run after drawing), useRef (keep a link to an element), and useState (remember a value).
import { useEffect, useRef, useState } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared "are you sure?" box.
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the helper that reads the status number of a failed request.
import { getErrorStatus } from "@/lib/api-error";
// borrows the photo checks and calls.
import {
  checkPhoto,
  getProfileError,
  PROFILE_TARGETS,
  removePhoto,
  uploadPhoto,
  type PhotoKind,
} from "@/lib/profile";

// the words and the preview shape of each kind.
const TEXT = {
  avatar: { title: "Profile photo", word: "profile photo", preview: "aspect-square w-32 rounded-full", shape: "a square" },
  cover: { title: "Cover photo", word: "cover photo", preview: "aspect-3/1 w-full rounded-xl", shape: "a wide strip" },
} as const;

type PhotoControlProps = {
  kind: PhotoKind;
  hasPhoto: boolean;
  // tells the page the new address, or null after a removal.
  onChange: (url: string | null) => void;
};

// upload, change, and remove one of the two photos.
export function PhotoControl({ kind, hasPhoto, onChange }: PhotoControlProps) {
  const text = TEXT[kind];
  // the hidden file box. the styled button opens it.
  const inputRef = useRef<HTMLInputElement>(null);
  // the chosen file that waits for "Upload", with a local address for the preview.
  const [chosen, setChosen] = useState<{ file: File; preview: string } | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // frees the preview picture when it is replaced or the piece leaves the screen.
  useEffect(() => {
    if (!chosen) return;
    return () => URL.revokeObjectURL(chosen.preview);
  }, [chosen]);

  // runs when a file is picked.
  function choose(file: File | undefined) {
    if (!file) return;
    setNotice(null);
    setIsAsking(false);
    // a bad file is refused at once, before anything is sent.
    const problem = checkPhoto(file);
    setError(problem);
    setChosen(problem ? null : { file, preview: URL.createObjectURL(file) });
  }

  // sends the chosen file.
  async function upload() {
    if (!chosen) return;
    setIsBusy(true);
    setError(null);
    try {
      const url = await uploadPhoto(kind, chosen.file);
      setChosen(null);
      setNotice(`Your ${text.word} was saved.`);
      onChange(url);
    } catch (caught) {
      // the preview stays, so the person can try again.
      setError(getProfileError(caught));
    } finally {
      setIsBusy(false);
    }
  }

  // removes the saved photo after the confirm question.
  async function remove() {
    setIsBusy(true);
    setError(null);
    try {
      await removePhoto(kind);
    } catch (caught) {
      // 404 means the photo is already gone, which is the wanted result.
      if (getErrorStatus(caught) !== 404) {
        setError(getProfileError(caught));
        setIsBusy(false);
        setIsAsking(false);
        return;
      }
    }
    setIsBusy(false);
    setIsAsking(false);
    setNotice(`Your ${text.word} was removed.`);
    onChange(null);
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h3 className="text-sm font-semibold">{text.title}</h3>

      {/* safety: "accept" only filters the file window. the check above and the server do the real work. */}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg"
        className="hidden"
        onChange={(event) => {
          choose(event.target.files?.[0]);
          // emptied, so the same file can be picked again.
          event.target.value = "";
        }}
      />

      {chosen ? (
        <>
          {/* "object-cover" cuts from the center, the same way the server does. */}
          <div className={`overflow-hidden border border-line ${text.preview}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={chosen.preview} alt={`Preview of your new ${text.word}`} className="h-full w-full object-cover" />
          </div>
          <p className="text-xs wrap-break-word text-muted">
            Preview of {chosen.file.name}. It is cut from the center to {text.shape}.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={upload} disabled={isBusy} className={buttonStyles({ size: "sm" })}>
              {isBusy ? "Uploading..." : "Upload"}
            </button>
            <button
              type="button"
              onClick={() => {
                setChosen(null);
                setError(null);
              }}
              disabled={isBusy}
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              Cancel
            </button>
          </div>
        </>
      ) : isAsking ? (
        <ConfirmBox
          question={`Remove your ${text.word}?`}
          detail="The default picture is shown in its place."
          cancelLabel="Keep photo"
          confirmLabel="Yes, remove"
          busyLabel="Removing..."
          isBusy={isBusy}
          onCancel={() => setIsAsking(false)}
          onConfirm={remove}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            id={PROFILE_TARGETS[kind]}
            type="button"
            onClick={() => inputRef.current?.click()}
            aria-describedby="photo-rules"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            {hasPhoto ? `Change ${text.word}` : `Upload ${text.word}`}
          </button>
          {hasPhoto && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setNotice(null);
                setIsAsking(true);
              }}
              aria-label={`Remove ${text.word}`}
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              Remove
            </button>
          )}
        </div>
      )}

      {/* the two message places. screen readers read them when they appear. */}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-accent">
          {notice}
        </p>
      )}
    </div>
  );
}
