// "use client" must be the very first line. the buttons react to clicks in the browser.
"use client";

// borrows useEffect (run after drawing), useId (make a unique id), useRef (keep a link to an element),
// and useState (remember a value).
import { useEffect, useId, useRef, useState } from "react";
// borrows the shared button look.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the pictures of the "upload" and "remove" rows.
import { CheckIcon, CloseIcon, TrashIcon, UploadIcon } from "@/components/ui/icons";
// borrows the shape of the photo logic. "typeof" reads it from the hook, so the two always match.
import type { usePhotoEditor } from "@/hooks/use-photo-editor";
// borrows the ids used by the completeness card to jump to a button.
import { PROFILE_TARGETS, type PhotoKind } from "@/lib/profile";
// borrows the shared menu looks, so every menu looks the same.
import { MENU_BOX, MENU_ITEM, MENU_DANGER } from "@/components/ui/row-menu";

type PhotoMenuProps = {
  kind: PhotoKind;
  hasPhoto: boolean;
  editor: ReturnType<typeof usePhotoEditor>;
};

// a dark see-through backing keeps the words readable on top of any photo.
const BACKING = "rounded-md bg-background/85";
// the small camera drawing.
function CameraIcon({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={`h-4.5 w-4.5 ${className}`}>
      <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z" />
    </svg>
  );
}

// one small button that opens "change" and "remove". the cover shows words, the profile photo shows a camera.
export function PhotoMenu({ kind, hasPhoto, editor }: PhotoMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  // the hidden file box. a menu row opens it.
  const inputRef = useRef<HTMLInputElement>(null);
  // the whole menu, to notice a click outside it.
  const boxRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const isCover = kind === "cover";

  // while the menu is open, a click outside or the Escape key closes it.
  useEffect(() => {
    if (!isOpen) return;
    function handlePointer(event: PointerEvent) {
      if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      // the keyboard goes back to the button that opened the menu.
      triggerRef.current?.focus();
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  return (
    <div ref={boxRef} className="relative">
      {/* safety: "accept" only filters the file window. the check in the hook and the server do the real work. */}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg"
        className="hidden"
        onChange={(event) => {
          editor.choose(event.target.files?.[0]);
          // emptied, so the same file can be picked again.
          event.target.value = "";
        }}
      />

      <span className={isCover ? `block ${BACKING}` : "block"}>
        <button
          ref={triggerRef}
          id={PROFILE_TARGETS[kind]}
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={isCover ? undefined : "Edit profile photo"}
          disabled={editor.isBusy}
          onClick={() => setIsOpen((open) => !open)}
          className={
            isCover
              ? flatButtonStyles({ variant: "outline", size: "sm" })
              : "flex h-10 w-10 items-center justify-center rounded-full border-2 border-primary/60 bg-surface text-foreground transition hover:border-accent hover:text-accent"
          }
        >
          <CameraIcon className={isCover ? "text-accent" : ""} />
          {isCover && "Edit cover"}
        </button>
      </span>

      {isOpen && (
        <div
          id={panelId}
          // from 640px the cover button sits at the bottom of the cover, so its menu opens upwards. others open downwards.
          className={`absolute z-20 w-56 text-left text-foreground ${MENU_BOX} ${
            isCover ? "top-full right-0 mt-2 sm:top-auto sm:bottom-full sm:mt-0 sm:mb-2" : "top-full left-1/2 mt-2 -translate-x-1/2"
          }`}
        >
          <button
            type="button"
            className={MENU_ITEM}
            onClick={() => {
              setIsOpen(false);
              inputRef.current?.click();
            }}
          >
            {/* a camera for changing a photo, and an upward arrow for the first upload. */}
            {hasPhoto ? <CameraIcon /> : <UploadIcon className="h-4.5 w-4.5" />}
            {hasPhoto ? "Change photo" : "Upload photo"}
          </button>
          {hasPhoto && (
            <button
              type="button"
              className={`${MENU_ITEM} ${MENU_DANGER}`}
              onClick={() => {
                setIsOpen(false);
                editor.askRemove();
              }}
            >
              <TrashIcon className="h-4.5 w-4.5" />
              Remove photo
            </button>
          )}
          <p className="border-t border-line px-3 pt-2 pb-1 text-xs text-muted">PNG or JPEG, up to 5 MB.</p>
        </div>
      )}
    </div>
  );
}

// after a file is chosen, these two buttons keep it or drop it.
export function PhotoSave({ editor }: { editor: ReturnType<typeof usePhotoEditor> }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <button type="button" autoFocus onClick={() => editor.upload()} disabled={editor.isBusy} className={flatButtonStyles({ size: "sm" })}>
        <CheckIcon className="h-4 w-4" />
        {editor.isBusy ? "Uploading..." : `Save ${editor.word}`}
      </button>
      <span className={BACKING}>
        <button
          type="button"
          onClick={editor.cancel}
          disabled={editor.isBusy}
          className={flatButtonStyles({ variant: "outline", size: "sm" })}
        >
          <CloseIcon className="h-4 w-4 text-danger" />
          Cancel
        </button>
      </span>
    </div>
  );
}
