// "use client" must be the very first line. this card has buttons and a form.
"use client";

// useState remembers a value between draws. FormEvent is only a type, for a form being sent.
import { useState } from "react";
// borrows the shared button look, and the labelled box for longer text.
// borrows the name that opens a profile and shows a small card on hover.
import { StudentNameWithCard } from "@/components/admin/user-hover-card";
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the drawings on the buttons.
import { BackIcon, CheckIcon, CloseIcon } from "@/components/ui/icons";
// borrows the one message box of the app.
import { MessagePopup } from "@/components/ui/message-popup";
import { TextAreaField } from "@/components/ui/form-field";
// borrows the helpers that read a failed request.
import { getErrorMessage, getErrorStatus, getFieldErrors } from "@/lib/api-error";
// borrows the circle of a person: the photo, or colored letters.
import { PersonAvatar } from "@/components/profile/person-avatar";
// borrows the two answer calls and the limits of the reason.
import {
  approveJoinRequest,
  REJECT_REASON_MAX_LENGTH,
  REJECT_REASON_MIN_LENGTH,
  rejectJoinRequest,
} from "@/lib/join-requests";
// borrows the shape of one request.
import type { LeaderJoinRequest } from "@/types/join-request";

// writes a date like "24 December 2026" in dhaka time.
const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "long",
  year: "numeric",
});

// which part of the card shows: the two buttons, the "are you sure" question, or the reason form.
type Mode = "idle" | "confirm" | "reject";

type RequestCardProps = {
  request: LeaderJoinRequest;
  // false when nobody can be added (the group is full or not open).
  canApprove: boolean;
  // true for the one request that is chosen in the list.
  isSelected: boolean;
  // true when a phone shows this request in place of the list.
  isOpenOnPhone: boolean;
  // goes back to the list on a phone.
  onBack: () => void;
  // runs after the server saved the answer.
  onAnswered: (requestId: number, text: string) => void;
  // runs when the screen is old (for example the student cancelled a moment ago).
  onOutOfDate: (text: string) => void;
};

/**
 * one waiting request: who asks, what they answered, and the approve and reject controls.
 * safety: the name and the answers come from another person. react shows them as plain text, so they never run as code.
 */
