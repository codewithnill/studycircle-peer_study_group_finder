// "use client" must be the very first line. choosing and sending a file happens in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows the helper that reads the status number of a failed request.
import { getErrorStatus } from "@/lib/api-error";
// borrows the photo checks and calls.
import { checkPhoto, getProfileError, removePhoto, uploadPhoto, type PhotoKind } from "@/lib/profile";

// the words used in the messages of each kind.
const WORDS = { avatar: "profile photo", cover: "cover photo" } as const;

// a "hook" is a shared piece of logic. this one holds the upload, change, and remove steps of one photo.
export function usePhotoEditor(kind: PhotoKind, onChange: (url: string | null) => void) {
  const word = WORDS[kind];
  // the chosen file that waits for "Upload", with a local address for the preview.
  const [chosen, setChosen] = useState<{ file: File; preview: string } | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // frees the preview picture when it is replaced or the page is left.
  useEffect(() => {
    if (!chosen) return;
    return () => URL.revokeObjectURL(chosen.preview);
  }, [chosen]);

  // runs when a file is picked.
  function choose(file: File | undefined) {
    if (!file) return;
    setNotice(null);
    setIsAsking(false);
    // safety: a bad file is refused at once. the server checks the file again.
    const problem = checkPhoto(file);
    setError(problem);
    setChosen(problem ? null : { file, preview: URL.createObjectURL(file) });
  }

  // drops the chosen file without sending it.
  function cancel() {
    setChosen(null);
    setError(null);
  }

  // sends the chosen file. the cover passes its cut-out file instead.
  async function upload(prepared?: File) {
    if (!chosen) return;
    setIsBusy(true);
    setError(null);
    try {
      const url = await uploadPhoto(kind, prepared ?? chosen.file);
      setChosen(null);
      setNotice(`Your ${word} was saved.`);
      onChange(url);
    } catch (caught) {
      // the preview stays, so the person can try again.
      setError(getProfileError(caught));
    } finally {
      setIsBusy(false);
    }
  }

  // opens the "are you sure?" question.
  function askRemove() {
    setError(null);
    setNotice(null);
    setIsAsking(true);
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
    setNotice(`Your ${word} was removed.`);
    onChange(null);
  }

  return {
    word,
    chosen,
    isAsking,
    isBusy,
    error,
    notice,
    choose,
    cancel,
    upload,
    askRemove,
    keep: () => setIsAsking(false),
    remove,
  };
}
