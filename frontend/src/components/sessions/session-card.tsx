"use client";

// borrows react's tools for memory and for running code after the screen is drawn.
import { useEffect, useRef, useState } from "react";
// borrows the other pieces of this tab.
import { AttendancePanel } from "@/components/sessions/attendance-panel";
import { lengthWords } from "@/components/sessions/session-form";
// borrows the shared button look, the "are you sure?" box, and the text box.
import { buttonStyles } from "@/components/ui/button-styles";
import { ConfirmBox } from "@/components/ui/confirm-box";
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
// one line inside the "more actions" menu.
const MENU_ITEM = "w-full rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-primary/15 disabled:cursor-not-allowed disabled:text-muted/60 disabled:hover:bg-transparent";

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
  const [panel, setPanel] = useState<"cancel" | "complete" | "people" | "attendance" | null>(null);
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

  // true while the "more actions" menu is open.
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // "useRef" keeps a handle on the menu's box, to know whether a click was inside it.
  const menuRef = useRef<HTMLDivElement>(null);

  // while the menu is open, a click outside or the escape key closes it.
  useEffect(() => {
    if (!isMenuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setIsMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsMenuOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    // stops listening when the menu closes, so no listener is left behind.
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isMenuOpen]);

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
      if ([403, 404, 409].includes(getErrorStatus(error) ?? 0)) setPanel(null);
      onFailed(error);
    }
    setIsBusy(false);
  }

  // for a completed session only the people who came are listed.
  const shownPeople = isCompleted ? people?.filter((person) => person.attended === true) : people;
  const toggleButton = buttonStyles({ variant: "ghost", size: "sm" });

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
        <div className="flex flex-wrap items-center gap-2">
          <span className={state.chip}>{state.words}</span>
          <span className={session.mode === "online" ? CYAN : VIOLET}>{session.mode === "online" ? "Online" : "In person"}</span>
          {canManage && (
            <div ref={menuRef} className="relative">
              <button type="button" aria-label="Session actions" aria-expanded={isMenuOpen}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-lg font-bold hover:border-primary"
                onClick={() => setIsMenuOpen((open) => !open)}>
                ⋯
              </button>
              {isMenuOpen && (
                <div className="absolute right-0 z-10 mt-1 flex w-52 flex-col rounded-xl border border-line bg-surface-raised p-1 shadow-glow">
                  <button type="button" className={MENU_ITEM}
                    onClick={() => {
                      setIsMenuOpen(false);
                      onEdit();
                    }}>
                    Edit
                  </button>
                  <button type="button" className={MENU_ITEM}
                    onClick={() => {
                      setIsMenuOpen(false);
                      setPanel("cancel");
                    }}>
                    Cancel session
                  </button>
                  <button type="button" disabled={!hasStarted} className={MENU_ITEM}
                    onClick={() => {
                      setIsMenuOpen(false);
                      setPanel("complete");
                    }}>
                    Mark as completed
                  </button>
                  {!hasStarted && <p className="px-3 pb-2 text-xs text-muted">Can be completed after it starts.</p>}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="font-display text-lg font-semibold wrap-break-word">{session.title}</h3>
        {(session.topic || session.description) && (
          <p className="text-sm wrap-break-word whitespace-pre-line text-muted">
            {session.topic && <span className="font-semibold text-foreground">{session.topic}</span>}
            {session.topic && session.description && " — "}
            {session.description}
          </p>
        )}
      </div>

      {session.location && <p className="text-sm wrap-break-word text-muted">Place: {session.location}</p>}
      {session.cancel_reason && <p className="text-sm wrap-break-word text-danger">Reason: {session.cancel_reason}</p>}

      {session.status !== "cancelled" && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <button type="button" className={toggleButton} aria-expanded={panel === "people"}
            onClick={() => setPanel(panel === "people" ? null : "people")}>
            {/* after completion the count also holds absent people, so it is not shown. */}
            {isCompleted ? "Show who came" : `${session.attending_count} attending · Show who`}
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
            {isLeader && isCompleted && (
              <button type="button" aria-expanded={panel === "attendance"} className={buttonStyles({ variant: "outline", size: "sm" })}
                onClick={() => setPanel(panel === "attendance" ? null : "attendance")}>
                Attendance and report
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
              <ul className="flex flex-wrap gap-2">
                {shownPeople.map((person) => (
                  <li key={person.user_id} className="rounded-full border border-line bg-surface-raised px-3 py-1 text-xs">
                    {person.name}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {panel === "complete" && (
        <ConfirmBox
          question="Mark this session as completed?"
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
        <div role="group" aria-label="Cancel this session" className="flex flex-col gap-3 rounded-xl border border-line bg-background/60 p-4">
          <p className="text-sm font-semibold">Cancel this session? Members will be told. This cannot be undone.</p>
          <FormField id={`cancel-reason-${session.id}`} label="Reason" optional value={reason}
            maxLength={sessions.REASON_MAX} onChange={(event) => setReason(event.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button type="button" autoFocus disabled={isBusy} onClick={() => setPanel(null)} className={toggleButton}>
              Keep session
            </button>
            <button type="button" disabled={isBusy} className={buttonStyles({ variant: "outline", size: "sm" })}
              onClick={() => run(() => sessions.cancelSession(session.id, reason.trim()), "The session was cancelled.")}>
              {isBusy ? "Cancelling..." : "Yes, cancel it"}
            </button>
          </div>
        </div>
      )}

      {panel === "attendance" && (
        <AttendancePanel sessionId={session.id} groupId={session.group_id} isArchived={isArchived}
          timeFormat={timeFormat} onFailed={onFailed} />
      )}
    </article>
  );
}