export function RequestCard({ request, canApprove, isSelected, isOpenOnPhone, onBack, onAnswered, onOutOfDate }: RequestCardProps) {
  // the part of the card that shows now.
  const [mode, setMode] = useState<Mode>("idle");
  // the typed reason.
  const [reason, setReason] = useState("");
  // the messages under the reason box.
  const [reasonErrors, setReasonErrors] = useState<string[]>([]);
  // one message for any other failure.
  const [error, setError] = useState<string | null>(null);
  // true while the server is working, so a double click sends nothing twice.
  const [isBusy, setIsBusy] = useState(false);

  const { student } = request;
  // joins the department and the year, and leaves out whichever is missing.
  const details = [student.department, student.academic_year ? `Year ${student.academic_year}` : null]
    .filter(Boolean)
    .join(" · ");

  // goes back to the two buttons and clears old messages. the typed reason is kept.
  function backToStart() {
    setMode("idle");
    setError(null);
    setReasonErrors([]);
  }

  // shared by approve and reject: what to do when the server says no.
  function showFailure(caught: unknown) {
    const status = getErrorStatus(caught);
    const message = getErrorMessage(caught);
    // the group has no free seat. the page is loaded again, so the approve button turns off.
    if (status === 409 && message === "This group is full") {
      backToStart();
      onOutOfDate("This group is full, so the student was not added.");
      return;
    }
    // already answered or cancelled, or the request is gone.
    if (status === 409 || status === 404 || status === 403) {
      onOutOfDate(message);
      return;
    }
    // the server refused the reason itself.
    const fieldErrors = getFieldErrors(caught);
    if (fieldErrors.reason) {
      setReasonErrors(fieldErrors.reason);
      return;
    }
    setError(status === 429 ? "Too many tries. Please wait one minute, then try again." : message);
  }

  // accepts the student.
  async function approve() {
    setIsBusy(true);
    setError(null);
    try {
      await approveJoinRequest(request.id);
      onAnswered(request.id, `${student.name} was added to the group.`);
    } catch (caught) {
      showFailure(caught);
    } finally {
      // "finally" runs after success and after failure.
      setIsBusy(false);
    }
  }

  // turns the student down.
  async function reject() {
    // the same rule as the server, checked here first for a quick answer.
    if (reason.trim().length < REJECT_REASON_MIN_LENGTH) {
      setReasonErrors([`Write at least ${REJECT_REASON_MIN_LENGTH} characters.`]);
      return;
    }
    setIsBusy(true);
    setError(null);
    setReasonErrors([]);
    try {
      await rejectJoinRequest(request.id, reason);
      onAnswered(request.id, `The request from ${student.name} was rejected. The student can read your reason.`);
    } catch (caught) {
      showFailure(caught);
    } finally {
      setIsBusy(false);
    }
  }

  // a request that is not chosen stays on the page but hidden, so its typed reason is kept.
  // a phone shows the chosen request only after a tap on the list. a wide screen always shows it.
  const show = !isSelected ? "hidden" : isOpenOnPhone ? "flex" : "hidden md:flex";

  return (
    <li className={`${show} min-w-0 flex-col gap-4 p-4 sm:p-5`}>
      {/* only a phone needs the way back, because a wide screen keeps the list beside the answers. */}
      <button type="button" onClick={onBack} className="flex items-center gap-1.5 self-start text-xs font-semibold text-accent md:hidden">
        <BackIcon className="h-4 w-4" />
        All requests
      </button>

      {/* who is asking, and when. */}
      <div className="flex flex-wrap items-center gap-3">
        {/* only decoration, because the full name is written next to it. */}
        <PersonAvatar userId={student.id} name={student.name} className="h-11 w-11" />
        {/* "basis-48" keeps room for the name, so on a phone the date drops to its own line. */}
        <div className="min-w-0 flex-1 basis-48">
          {/* the name opens the public profile. a name is never underlined. */}
          <h3 className="font-display text-base font-semibold wrap-break-word">
            <StudentNameWithCard id={student.id} name={student.name} className="transition hover:text-accent" onClick={() => {}} />
          </h3>
          {details && <p className="text-xs wrap-break-word text-muted">{details}</p>}
        </div>
        <p className="text-xs text-muted">Asked on {DATE_FORMAT.format(new Date(request.created_at))}</p>
      </div>

      {/* the answers. a "dl" is a list of pairs: here a question and its answer. */}
      {request.answers.length > 0 && (
        <dl className="flex flex-col gap-4 wrap-anywhere">
          {request.answers.map((item, index) => (
            <div key={item.id}>
              <dt className="text-xs font-semibold text-violet-300">
                {index + 1}. {item.question}
              </dt>
              {/* "whitespace-pre-line" keeps the line breaks. */}
              <dd className="mt-1 text-sm leading-relaxed whitespace-pre-line">{item.answer}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* an old note, sent before join questions existed. */}
      {request.message && (
        <p className="rounded-xl border border-line bg-background/60 p-4 text-sm wrap-break-word whitespace-pre-line">
          {request.message}
        </p>
      )}

      {/* the empty state: neither answers nor a note came with the request. */}
      {request.answers.length === 0 && !request.message && (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
          No join questions were answered for this request.
        </p>
      )}

      {/* "role=alert" makes a screen reader read the message at once. */}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      {/* step one: the two buttons. "mt-auto" keeps them at the bottom of the panel. */}
      <div className="mt-auto flex justify-end gap-2">
          <button type="button" onClick={() => setMode("reject")} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            <CloseIcon className="h-4 w-4 text-danger" />
            Reject
          </button>
          <button
            type="button"
            onClick={() => setMode("confirm")}
            disabled={!canApprove}
            className={flatButtonStyles({ size: "sm" })}
          >
            <CheckIcon className="h-4 w-4" />
            Approve
          </button>
      </div>

      {/* the "are you sure" question before adding a person. */}
      {mode === "confirm" && (
        <MessagePopup
          title="Add this student to the group?"
          detail="They will see what members see."
          tone="primary"
          cancelLabel="Not now"
          confirmLabel="Yes, add"
          busyLabel="Adding..."
          isBusy={isBusy}
          isConfirmOff={!canApprove}
          onCancel={backToStart}
          onConfirm={approve}
        >
          {error ? <p role="alert" className="text-danger">{error}</p> : null}
        </MessagePopup>
      )}

      {/* the reason box of a rejection. */}
      {mode === "reject" && (
        <MessagePopup
          title={`Reject ${student.name}?`}
          detail="The student can read the reason."
          cancelLabel="Back"
          confirmLabel="Send rejection"
          busyLabel="Sending..."
          isBusy={isBusy}
          focusField
          onCancel={backToStart}
          onConfirm={reject}
        >
          <TextAreaField
            id={`reason-${request.id}`}
            label="Reason for rejecting"
            rows={3}
            placeholder="For example: this group studies only in the evening."
            value={reason}
            maxLength={REJECT_REASON_MAX_LENGTH}
            errors={reasonErrors}
            onChange={(event) => {
              setReason(event.target.value);
              // the old message goes away while the leader types.
              setReasonErrors([]);
            }}
          />
          {error ? <p role="alert" className="text-danger">{error}</p> : null}
        </MessagePopup>
      )}
    </li>
  );
}
