// "use client" must be the very first line. the popup reacts to clicks, so it runs in the browser.
"use client";

// useId makes unique names, useLayoutEffect runs code right when the popup appears or leaves,
// useRef keeps a link to a box on screen, and useState remembers a value between draws.
import { useId, useLayoutEffect, useRef, useState } from "react";
// borrows the name of a person, which opens the profile and shows a card on hover.
import { PersonLink } from "@/components/admin/user-hover-card";
// borrows the shared button look, text box, states, and the warning picture.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared top part of every popup.
import { PopupTop } from "@/components/ui/message-popup";
import { ErrorState } from "@/components/ui/error-state";
import { TextAreaField } from "@/components/ui/form-field";
import { BanIcon, CheckIcon, WarningIcon } from "@/components/ui/icons";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the part that folds a long text behind a "show more" button.
import { ShowMore } from "@/components/ui/show-more";
// borrows the day writer and the data loader of the admin pages.
import { formatDay, useAdminData } from "@/lib/admin";
// borrows the shared api client, and the helpers that read a failed request.
import { api } from "@/lib/api";
import { getErrorMessage, getErrorStatus, getFieldErrors } from "@/lib/api-error";
// borrows the helper that writes a time of day.
import { formatTime } from "@/lib/chat-time";
// borrows the five reasons with their words.
import { REPORT_REASONS } from "@/lib/reports";
// borrows the data shapes. "import type" loads no running code.
import type { AdminReportDetail, ResolveAction } from "@/types/admin";
// borrows the shared close button, so every popup closes the same way.
import { CloseButton } from "@/components/ui/close-button";

// the same limit as the server: 500 characters.
const NOTE_MAX = 500;

// one choice under "what to do".
type Choice = { value: ResolveAction; label: string; hint: string };

// the word in front of the time of a thing, so it is not mistaken for the time of the report.
const MADE_WORDS: Partial<Record<AdminReportDetail["target_type"], string>> = { message: "Sent", post: "Posted", file: "Uploaded" };

/**
 * gives the choices that make sense for one report.
 * safety: the server checks the same rules again and refuses a wrong choice.
 */
function choicesFor(report: AdminReportDetail): Choice[] {
  const { target_type: type, target } = report;
  const choices: Choice[] = [];
  // a thing that does not exist can only be closed.
  if (target) {
    // messages, posts, and files can be removed, unless they are gone already.
    if ((type === "message" || type === "post" || type === "file") && !target.deleted) {
      choices.push({ value: "remove_content", label: `Remove the ${type}`, hint: "Members can not see it any more" });
    }
    // a group can be removed once.
    if (type === "group" && target.status !== "removed") {
      choices.push({ value: "remove_group", label: "Remove the group", hint: "Members lose access. Waiting requests are rejected" });
    }
    // a person, or the writer of a thing, can be suspended. a group has no single writer.
    if (type !== "group" && !(type === "user" && (target.status === "suspended" || target.deleted))) {
      choices.push({
        value: "suspend_user",
        label: type === "user" ? "Suspend this user" : "Suspend the writer",
        hint: "The account can not log in. Groups it leads get a new leader",
      });
    }
  }
  choices.push({ value: "none", label: "Close, change nothing", hint: "Mark the report as handled" });
  return choices;
}

/**
 * shows the reported thing, depending on its kind.
 * safety: every text here was typed by a user. it is shown as plain text, never as html.
 */
function ReportedContent({ report }: { report: AdminReportDetail }) {
  const { target, target_type: type } = report;
  if (!target) return <p className="text-muted">This {type} does not exist any more.</p>;

  // the person behind the thing: the writer of content, or the leader of a group.
  const person = target.author ?? target.leader;

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-background/60 p-3">
      {/* the name of a person, or the title of a group, post, or file. */}
      {/* a reported user is a person, so the name opens the profile. */}
      {type === "user" && target.name && !target.deleted ? (
        <p>
          <PersonLink person={{ id: Number(target.id), name: target.name }} />
        </p>
      ) : (
        (target.name || target.title) && <p className="font-semibold wrap-anywhere">{target.name ?? target.title}</p>
      )}
      {(person || target.group) && (
        <p className="text-xs text-muted">
          {person && type === "group" && "Led by "}
          {person && <PersonLink person={person} />}
          {target.group && ` in ${target.group.title}`}
          {target.created_at && ` · ${MADE_WORDS[type] ?? "Made"} ${formatDay(target.created_at)}, ${formatTime(target.created_at)}`}
        </p>
      )}
      {target.original_name && <p className="text-xs text-muted wrap-anywhere">File name: {target.original_name}</p>}
      {/* a long message, post, or description shows 4 lines first. */}
      {(target.body || target.description) && <ShowMore text={target.body ?? target.description ?? ""} />}
      {/* the state, only when it matters. */}
      {type === "user" && <p className="text-xs text-muted">Account: {target.deleted ? "deleted" : target.status}</p>}
      {type === "group" && <p className="text-xs text-muted">Group: {target.status}</p>}
      {type !== "user" && target.deleted && <p className="text-xs font-semibold text-danger">Already deleted</p>}
    </div>
  );
}

