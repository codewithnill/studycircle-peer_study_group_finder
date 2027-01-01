"use client";

// borrows react's tools for memory and for running code after the screen is drawn.
import { useEffect, useState } from "react";
// borrows the name that opens a profile and shows a small card on hover.
import { StudentNameWithCard } from "@/components/admin/user-hover-card";
// borrows the circle of a person: the photo, or colored letters.
import { PersonAvatar } from "@/components/profile/person-avatar";
// borrows the small line pictures of the study hub.
import { HubIcon } from "@/components/dashboard/hub-look";
// borrows the other pieces of this tab.
import { AttendancePanel } from "@/components/sessions/attendance-panel";
import { lengthWords } from "@/components/sessions/session-form";
import { SessionMenu } from "@/components/sessions/session-menu";
import { OwnReview, ReviewForm, ReviewSummary, useReviews } from "@/components/sessions/session-reviews";
import { SessionText } from "@/components/sessions/session-text";
// borrows the shared button look, the "are you sure?" box, and the text box.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the drawings on the buttons.
import { ListIcon, StarIcon, VideoIcon } from "@/components/ui/icons";
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the one message box of the app, for the cancel question with its reason.
import { MessagePopup } from "@/components/ui/message-popup";
import { FormField } from "@/components/ui/form-field";
// borrows the status code reader.
import { getErrorStatus } from "@/lib/api-error";
// borrows today's date in bangladesh, for the countdown words.
import { todayLocal } from "@/lib/exam-date";
// borrows the time helpers.
import { formatClock, toLocalParts, zoneName, type TimeFormat } from "@/lib/session-time";
// borrows the session calls.
import * as sessions from "@/lib/sessions";
// borrows the shapes. "import type" loads no running code.
import type { SessionAttendee, StudySession } from "@/types/session";

// the shape of the small labels, and one colour for each meaning.
const CHIP = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-semibold";
const CYAN = `${CHIP} border-accent/40 bg-accent/10 text-accent`;
const VIOLET = `${CHIP} border-violet-400/50 bg-primary/15 text-violet-300`;
const BLUE = `${CHIP} border-blue-400/45 bg-blue-400/10 text-blue-300`;
const RED = `${CHIP} border-danger/45 bg-danger/10 text-danger`;
const GREY = `${CHIP} border-line bg-surface-raised text-muted`;

// writes a day such as "Mon, 28 Dec", as seen in bangladesh.
const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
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
  // true for the first and the last card of the list, so the time line starts and ends at a dot.
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  // reloads the list after a change. the words show at the top of the tab.
  onChanged: (message: string) => void;
  onFailed: (error: unknown) => void;
};

/**
 * one session with every action on it.
 * safety: the titles and names were typed by people. react shows them as plain text, so they never run as code.
 */
