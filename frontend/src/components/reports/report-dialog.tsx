// "use client" must be the very first line. the popup reacts to clicks, so it runs in the browser.
"use client";

// useId makes unique names, useLayoutEffect runs code right when the popup appears or leaves,
// useRef keeps a link to a box on screen, and useState remembers a value between draws.
// "FormEvent" is only a type: it describes the event of sending a form.
import { type FormEvent, useId, useLayoutEffect, useRef, useState } from "react";
// borrows the check that tells whether a failed request got no answer at all.
import { isAxiosError } from "axios";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared top part of every popup.
import { PopupTop } from "@/components/ui/message-popup";
// borrows the shared box for longer text, with its counter.
import { TextAreaField } from "@/components/ui/form-field";
// borrows the pictures of the message boxes.
import { CheckIcon, ClockIcon, CloseIcon, NoConnectionIcon, NotFoundIcon, SendIcon, WarningIcon } from "@/components/ui/icons";
// borrows the helpers that read the status number, the message, and the field messages of a failed request.
import { getErrorMessage, getErrorStatus, getFieldErrors } from "@/lib/api-error";
// borrows the reasons, the length limit, and the call that sends the report.
import { REPORT_DETAILS_MAX, REPORT_REASONS, sendReport } from "@/lib/reports";
// borrows the report shapes. "import type" loads no running code.
import type { ReportReason, ReportTargetType } from "@/types/report";
// borrows the shared close button, so every popup closes the same way.
import { CloseButton } from "@/components/ui/close-button";

// what the popup needs: the thing to report, and what to do on close.
type ReportDialogProps = {
  targetType: ReportTargetType;
  targetId: number | string;
  onClose: () => void;
};

// the looks and words of the three full message boxes. each tailwind class is written in full.
const RESULTS = {
  sent: {
    title: "Report sent",
    text: "Thank you. An admin will check it.",
    Icon: CheckIcon,
    border: "border-accent/50",
    bar: "bg-accent",
    ring: "bg-accent/15 text-accent ring-accent/5",
  },
  duplicate: {
    title: "Already reported",
    text: "You have already reported this. Please wait while it is checked.",
    Icon: ClockIcon,
    border: "border-primary/60",
    bar: "bg-primary",
    ring: "bg-primary/15 text-primary ring-primary/5",
  },
  missing: {
    title: "Not found",
    text: "What you are reporting does not exist.",
    Icon: NotFoundIcon,
    border: "border-danger/50",
    bar: "bg-danger",
    ring: "bg-danger/15 text-danger ring-danger/5",
  },
};

// one problem that stops the sending: a picture, a title, and the words.
type Problem = { kind: "wait" | "offline" | "other"; title: string; text: string };

// the picture of each kind of problem.
const PROBLEM_ICONS = { wait: ClockIcon, offline: NoConnectionIcon, other: WarningIcon };

