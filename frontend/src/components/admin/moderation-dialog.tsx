// "use client" must be the very first line. the popup reacts to clicks, so it runs in the browser.
"use client";

// useId makes unique names, and useState remembers a value between draws.
import { useId, useState } from "react";
// borrows the one message box of the app, and the shared text box.
import { MessagePopup } from "@/components/ui/message-popup";
import { TextAreaField } from "@/components/ui/form-field";
// borrows the helpers that read a failed request.
import { getErrorMessage, getErrorStatus, getFieldErrors } from "@/lib/api-error";

// the same limit as the server: 500 characters.
const REASON_MAX = 500;

// everything that is different from one question to the next.
export type ModerationQuestion = {
  title: string;
  detail: string;
  // an extra red line, for something that cannot be undone.
  warning?: string;
  confirmLabel: string;
  busyLabel: string;
  // the line shown on the page after it worked.
  doneMessage: string;
  danger?: boolean;
  needsReason: boolean;
  // sends the request.
  run: (reason: string) => Promise<unknown>;
};

// what the popup needs: the question, what to do on cancel, and what to do at the end.
type ModerationDialogProps = {
  question: ModerationQuestion;
  onClose: () => void;
  onDone: (message: string) => void;
};

/**
 * the "are you sure?" popup of the admin actions, with a reason box when the server asks for one.
 * safety: the server checks the admin role again on every request. this popup only asks first.
 */
export function ModerationDialog({ question, onClose, onDone }: ModerationDialogProps) {
  // a unique start for the ids.
  const id = useId();
  // the typed reason.
  const [reason, setReason] = useState("");
  // true while the request runs.
  const [isBusy, setIsBusy] = useState(false);
  // the two places where an error can show.
  const [reasonErrors, setReasonErrors] = useState<string[]>([]);
  const [formError, setFormError] = useState("");

  // checks the reason and sends the request.
  async function confirm() {
    // old messages go away first.
    setReasonErrors([]);
    setFormError("");
    const text = reason.trim();
    if (question.needsReason && text === "") {
      setReasonErrors(["Please write a short reason"]);
      document.getElementById(`${id}-reason`)?.focus();
      return;
    }

    setIsBusy(true);
    try {
      await question.run(text);
      onDone(question.doneMessage);
    } catch (failure) {
      const status = getErrorStatus(failure);
      // 404 and 409 mean the row changed in the meantime, for example in another tab.
      // the server's words are shown and the list loads again.
      if (status === 404 || status === 409) {
        onDone(getErrorMessage(failure));
        return;
      }
      const fieldMessages = getFieldErrors(failure).reason;
      if (fieldMessages) setReasonErrors(fieldMessages);
      else setFormError(getErrorMessage(failure));
      setIsBusy(false);
    }
  }

  return (
    <MessagePopup
      title={question.title}
      detail={
        <>
          {question.detail}
          {question.warning && <strong className="font-semibold text-danger"> {question.warning}</strong>}
        </>
      }
      tone={question.danger ? "danger" : "primary"}
      confirmLabel={question.confirmLabel}
      busyLabel={question.busyLabel}
      isBusy={isBusy}
      onCancel={onClose}
      onConfirm={() => void confirm()}
    >
      {question.needsReason || formError ? (
        <>
          {question.needsReason && (
            <TextAreaField
              id={`${id}-reason`}
              label="Reason"
              rows={2}
              placeholder="Why this is needed"
              value={reason}
              maxLength={REASON_MAX}
              errors={reasonErrors}
              errorIcon
              onChange={(event) => setReason(event.target.value)}
            />
          )}
          {formError && (
            <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-danger">
              {formError}
            </p>
          )}
        </>
      ) : null}
    </MessagePopup>
  );
}