// what the popup needs: which report, what to do on close, and what to do after a decision.
type ReportReviewDialogProps = {
  reportId: number;
  onClose: () => void;
  onDone: (message: string) => void;
};

/**
 * the popup of one report. it loads the report, shows it, and lets the admin resolve or dismiss it.
 */
export function ReportReviewDialog({ reportId, onClose, onDone }: ReportReviewDialogProps) {
  // points at the <dialog> box, to open and close it.
  const dialogRef = useRef<HTMLDialogElement>(null);
  // a unique start for the ids.
  const id = useId();
  // loads the report. the server wraps one item in "data".
  const { data, error, reload } = useAdminData<{ data: AdminReportDetail }>(`/admin/reports/${reportId}`);
  const report = data?.data ?? null;

  // the chosen action. nothing is chosen at the start, so nothing gets removed by accident.
  const [action, setAction] = useState<ResolveAction | null>(null);
  // the typed note.
  const [note, setNote] = useState("");
  // which request is running, or null.
  const [sending, setSending] = useState<"resolve" | "dismiss" | null>(null);
  // the three places where an error can show.
  const [actionError, setActionError] = useState("");
  const [noteErrors, setNoteErrors] = useState<string[]>([]);
  const [formError, setFormError] = useState("");

  // opens the popup when it appears, and closes it when it leaves.
  // "showModal" darkens the page and keeps the "tab" key inside.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    // closing gives the keyboard focus back to the "review" button.
    return () => dialog?.close();
  }, []);

  // checks the form and sends the decision.
  async function send(kind: "resolve" | "dismiss") {
    // old messages go away first.
    setActionError("");
    setNoteErrors([]);
    setFormError("");

    // resolving needs a choice. dismissing does not.
    if (kind === "resolve" && action === null) {
      setActionError("Choose what to do");
      // brings the choices into view, in case the popup is scrolled past them.
      document.getElementById(`${id}-choices`)?.scrollIntoView({ block: "nearest" });
      return;
    }
    // the server needs a note for both.
    const text = note.trim();
    if (text === "") {
      setNoteErrors(["Please write a short note"]);
      const field = document.getElementById(`${id}-note`);
      field?.focus();
      // waits one screen draw, so the red line exists, then brings the whole note box into view.
      requestAnimationFrame(() => field?.parentElement?.scrollIntoView({ block: "nearest" }));
      return;
    }

    setSending(kind);
    try {
      // dismiss sends the note only. resolve sends the action too.
      await api.post(`/admin/reports/${reportId}/${kind}`, kind === "resolve" ? { action, note: text } : { note: text });
      onDone(`Report #${reportId} was ${kind === "resolve" ? "resolved" : "dismissed"}.`);
    } catch (failure) {
      // 409 means the report was closed in the meantime, for example in another tab.
      if (getErrorStatus(failure) === 409) {
        onDone(getErrorMessage(failure));
        return;
      }
      const fieldMessages = getFieldErrors(failure).note;
      if (fieldMessages) setNoteErrors(fieldMessages);
      else setFormError(getErrorMessage(failure));
      setSending(null);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      // "cancel" happens on the "escape" key. the popup is closed by the parent.
      onCancel={(event) => {
        event.preventDefault();
        if (!sending) onClose();
      }}
      // covers a browser that closes the popup by itself.
      onClose={() => {
        if (!dialogRef.current?.open) onClose();
      }}
      // the popup is at most 80% of the screen height, and never taller than 34rem.
      // it is a column: the title and the buttons stay still, and only the middle scrolls.
      // "open:flex" sets the column only while open, so a closed popup stays hidden.
      className="m-auto max-h-[min(80dvh,34rem)] w-[calc(100%-1.5rem)] max-w-lg flex-col overflow-hidden rounded-2xl border border-primary/60 bg-surface p-0 text-sm text-foreground shadow-glow backdrop:bg-black/70 open:flex"
    >
      {/* the colored line at the top, and the close button. both stay still. */}
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-primary" />
      <CloseButton onClick={onClose} disabled={sending !== null} className="absolute top-3 right-3 z-10" />

      {/* the scrolling middle. "min-h-0" lets it become smaller than its content. */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-5 pt-8 pb-3">
        {/* the top part scrolls with the rest, so the choices get more room. */}
        <div className="flex shrink-0 flex-col items-center gap-3">
          <PopupTop titleId={`${id}-title`} title={`Report #${reportId}`} icon="flag"
            detail={report && (
              <span className="text-xs">
                {REPORT_REASONS.find((item) => item.value === report.reason)?.label ?? report.reason}
                {/* safety: who sent a report is shown to admins only. */}
                {" · sent by "}
                <PersonLink person={report.reporter} />
                {` · Reported ${formatDay(report.created_at)}, ${formatTime(report.created_at)}`}
              </span>
            )} />
        </div>
        {error && <ErrorState title="Could not load the report" message={error} onRetry={reload} />}
        {!error && !report && <LoadingState />}
        {!error && report && (
          <>
            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-accent">The reported {report.target_type}</h3>
              <ReportedContent report={report} />
            </section>

            {report.details && (
              <section className="flex flex-col gap-1">
                <h3 className="font-semibold">What the reporter wrote</h3>
                <ShowMore text={report.details} lines={3} className="text-muted" />
              </section>
            )}

            {report.status !== "open" ? (
              // a closed report can not change, so only the outcome is shown.
              <section className="flex flex-col gap-1 rounded-xl border border-line bg-surface-raised p-3">
                <h3 className="font-semibold">
                  {report.status === "resolved" ? "Resolved" : "Dismissed"}
                  {report.resolver && ` by ${report.resolver.name}`}
                  {report.resolved_at && ` · ${formatDay(report.resolved_at)}`}
                </h3>
                <ShowMore text={report.resolution_note ?? ""} lines={3} className="text-muted" />
              </section>
            ) : (
              <div className="flex flex-col gap-3 border-t border-line pt-3">
                {/* a "fieldset" groups the choices, and its "legend" is the question. */}
                <fieldset id={`${id}-choices`} className="flex flex-col gap-1.5">
                  <legend className="mb-1.5 font-semibold">What to do</legend>
                  {choicesFor(report).map((choice) => (
                    <label key={choice.value}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-background/60 px-3 py-1.5 hover:border-primary/60 has-checked:border-primary has-checked:bg-primary/10 ${actionError ? "border-danger/70" : "border-line"}`}>
                      <input
                        type="radio"
                        name={`${id}-action`}
                        checked={action === choice.value}
                        onChange={() => {
                          setAction(choice.value);
                          setActionError("");
                        }}
                        className="h-4.5 w-4.5 shrink-0 appearance-none rounded-full border-2 border-muted/60 checked:border-[5px] checked:border-primary checked:bg-white"
                      />
                      <span className="flex flex-col">
                        <span className="font-semibold">{choice.label}</span>
                        <span className="text-xs text-muted">{choice.hint}</span>
                      </span>
                    </label>
                  ))}
                  {actionError && (
                    <p role="alert" className="flex items-center gap-1.5 text-xs text-danger">
                      <WarningIcon className="h-3.5 w-3.5 shrink-0" />
                      {actionError}
                    </p>
                  )}
                </fieldset>

                <TextAreaField
                  id={`${id}-note`}
                  label="Note"
                  rows={2}
                  placeholder="Why this was decided"
                  value={note}
                  maxLength={NOTE_MAX}
                  errors={noteErrors}
                  errorIcon
                  onChange={(event) => setNote(event.target.value)}
                />

                <p className="text-xs text-muted">
                  Resolving also closes other open reports about the same {report.target_type}. Dismissing closes only this one.
                </p>

              </div>
            )}
          </>
        )}
      </div>
      {/* the bottom bar is outside the scrolling middle, so both buttons are always in view. */}
      {!error && report?.status === "open" && (
        <div className="flex shrink-0 flex-col gap-2 border-t border-line px-5 py-3">
          {formError && (
            <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-danger">
              {formError}
            </p>
          )}
          {/* both buttons share the width. */}
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={() => void send("dismiss")} disabled={sending !== null} className={`${buttonStyles({ variant: "outline" })} flex-1`}>
              <BanIcon className="h-4 w-4 text-accent" />
              {sending === "dismiss" ? "Dismissing..." : "Dismiss report"}
            </button>
            <button type="button" onClick={() => void send("resolve")} disabled={sending !== null} className={`${buttonStyles()} flex-1`}>
              <CheckIcon className="h-4 w-4" />
              {sending === "resolve" ? "Resolving..." : "Resolve"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
