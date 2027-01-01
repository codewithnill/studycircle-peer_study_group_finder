// "use client" must be the very first line. this popup runs in the browser.
"use client";

// borrows the one message box of the app, and the type of its picture names.
import { MessagePopup, type PopupIcon } from "@/components/ui/message-popup";

// what the popup needs: the words, whether the request runs, and the two answers.
type ConfirmDialogProps = {
  title: string;
  detail: string;
  icon?: PopupIcon;
  confirmLabel: string;
  busyLabel: string;
  isBusy: boolean;
  // the words of a failure, or an empty text.
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * the "are you sure?" popup for an action that removes something, with a line for a failure.
 */
export function ConfirmDialog({ error, ...popup }: ConfirmDialogProps) {
  return (
    // "...popup" hands all the other props on, unchanged.
    <MessagePopup {...popup}>
      {/* "role=alert" makes a screen reader say the failure at once. */}
      {error ? (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-danger">
          {error}
        </p>
      ) : null}
    </MessagePopup>
  );
}
