"use client";

// borrows react's tools for memory and for running code after the screen is drawn.
import { useEffect, useState } from "react";
// borrows next.js's link, which opens another page without reloading the whole app.
import Link from "next/link";
// borrows the other pieces of this tab.
import { AttendancePanel } from "@/components/sessions/attendance-panel";
import { lengthWords } from "@/components/sessions/session-form";
import { SessionMenu } from "@/components/sessions/session-menu";
import { OwnReview, ReviewForm, ReviewSummary, useReviews } from "@/components/sessions/session-reviews";
import { SessionText } from "@/components/sessions/session-text";
// borrows the shared button look, the "are you sure?" box, and the text box.
import { buttonStyles } from "@/components/ui/button-styles";
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the one message box of the app, for the cancel question with its reason.
import { MessagePopup } from "@/components/ui/message-popup";
import { FormField } from "@/components/ui/form-field";
// borrows the status code reader.
import { getErrorStatus } from "@/lib/api-error";
// borrows today's date in bangladesh, for the countdown words.
import { todayInBangladesh } from "@/lib/exam-date";
// borrows the time helpers.
import { formatClock, toBangladeshParts, type TimeFormat } from "@/lib/session-time";
// borrows the session calls.
import * as sessions from "@/lib/sessions";
// borrows the shapes. "import type" loads no running code.
import type { SessionAttendee, StudySession } from "@/types/session";

const CHIP = "rounded-full border px-3 py-1 text-xs font-semibold";
const CYAN = `${CHIP} border-accent/40 bg-accent/10 text-accent`;
const VIOLET = `${CHIP} border-primary/40 bg-primary/10 text-foreground`;
const RED = `${CHIP} border-danger/40 bg-danger/5 text-danger`;

