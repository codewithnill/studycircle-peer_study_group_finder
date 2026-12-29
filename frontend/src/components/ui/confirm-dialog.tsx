// "use client" must be the very first line. this popup runs in the browser.
"use client";

// useId links the words to the popup. useLayoutEffect opens it before it is painted. useRef holds it.
import { useId, useLayoutEffect, useRef } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";

// what the popup needs: the words, whether the request runs, and the two answers.
type ConfirmDialogProps = {
  title: string;
  detail: string;
  confirmLabel: string;
  busyLabel: string;
  isBusy: boolean;
  // the words of a failure, or an empty text.
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * the "are you sure?" popup for an action that removes something. it looks like the popups of the admin pages.
 * "dialog" is the html popup. the browser keeps the keyboard inside it.
 */
export function ConfirmDialog({ title, detail, confirmLabel, busyLabel, isBusy, error, onCancel, onConfirm }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // a unique start for the ids.
  const id = useId();

  // "showModal" darkens the page behind.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-detail`}
      // the escape key.
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onCancel();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-sm overflow-y-auto rounded-2xl border border-primary/70 bg-surface p-5 text-sm text-foreground shadow-glow backdrop:bg-black/70"
    >
      <div className="flex flex-col gap-3">
        <h2 id={`${id}-title`} className="font-display text-base font-semibold wrap-anywhere">
          {title}
        </h2>
        <p id={`${id}-detail`} className="text-muted wrap-anywhere">
          {detail}
        </p>
        {error && (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {/* "autoFocus" puts the keyboard on the safe choice. */}
          <button type="button" autoFocus onClick={onCancel} disabled={isBusy} className={buttonStyles({ variant: "outline", size: "sm" })}>
            Cancel
          </button>
          {/* off while the request runs, so it cannot be sent twice. */}
          <button type="button" onClick={onConfirm} disabled={isBusy} className={buttonStyles({ variant: "danger", size: "sm" })}>
            {isBusy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
