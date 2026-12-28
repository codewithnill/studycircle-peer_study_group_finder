// "use client" must be the very first line. this card has buttons and a form.
"use client";

// useState remembers a value between draws. FormEvent is only a type, for a form being sent.
import { type FormEvent, useState } from "react";
// borrows the shared button look, and the labelled box for longer text.
// borrows Link, to move between pages without a full reload.
import Link from "next/link";
import { buttonStyles } from "@/components/ui/button-styles";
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
  // runs after the server saved the answer.
  onAnswered: (requestId: number, text: string) => void;
  // runs when the screen is old (for example the student cancelled a moment ago).
  onOutOfDate: (text: string) => void;
};

/**
 * one waiting request: who asks, what they answered, and the approve and reject controls.
 * safety: the name and the answers come from another person. react shows them as plain text, so they never run as code.
 */
export function RequestCard({ request, canApprove, onAnswered, onOutOfDate }: RequestCardProps) {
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
  async function reject(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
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

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-5 sm:p-6">
      {/* who is asking, and when. */}
      <div className="flex items-start gap-3">
        {/* only decoration, because the full name is written next to it. */}
        <PersonAvatar userId={student.id} name={student.name} className="h-10 w-10" />
        <div className="min-w-0 flex-1">
          {/* the name opens the public profile, so the leader can read it before answering. */}
          <h3 className="font-display text-base font-semibold wrap-break-word">
            <Link href={`/users/${student.id}`} className="transition hover:text-accent">
              {student.name}
            </Link>
          </h3>
          {details && <p className="text-xs wrap-break-word text-muted">{details}</p>}
          <p className="text-xs text-muted">Asked on {DATE_FORMAT.format(new Date(request.created_at))}</p>
        </div>
      </div>

      {/* the answers. a "dl" is a list of pairs: here a question and its answer. */}
      {request.answers.length > 0 && (
        <dl className="flex flex-col gap-3 rounded-xl border border-line bg-background/60 p-4 text-sm wrap-anywhere">
          {request.answers.map((item) => (
            <div key={item.id}>
              <dt className="text-xs text-muted">{item.question}</dt>
              {/* "whitespace-pre-line" keeps the line breaks. */}
              <dd className="mt-0.5 whitespace-pre-line">{item.answer}</dd>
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

      {/* "role=alert" makes a screen reader read the message at once. */}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      {/* step one: the two buttons, full width on a phone. */}
      {mode === "idle" && (
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => setMode("reject")} className={buttonStyles({ variant: "outline", size: "sm" })}>
            Reject
          </button>
          <button
            type="button"
            onClick={() => setMode("confirm")}
            disabled={!canApprove}
            className={buttonStyles({ size: "sm" })}
          >
            Approve
          </button>
        </div>
      )}

      {/* the "are you sure" question before adding a person. */}
      {mode === "confirm" && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            Add this student to the group? <span className="text-muted">They will see what members see.</span>
          </p>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <button type="button" onClick={backToStart} disabled={isBusy} className={buttonStyles({ variant: "ghost", size: "sm" })}>
              Not now
            </button>
            <button type="button" onClick={approve} disabled={isBusy || !canApprove} className={buttonStyles({ size: "sm" })}>
              {isBusy ? "Adding..." : "Yes, add"}
            </button>
          </div>
        </div>
      )}

      {/* the reason form. "noValidate" keeps the browser's own bubbles away, so the message below is used. */}
      {mode === "reject" && (
        <form onSubmit={reject} noValidate className="flex flex-col gap-3">
          <TextAreaField
            id={`reason-${request.id}`}
            label="Reason for rejecting"
            rows={3}
            autoFocus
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
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={backToStart} disabled={isBusy} className={buttonStyles({ variant: "ghost", size: "sm" })}>
              Back
            </button>
            <button type="submit" disabled={isBusy} className={buttonStyles({ size: "sm" })}>
              {isBusy ? "Sending..." : "Send rejection"}
            </button>
          </div>
        </form>
      )}
    </li>
  );
}
