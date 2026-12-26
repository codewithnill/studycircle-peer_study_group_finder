// "use client" must be the very first line. the buttons of this box react to clicks in the browser.
"use client";

// useId makes an id that is different for every box, so the question can be linked to its group.
import { useId } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";

// the props: the words of the box, whether the request is running, and the two answers.
type ConfirmBoxProps = {
  question: string;
  detail?: string;
  cancelLabel: string;
  confirmLabel: string;
  busyLabel: string;
  isBusy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  // "danger" paints the box red, for an action that cannot be undone.
  tone?: "danger";
};

/**
 * the "are you sure?" step. it opens inside the card, not as a popup (design system, part 17).
 * the quiet choice comes first, so a fast second click does no harm.
 */
export function ConfirmBox({
  question,
  detail,
  cancelLabel,
  confirmLabel,
  busyLabel,
  isBusy,
  onCancel,
  onConfirm,
  tone,
}: ConfirmBoxProps) {
  // the id of the question line.
  const questionId = useId();

  return (
    // "group" with a label tells a screen reader that these buttons answer this question.
    <div role="group" aria-labelledby={questionId} className={`flex flex-col gap-3 rounded-xl border p-4 ${tone === "danger" ? "border-danger/40 bg-danger/5" : "border-line bg-background/60"}`}>
      <div className="flex flex-col gap-1">
        <p id={questionId} className="text-sm font-semibold wrap-break-word">
          {question}
        </p>
        {/* the extra line explains what will happen. */}
        {detail && <p className="text-sm wrap-break-word text-muted">{detail}</p>}
      </div>
      {/* "flex-wrap" lets the buttons drop to a new line on a narrow phone. */}
      <div className="flex flex-wrap gap-2">
        {/* "autoFocus" puts the keyboard on the safe choice. */}
        <button type="button" autoFocus onClick={onCancel} disabled={isBusy} className={buttonStyles({ variant: "ghost", size: "sm" })}>
          {cancelLabel}
        </button>
        {/* the button is off while the request runs, so it cannot be sent twice. */}
        <button type="button" onClick={onConfirm} disabled={isBusy} className={`${buttonStyles({ variant: "outline", size: "sm" })} ${tone === "danger" ? "border-danger/50! text-danger!" : ""}`}>
          {isBusy ? busyLabel : confirmLabel}
        </button>
      </div>
    </div>
  );
}