export function SessionCard({ session, now, timeFormat, isLeader, isArchived, isFirst, isLast, onEdit, onChanged, onFailed }: SessionCardProps) {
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

  // the start, split into a day and a clock in the viewer's own time zone.
  const { date, time } = toLocalParts(session.scheduled_at);
  // the short name of that zone, for example "GMT+6".
  const zone = zoneName(new Date(session.scheduled_at));
  const today = todayLocal(now);
  // the year is written only when it is not this year.
  const dayWords = `${DAY.format(new Date(session.scheduled_at))}${date.slice(0, 4) === today.slice(0, 4) ? "" : ` ${date.slice(0, 4)}`}`;

  // the words and the colours of each state: the label, the dot on the time line, and the line above the title.
  // the words carry the meaning, not only the colour.
  const state =
    session.status === "cancelled"
      ? { words: "Cancelled", chip: RED, dot: "bg-danger ring-danger/25" }
      : isCompleted
        ? { words: "Completed", chip: BLUE, dot: "bg-blue-400 ring-blue-400/25" }
        : hasEnded
          ? { words: "Not marked yet", chip: GREY, dot: "bg-muted ring-muted/25" }
          : hasStarted
            ? { words: "Happening now", chip: CYAN, dot: "bg-accent ring-accent/25" }
            : { words: countdownWords(date, today), chip: null, dot: "bg-violet-500 ring-violet-500/25" };
  const clock = formatClock(time, timeFormat);
  const length = session.duration_minutes !== null ? lengthWords(session.duration_minutes) : "";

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
  const toggleButton = flatButtonStyles({ variant: "outline", size: "sm" });

  // the reviews are loaded only for completed sessions.
  const { reviews, error: reviewError, reload: reloadReviews, setMyReview } = useReviews(session.id, isCompleted);
  // the answer has "my_review" for a member, and "reviews" for the leader.
  const myReview = reviews && "my_review" in reviews ? reviews.my_review : undefined;
  const summary = reviews && "reviews" in reviews ? reviews : null;
  // a member without a review can rate, unless the group is archived.
  const canRate = !isLeader && !isArchived && myReview === null;

  return (
    <div className="flex gap-4">
      {/* the time column. on a phone there is no room, so the time moves into the card. */}
      <div className="hidden w-24 shrink-0 pt-4 text-right sm:block">
        <p className="font-display text-xl font-bold">{clock}</p>
        <p className="text-xs text-muted">{zone}</p>
        <p className="text-xs text-muted">{length}</p>
      </div>

      {/* the time line: a dot for this session, and a line to the cards before and after it.
          one session alone gets no line. "-bottom-4" reaches over the gap to the next card. */}
      <div aria-hidden="true" className="relative hidden w-3.5 shrink-0 sm:block">
        {!isFirst && <span className="absolute top-0 left-1.5 h-6 w-0.5 bg-line" />}
        {!isLast && <span className="absolute top-6 -bottom-4 left-1.5 w-0.5 bg-line" />}
        <span className={`absolute top-5.5 left-0 h-3.5 w-3.5 rounded-full ring-4 ${state.dot}`} />
      </div>

      <article className="flex min-w-0 flex-1 flex-col gap-3 rounded-xl border border-violet-500/30 bg-surface bg-[radial-gradient(90%_130%_at_100%_0%,rgba(37,99,235,0.14),transparent_60%)] p-4 sm:px-5">
        {/* the top row: the day and how far away it is, then the labels and the menu. */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-display text-xl font-bold sm:hidden">
              {clock} <span className="text-xs font-normal text-muted">{zone} · {length}</span>
            </p>
            <p className="text-xs font-bold text-violet-300">
              {dayWords}
              {/* the countdown is amber. the other states get a label on the right. */}
              {!state.chip && <span className="text-amber-400"> · {state.words}</span>}
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {state.chip && <span className={state.chip}>{state.words}</span>}
            <span className={session.mode === "online" ? CYAN : VIOLET}>
              <HubIcon name={session.mode === "online" ? "online" : "place"} className="h-3.5 w-3.5" />
              {session.mode === "online" ? "Online" : "In person"}
            </span>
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
              {/* an open eye means "press to see", and a crossed eye means "press to hide". */}
              <HubIcon name={panel === "people" ? "eyeOff" : "eye"} className="h-4 w-4 text-accent" />
              {/* after completion the count also holds absent people, so it is not shown. */}
              {isCompleted
                ? panel === "people" ? "Hide who came" : "Show who came"
                : `${session.attending_count} attending · ${panel === "people" ? "Hide" : "Show who"}`}
            </button>
            <div className="flex flex-wrap items-center gap-2">
              {canReply && (
                <button type="button" disabled={isBusy}
                  // "join meeting" stays the main button. after "yes" the round tick needs less space on the left.
                  className={`${flatButtonStyles({ variant: "outline", size: "sm" })} ${session.i_am_attending ? "pl-2" : ""}`}
                  onClick={() =>
                    run(
                      () => sessions.setAttending(session.id, !session.i_am_attending),
                      session.i_am_attending ? "Your reply was taken back." : "You will attend.",
                    )
                  }>
                  {session.i_am_attending ? (
                    <>
                      {/* the round tick shows that the answer is yes. */}
                      <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full bg-linear-to-br from-primary-strong to-electric text-white">
                        <HubIcon name="check" className="h-3 w-3" />
                      </span>
                      Attending · Take back
                    </>
                  ) : (
                    <>
                      <HubIcon name="plus" className="h-4 w-4 text-primary" />
                      I will attend
                    </>
                  )}
                </button>
              )}
              {joinLink && (
                // safety: "noopener noreferrer" stops the meeting page from reaching back into this app.
                <a href={joinLink} target="_blank" rel="noopener noreferrer" className={flatButtonStyles({ size: "sm" })}>
                  <VideoIcon className="h-4 w-4" />
                  Join meeting
                </a>
              )}
              {isCompleted && canRate && (
                <button type="button" aria-expanded={panel === "review"} className={`${flatButtonStyles({ variant: "outline", size: "sm" })} aria-expanded:border-primary`}
                  onClick={() => setPanel(panel === "review" ? null : "review")}>
                  <StarIcon className="h-4 w-4 text-primary" />
                  Rate this session
                </button>
              )}
              {isLeader && summary && summary.review_count === 0 && <span className="text-sm text-muted">No reviews yet</span>}
              {isLeader && isCompleted && (
                <button type="button" aria-expanded={panel === "attendance"} className={`${flatButtonStyles({ variant: "outline", size: "sm" })} aria-expanded:border-primary`}
                  onClick={() => setPanel(panel === "attendance" ? null : "attendance")}>
                  <ListIcon className="h-4 w-4 text-accent" />
                  {panel === "attendance" ? "Hide attendance" : "Attendance and report"}
                </button>
              )}
              {isLeader && summary && summary.review_count > 0 && (
                <button type="button" aria-expanded={panel === "reviews"} className={`${flatButtonStyles({ variant: "outline", size: "sm" })} aria-expanded:border-primary`}
                  onClick={() => {
                    // opening loads the newest reviews.
                    if (panel !== "reviews") reloadReviews();
                    setPanel(panel === "reviews" ? null : "reviews");
                  }}>
                  <StarIcon className="h-4 w-4 text-primary" />
                  {summary.average_rating?.toFixed(1)} · {summary.review_count === 1 ? "1 review" : `${summary.review_count} reviews`}
                </button>
              )}
            </div>
          </div>
        )}

        {panel === "people" && (
        <div className="rounded-xl border border-violet-500/30 bg-background/60 text-sm">
          {peopleError ? (
            <p role="alert" className="p-4 text-danger">{peopleError}</p>
          ) : !shownPeople ? (
            <p role="status" className="p-4 text-muted">Loading...</p>
          ) : shownPeople.length === 0 ? (
            <p className="p-4 text-muted">{isCompleted ? "Nobody is marked as came yet." : "Nobody has replied yet."}</p>
          ) : (
            <>
              {/* the heading row: what the list is, and how many people are in it. */}
              <p className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 font-semibold">
                {isCompleted ? "Who came" : "Who is attending"}
                <span className="rounded-md bg-primary/20 px-2 py-0.5 text-xs text-violet-300">{shownPeople.length}</span>
              </p>
              {/* one column on a phone, two or three on wider screens. a long list scrolls inside its own box. */}
              <ul className="grid max-h-60 gap-2 overflow-y-auto p-3 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin] sm:grid-cols-2 lg:grid-cols-3">
                {shownPeople.map((person) => (
                  <li key={person.user_id}
                    className="relative flex min-w-0 items-center gap-2.5 rounded-lg border border-line bg-surface px-2.5 py-2 transition hover:border-primary hover:bg-surface-raised">
                    <PersonAvatar userId={person.user_id} name={person.name} className="h-8 w-8 text-xs" />
                    {/* "after:inset-0" stretches the link over the whole tile, so a press anywhere opens the profile. */}
                    <span className="min-w-0 text-xs font-semibold wrap-break-word">
                      <StudentNameWithCard id={person.user_id} name={person.name} onClick={() => {}} className="after:absolute after:inset-0" />
                    </span>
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
    </div>
  );
}
