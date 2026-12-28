// "use client" must be the very first line. the popup reacts to clicks, so it runs in the browser.
"use client";

// useId makes unique names, useLayoutEffect runs code right when the popup appears or leaves,
// useRef keeps a link to a box on screen, and useState remembers a value between draws.
// "FormEvent" is only a type: it describes the event of sending a form.
import { type FormEvent, useId, useLayoutEffect, useRef, useState } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared box for longer text, with its counter.
import { TextAreaField } from "@/components/ui/form-field";
// borrows the helpers that read the status number, the message, and the field messages of a failed request.
import { getErrorMessage, getErrorStatus, getFieldErrors } from "@/lib/api-error";
// borrows the reasons, the length limit, and the call that sends the report.
import { REPORT_DETAILS_MAX, REPORT_REASONS, sendReport } from "@/lib/reports";
// borrows the report shapes. "import type" loads no running code.
import type { ReportReason, ReportTargetType } from "@/types/report";

// what the popup needs: the thing to report, and what to do on close.
type ReportDialogProps = {
  targetType: ReportTargetType;
  targetId: number | string;
  onClose: () => void;
};

/**
 * the report popup. it shows the form first, then "report sent" or "already reported".
 */
export function ReportDialog({ targetType, targetId, onClose }: ReportDialogProps) {
  // points at the <dialog> box, to open and close it.
  const dialogRef = useRef<HTMLDialogElement>(null);
  // a unique start for the ids, so two popups never share a name.
  const id = useId();
  // the chosen reason, or null before a choice.
  const [reason, setReason] = useState<ReportReason | null>(null);
  // the typed details.
  const [details, setDetails] = useState("");
  // which view is on screen.
  const [view, setView] = useState<"form" | "sent" | "duplicate">("form");
  // true while the request runs.
  const [isSending, setIsSending] = useState(false);
  // the three places where an error can show.
  const [reasonError, setReasonError] = useState("");
  const [detailsErrors, setDetailsErrors] = useState<string[]>([]);
  const [formError, setFormError] = useState("");

  // opens the popup when it appears, and closes it when it leaves.
  // "showModal" darkens the page, keeps the "tab" key inside, and puts the popup above everything, the chat too.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    // closing here gives the keyboard focus back to the button that opened the popup.
    return () => dialog?.close();
  }, []);

  // checks the form and sends it.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from loading the page again.
    event.preventDefault();
    // old messages go away first.
    setReasonError("");
    setDetailsErrors([]);
    setFormError("");

    // a reason is always needed. the cursor moves to the first choice.
    if (reason === null) {
      setReasonError("Choose what is wrong");
      document.getElementById(`${id}-${REPORT_REASONS[0].value}`)?.focus();
      return;
    }

    // spaces at both ends are removed.
    const text = details.trim();
    // "other" says nothing by itself, so words are needed.
    if (reason === "other" && text === "") {
      setDetailsErrors(["Please explain what is wrong"]);
      document.getElementById(`${id}-details`)?.focus();
      return;
    }

    setIsSending(true);
    try {
      // empty details are left out of the request.
      await sendReport({ target_type: targetType, target_id: targetId, reason, details: text || undefined });
      setView("sent");
    } catch (error) {
      // 409 means an open report of this person already exists. own words are shown in place of the server's.
      if (getErrorStatus(error) === 409) {
        setView("duplicate");
        return;
      }
      // a problem with the details shows under that box. every other problem shows in one red box.
      const fieldMessages = getFieldErrors(error).details;
      if (fieldMessages) setDetailsErrors(fieldMessages);
      else setFormError(getErrorMessage(error));
    } finally {
      setIsSending(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      // "cancel" happens on the "escape" key. the popup is closed by the parent, not by the browser.
      onCancel={(event) => {
        event.preventDefault();
        if (!isSending) onClose();
      }}
      // covers a browser that closes the popup by itself.
      onClose={() => {
        if (!dialogRef.current?.open) onClose();
      }}
      // stops "escape" here, so the chat window behind does not close too.
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border border-primary/70 bg-surface p-0 text-left text-sm font-normal whitespace-normal text-foreground shadow-glow backdrop:bg-black/70"
    >
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        {/* the title and the close button. */}
        <div className="flex items-start justify-between gap-3">
          <h2 id={`${id}-title`} className="font-display text-lg font-semibold">
            {view === "sent" ? "Report sent" : `Report ${targetType}`}
          </h2>
          <button type="button" onClick={onClose} disabled={isSending} aria-label="Close"
            className="rounded-lg px-2 text-lg text-muted hover:text-foreground disabled:opacity-50">
            ✕
          </button>
        </div>

        {view === "sent" && (
          <>
            <p role="status" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3">
              Thank you. An admin will check it.
            </p>
            <button type="button" onClick={onClose} className={`${buttonStyles({ size: "sm" })} self-end`}>
              Done
            </button>
          </>
        )}

        {view === "duplicate" && (
          <>
            <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3">
              You have already reported this. Please wait while it is checked.
            </p>
            <button type="button" onClick={onClose} className={`${buttonStyles({ variant: "outline", size: "sm" })} self-end`}>
              Close
            </button>
          </>
        )}

        {view === "form" && (
          // "noValidate" turns off the browser's own messages, so the shared red lines are used.
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <p className="text-xs text-muted">Only admins see who sent a report.</p>

            {/* a "fieldset" groups the choices, and its "legend" is the question. */}
            <fieldset aria-describedby={reasonError ? `${id}-reason-error` : undefined} className="flex flex-col gap-2">
              <legend className="mb-2 font-medium">What is wrong?</legend>
              {REPORT_REASONS.map((item) => (
                // the whole row is the label, so a click anywhere picks the choice.
                <label key={item.value}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-background/60 px-3.5 py-2.5 hover:border-primary/60 has-checked:border-primary has-checked:bg-primary/10">
                  <input
                    id={`${id}-${item.value}`}
                    type="radio"
                    name={`${id}-reason`}
                    checked={reason === item.value}
                    onChange={() => {
                      setReason(item.value);
                      setReasonError("");
                      setDetailsErrors([]);
                    }}
                    className="h-4.5 w-4.5 shrink-0 appearance-none rounded-full border-2 border-muted/60 checked:border-[5px] checked:border-primary checked:bg-white"
                  />
                  {item.label}
                </label>
              ))}
              {reasonError && (
                <p id={`${id}-reason-error`} role="alert" className="text-xs text-danger">
                  {reasonError}
                </p>
              )}
            </fieldset>

            <TextAreaField
              id={`${id}-details`}
              label="More details"
              optional={reason !== "other"}
              rows={3}
              placeholder={reason === "other" ? "Write what is wrong" : "Add anything that helps the admin"}
              value={details}
              maxLength={REPORT_DETAILS_MAX}
              errors={detailsErrors}
              onChange={(event) => setDetails(event.target.value)}
            />

            {formError && (
              <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-danger">
                {formError}
              </p>
            )}

            {/* the quiet choice comes first. */}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} disabled={isSending} className={buttonStyles({ variant: "outline", size: "sm" })}>
                Cancel
              </button>
              <button type="submit" disabled={isSending} className={buttonStyles({ size: "sm" })}>
                {isSending ? "Sending..." : "Send report"}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