/**
 * the report popup. it shows the form first, then "report sent", "already reported", or "not found".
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
  const [view, setView] = useState<"form" | keyof typeof RESULTS>("form");
  // true while the request runs.
  const [isSending, setIsSending] = useState(false);
  // the three places where an error can show.
  const [reasonError, setReasonError] = useState("");
  const [detailsErrors, setDetailsErrors] = useState<string[]>([]);
  const [problem, setProblem] = useState<Problem | null>(null);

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
    setProblem(null);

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
      const status = getErrorStatus(error);
      // 409 means an open report of this person already exists. own words are shown in place of the server's.
      if (status === 409) {
        setView("duplicate");
        return;
      }
      // 404 means the thing was deleted, or cannot be seen by this person.
      if (status === 404) {
        setView("missing");
        return;
      }
      // a problem with the details shows under that box.
      const fieldMessages = getFieldErrors(error).details;
      if (fieldMessages) {
        setDetailsErrors(fieldMessages);
        return;
      }
      // every other problem shows in one box above the buttons, and the form keeps the typed words.
      const text = getErrorMessage(error);
      // 429 means too many requests in a short time.
      if (status === 429) setProblem({ kind: "wait", title: "Please wait a moment", text });
      // a request without any answer: the server is down, or the internet is gone.
      else if (isAxiosError(error) && !error.response) setProblem({ kind: "offline", title: "No connection", text });
      else setProblem({ kind: "other", title: "Report not sent", text });
    } finally {
      setIsSending(false);
    }
  }

  // the full message box to show, or null while the form is on screen.
  const result = view === "form" ? null : RESULTS[view];
  // the picture of the current problem. the capital letter lets react draw it as a part.
  const ProblemIcon = problem ? PROBLEM_ICONS[problem.kind] : null;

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
      className={`m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md flex-col overflow-hidden open:flex rounded-2xl border ${result ? result.border : "border-primary/70"} bg-surface p-0 text-left text-sm font-normal whitespace-normal text-foreground shadow-glow backdrop:bg-black/70`}
    >
      {result ? (
        // one of the three full message boxes, in place of the form.
        <div className="relative flex min-h-0 flex-col items-center gap-3 overflow-y-auto p-6 pt-8 text-center">
          {/* the colored line at the top. */}
          <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${result.bar}`} />
          <CloseButton onClick={onClose} className="absolute top-3 right-3" />
          {/* the big picture. it grows gently when it appears. "starting:" is the look before the first draw. */}
          <span aria-hidden="true" className={`flex h-16 w-16 items-center justify-center rounded-full ring-8 transition duration-300 starting:scale-50 starting:opacity-0 motion-reduce:transition-none ${result.ring}`}>
            <result.Icon className="h-7 w-7" />
          </span>
          <h2 id={`${id}-title`} className="mt-2 font-display text-xl font-semibold">{result.title}</h2>
          {/* "role" makes screen readers say the words at once. */}
          <p role="status" className="text-muted">{result.text}</p>
          <button type="button" autoFocus onClick={onClose} className={`${buttonStyles({ variant: view === "sent" ? "primary" : "outline" })} mt-2 w-full`}>
            {view === "sent" ? <CheckIcon className="h-4 w-4" /> : <CloseIcon className="h-4 w-4 text-danger" />}
            {view === "sent" ? "Done" : "Close"}
          </button>
        </div>
      ) : (
      <>
        {/* the colored line at the top, and the close button. both stay still. */}
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-primary" />
        <CloseButton onClick={onClose} disabled={isSending} className="absolute top-3 right-3 z-10" />

        {/* "noValidate" turns off the browser's own messages, so the shared red lines are used. */}
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          {/* the middle scrolls. "min-h-0" lets it become smaller than its content. */}
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 pt-8 pb-4 sm:px-6">
            <div className="flex shrink-0 flex-col items-center gap-3">
              <PopupTop titleId={`${id}-title`} title={`Report ${targetType}`} icon="flag" detail="Only admins see who sent a report." />
            </div>

          {/* a "fieldset" groups the choices, and its "legend" is the question. */}
          <fieldset aria-describedby={reasonError ? `${id}-reason-error` : undefined} className="flex flex-col gap-2">
            <legend className="mb-2 font-medium">What is wrong?</legend>
            {REPORT_REASONS.map((item) => (
              // the whole row is the label, so a click anywhere picks the choice.
              <label key={item.value}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-background/60 px-3.5 py-2.5 hover:border-primary/60 has-checked:border-primary has-checked:bg-primary/10 ${
                  // a red edge shows while no reason is chosen after a try to send.
                  reasonError ? "border-danger/70" : "border-line"
                }`}>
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
              <p id={`${id}-reason-error`} role="alert" className="flex items-center gap-1.5 text-xs text-danger">
                <WarningIcon className="h-3.5 w-3.5 shrink-0" />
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
            errorIcon
            onChange={(event) => setDetails(event.target.value)}
          />

          </div>

          {/* the bottom part is outside the scrolling middle, so a problem and both buttons are always in view. */}
          <div className="flex shrink-0 flex-col gap-3 border-t border-line px-5 py-3 sm:px-6">
          {problem && ProblemIcon && (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-danger/40 bg-danger/10 p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-danger/15 text-danger">
                <ProblemIcon className="h-4.5 w-4.5" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{problem.title}</span>
                <span className="text-xs text-muted">{problem.text}</span>
              </span>
            </div>
          )}

          {/* the quiet choice comes first. */}
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={onClose} disabled={isSending} className={`${buttonStyles({ variant: "outline" })} flex-1`}>
              <CloseIcon className="h-4 w-4 text-danger" />
              Cancel
            </button>
            <button type="submit" disabled={isSending} className={`${buttonStyles()} flex-1`}>
              {/* a turning ring while the report is on its way. */}
              {isSending && (
                <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" />
              )}
              {!isSending && <SendIcon className="h-4 w-4" />}
              {isSending ? "Sending..." : "Send report"}
            </button>
          </div>
          </div>
        </form>
      </>
      )}
    </dialog>
  );
}