// writes a day such as "Mon, 28 Dec", as seen in bangladesh.
const DAY = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", weekday: "short", day: "numeric", month: "short" });
// writes how far away a day is, for example "Today" or "In 2 days".
function countdownWords(sessionDate: string, today: string): string {
  // both texts are plain days, so the difference is a whole number of days (86400000 milliseconds each).
  const days = Math.round((Date.parse(sessionDate) - Date.parse(today)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

type SessionCardProps = {
  session: StudySession;
  now: Date;
  timeFormat: TimeFormat;
  isLeader: boolean;
  isArchived: boolean;
  onEdit: () => void;
  // reloads the list after a change. the words show at the top of the tab.
  onChanged: (message: string) => void;
  onFailed: (error: unknown) => void;
};

/**
 * one session with every action on it.
 * safety: the titles and names were typed by people. react shows them as plain text, so they never run as code.
 */
export function SessionCard({ session, now, timeFormat, isLeader, isArchived, onEdit, onChanged, onFailed }: SessionCardProps) {
  // which extra box is open under the card.
  const [panel, setPanel] = useState<"cancel" | "complete" | "people" | "attendance" | "review" | "reviews" | null>(null);
  const [reason, setReason] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  // the people of the session. null while loading.
  const [people, setPeople] = useState<SessionAttendee[] | null>(null);
  const [peopleError, setPeopleError] = useState("");

  const isScheduled = session.status === "scheduled";
  const isCompleted = session.status === "completed";
  const hasStarted = new Date(session.scheduled_at) <= now;
  const hasEnded = new Date(session.ends_at) <= now;
  const canReply = isScheduled && !hasStarted && !isArchived;
  // true when the leader can still edit, cancel, or complete this session.
  const canManage = isLeader && isScheduled && !isArchived;
  // safety: only an https address becomes a link, so a "javascript:" address can never run.
  const joinLink = isScheduled && !hasEnded && session.meeting_link?.startsWith("https://") ? session.meeting_link : null;

  // the start, split into a day and a clock in bangladesh time.
  const { date, time } = toBangladeshParts(session.scheduled_at);
  const today = todayInBangladesh(now);
  // the year is written only when it is not this year.
  const dayWords = `${DAY.format(new Date(session.scheduled_at))}${date.slice(0, 4) === today.slice(0, 4) ? "" : ` ${date.slice(0, 4)}`}`;

  // one label and one left edge colour for each state. the words carry the meaning, not only the colour.
  const state =
    session.status === "cancelled"
      ? { words: "Cancelled", chip: RED, edge: "border-l-danger" }
      : isCompleted
        ? { words: "Completed", chip: CYAN, edge: "border-l-accent" }
        : hasEnded
          ? { words: "Not marked yet", chip: VIOLET, edge: "border-l-muted" }
          : hasStarted
            ? { words: "Happening now", chip: CYAN, edge: "border-l-accent" }
            : { words: countdownWords(date, today), chip: CYAN, edge: "border-l-primary" };

  // loads the names when "show who" is opened, and again after the count changes.
  useEffect(() => {
    if (panel !== "people") return;
    let ignore = false;
    sessions
      .getSession(session.id)
      .then((details) => {
        if (ignore) return;
        setPeople(details.attendees);
        setPeopleError("");
      })
      .catch((error: unknown) => {
        if (!ignore) setPeopleError(sessions.getSessionErrorText(error));
      });
    return () => {
      ignore = true;
    };
  }, [panel, session.id, session.attending_count, session.i_am_attending]);

  // runs one action, then reloads the list or reports the error.
  async function run(action: () => Promise<void>, message: string) {
    setIsBusy(true);
    try {
      await action();
      setPanel(null);
      onChanged(message);
    } catch (error) {
      // an old screen (403, 404, 409) closes the box, because the choice may no longer exist.
      // a popup also closes, so the failure line on the page is not hidden behind it.
      const isPopup = panel === "complete" || panel === "cancel";
      if (isPopup || [403, 404, 409].includes(getErrorStatus(error) ?? 0)) setPanel(null);
      onFailed(error);
    }
    setIsBusy(false);
  }

  // for a completed session only the people who came are listed.
  const shownPeople = isCompleted ? people?.filter((person) => person.attended === true) : people;
  const toggleButton = buttonStyles({ variant: "ghost", size: "sm" });

  // the reviews are loaded only for completed sessions.
  const { reviews, error: reviewError, reload: reloadReviews, setMyReview } = useReviews(session.id, isCompleted);
  // the answer has "my_review" for a member, and "reviews" for the leader.
  const myReview = reviews && "my_review" in reviews ? reviews.my_review : undefined;
  const summary = reviews && "reviews" in reviews ? reviews : null;
  // a member without a review can rate, unless the group is archived.
  const canRate = !isLeader && !isArchived && myReview === null;

  return (
    <article className={`flex flex-col gap-3 rounded-2xl border border-l-4 border-line ${state.edge} bg-surface/70 p-5`}>
      {/* the top line: the big clock, the day and length, then the labels and the menu. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <p className="font-display text-2xl font-bold">{formatClock(time, timeFormat)}</p>
          <p className="text-sm text-muted">
            {dayWords}
            {session.duration_minutes !== null && ` · ${lengthWords(session.duration_minutes)}`}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <span className={state.chip}>{state.words}</span>
          <span className={session.mode === "online" ? CYAN : VIOLET}>{session.mode === "online" ? "Online" : "In person"}</span>
          {canManage && (
            <SessionMenu hasStarted={hasStarted} canEdit={!hasEnded} onEdit={onEdit}
              onCancelSession={() => setPanel("cancel")} onComplete={() => setPanel("complete")} />
          )}
        </div>
      </div>

      {/* the title, topic and description, cut short when long. */}
      <SessionText title={session.title} topic={session.topic} description={session.description} />

      {session.location && <p className="text-sm wrap-break-word text-muted">Place: {session.location}</p>}
      {session.cancel_reason && <p className="text-sm wrap-break-word text-danger">Reason: {session.cancel_reason}</p>}

      {session.status !== "cancelled" && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <button type="button" className={toggleButton} aria-expanded={panel === "people"}
            onClick={() => setPanel(panel === "people" ? null : "people")}>
            {/* after completion the count also holds absent people, so it is not shown. */}
            {isCompleted
              ? panel === "people" ? "Hide who came" : "Show who came"
              : `${session.attending_count} attending · ${panel === "people" ? "Hide" : "Show who"}`}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            {joinLink && (
              // safety: "noopener noreferrer" stops the meeting page from reaching back into this app.
              <a href={joinLink} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "outline", size: "sm" })}>
                Join meeting ↗
              </a>
            )}
            {canReply && (
              <button type="button" disabled={isBusy}
                className={buttonStyles({ variant: session.i_am_attending ? "outline" : "primary", size: "sm" })}
                onClick={() =>
                  run(
                    () => sessions.setAttending(session.id, !session.i_am_attending),
                    session.i_am_attending ? "Your reply was taken back." : "You will attend.",
                  )
                }>
                {session.i_am_attending ? "✓ Attending · Take back" : "I will attend"}
              </button>
            )}
            {isCompleted && canRate && (
              <button type="button" aria-expanded={panel === "review"} className={buttonStyles({ variant: "outline", size: "sm" })}
                onClick={() => setPanel(panel === "review" ? null : "review")}>
                ★ Rate this session {panel === "review" ? "▴" : "▾"}
              </button>
            )}
            {isLeader && summary && summary.review_count === 0 && <span className="text-sm text-muted">No reviews yet</span>}
            {isLeader && isCompleted && (
              <button type="button" aria-expanded={panel === "attendance"} className={buttonStyles({ variant: "outline", size: "sm" })}
                onClick={() => setPanel(panel === "attendance" ? null : "attendance")}>
                {panel === "attendance" ? "Hide attendance ▴" : "Attendance and report ▾"}
              </button>
            )}
            {isLeader && summary && summary.review_count > 0 && (
              <button type="button" aria-expanded={panel === "reviews"} className={buttonStyles({ variant: "outline", size: "sm" })}
                onClick={() => {
                  // opening loads the newest reviews.
                  if (panel !== "reviews") reloadReviews();
                  setPanel(panel === "reviews" ? null : "reviews");
                }}>
                ★ {summary.average_rating?.toFixed(1)} · {summary.review_count === 1 ? "1 review" : `${summary.review_count} reviews`}{" "}
                {panel === "reviews" ? "▴" : "▾"}
              </button>
            )}
          </div>
        </div>
      )}

      {panel === "people" && (
        <div className="rounded-xl border border-line bg-background/60 p-4 text-sm">
          {peopleError ? (
            <p role="alert" className="text-danger">{peopleError}</p>
          ) : !shownPeople ? (
            <p role="status" className="text-muted">Loading...</p>
          ) : shownPeople.length === 0 ? (
            <p className="text-muted">{isCompleted ? "Nobody is marked as came yet." : "Nobody has replied yet."}</p>
          ) : (
            <>
              <p className="mb-2 font-semibold">
                {shownPeople.length} {isCompleted ? "came" : "attending"}
              </p>
              {/* a long list scrolls inside its own box, so the card stays short. */}
              <ul className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                {shownPeople.map((person) => (
                  <li key={person.user_id}>
                    {/* the whole pill opens the profile. a very long name moves to a second line, so it is never cut. */}
                    <Link href={`/users/${person.user_id}`}
                      className="block max-w-48 rounded-2xl border border-line bg-surface-raised px-3 py-1 text-xs wrap-break-word transition hover:border-primary">
                      {person.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {isCompleted && reviewError && (
        <p role="alert" className="text-sm text-danger">
          Reviews could not be loaded. {reviewError}{" "}
          <button type="button" onClick={reloadReviews} className="font-semibold underline">Try again</button>
        </p>
      )}

      {/* the member's own review stays on the card. while it is edited, the form takes its place. */}
      {myReview && panel !== "review" && <OwnReview review={myReview} onEdit={isArchived ? undefined : () => setPanel("review")} />}

      {panel === "review" && !isArchived && (
        <ReviewForm
          sessionId={session.id}
          review={myReview ?? null}
          onCancel={() => setPanel(null)}
          onSaved={(saved) => {
            setMyReview(saved);
            setPanel(null);
            onChanged("Your review was saved.");
          }}
          onOutdated={onFailed}
        />
      )}

      {panel === "reviews" && summary && summary.average_rating !== null && (
        <ReviewSummary average={summary.average_rating} reviews={summary.reviews} />
      )}

      {panel === "complete" && (
        <ConfirmBox
          question="Mark this session as completed?"
          // completing removes nothing, so the box is violet.
          tone="primary"
          detail="This cannot be undone. After this, the attendance can be marked."
          cancelLabel="Not now"
          confirmLabel="Yes, completed"
          busyLabel="Saving..."
          isBusy={isBusy}
          onCancel={() => setPanel(null)}
          onConfirm={() => run(() => sessions.completeSession(session.id), "The session is marked as completed.")}
        />
      )}

      {panel === "cancel" && (
        <MessagePopup
          title="Cancel this session?"
          detail="Members will be told. This cannot be undone."
          cancelLabel="Keep session"
          confirmLabel="Yes, cancel it"
          busyLabel="Cancelling..."
          isBusy={isBusy}
          onCancel={() => setPanel(null)}
          onConfirm={() => run(() => sessions.cancelSession(session.id, reason.trim()), "The session was cancelled.")}
        >
          <FormField id={`cancel-reason-${session.id}`} label="Reason" optional value={reason}
            maxLength={sessions.REASON_MAX} onChange={(event) => setReason(event.target.value)} />
        </MessagePopup>
      )}

      {panel === "attendance" && (
        <AttendancePanel sessionId={session.id} groupId={session.group_id} isArchived={isArchived}
          timeFormat={timeFormat} onFailed={onFailed} />
      )}
    </article>
  );
}
