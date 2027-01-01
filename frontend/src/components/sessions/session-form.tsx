"use client";

// borrows react's memory tool, and the type of a form send event.
import { useState, type FormEvent } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the small line drawings, for the plain plus sign.
import { HubIcon } from "@/components/dashboard/hub-look";
// borrows the drawings on the buttons.
import { CheckIcon, CloseIcon } from "@/components/ui/icons";
// borrows the shared date field, dropdown, and text boxes, so this form looks like every other form.
import { DatePicker } from "@/components/ui/date-picker";
import { FormField, TextAreaField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
// borrows the clock that picks the start time and the length.
import { TimeClock } from "@/components/sessions/time-clock";
// borrows the reader of the server's field errors.
import { getErrorStatus, getFieldErrors, type FieldErrors } from "@/lib/api-error";
// borrows today's date in bangladesh.
import { todayLocal } from "@/lib/exam-date";
// borrows the time helpers.
import { toLocalParts, zoneName, type TimeFormat } from "@/lib/session-time";
// borrows the limits, the request body shape, and the error words.
import * as rules from "@/lib/sessions";
// borrows the shapes. "import type" loads no running code.
import type { GroupMode } from "@/types/group";
import type { StudySession } from "@/types/session";

// adds "https://" to a google meet or zoom link that was pasted without it.
export function completeLink(text: string): string {
  // removes spaces that often come along with a copied link.
  const link = text.trim();
  // safety: only these two known websites are completed. any other text stays as typed.
  const isKnown = /^(meet\.google\.com|([a-z0-9-]+\.)?zoom\.us)\/\S+$/i.test(link);
  // an unfinished or unknown text is returned unchanged, so typing by hand still works.
  return isKnown ? `https://${link}` : text;
}

// writes a number of minutes in words, for example "1 hour 30 minutes".
export function lengthWords(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts = [
    hours > 0 ? `${hours} hour${hours > 1 ? "s" : ""}` : "",
    rest > 0 ? `${rest} minutes` : "",
  ];
  return parts.filter(Boolean).join(" ");
}

type SessionFormProps = {
  // the session being edited, or null for a new one.
  session: StudySession | null;
  // the mode a new session starts with (the group's own mode).
  defaultMode: GroupMode;
  timeFormat: TimeFormat;
  // sends the data. a failed request throws, and the form shows why.
  onSubmit: (body: rules.SessionBody) => Promise<void>;
  onCancel: () => void;
};

/** the form for a new session or a changed one. */
export function SessionForm({ session, defaultMode, timeFormat, onSubmit, onCancel }: SessionFormProps) {
  // the saved day and clock, when editing.
  const saved = session ? toLocalParts(session.scheduled_at) : null;

  // one piece of memory for each box. useState keeps a value between redraws.
  const [title, setTitle] = useState(session?.title ?? "");
  const [date, setDate] = useState(saved?.date ?? "");
  const [time, setTime] = useState(saved?.time ?? "19:00");
  const [length, setLength] = useState(session?.duration_minutes ?? 60);
  // what is wrong with a value being typed in the clock. empty means nothing.
  const [clockProblem, setClockProblem] = useState("");
  const [mode, setMode] = useState<GroupMode>(session?.mode ?? defaultMode);
  const [link, setLink] = useState(session?.meeting_link ?? "");
  const [location, setLocation] = useState(session?.location ?? "");
  const [topic, setTopic] = useState(session?.topic ?? "");
  const [description, setDescription] = useState(session?.description ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  // the moment the form was opened. it is remembered, so drawing the form stays predictable.
  const [openedAt] = useState(() => Date.now());
  // true when the session being edited is already running.
  const isRunning = session !== null && new Date(session.scheduled_at).getTime() <= openedAt;

  // true when an edit has changed nothing, so there is nothing to save.
  const isUnchanged =
    session !== null &&
    saved !== null &&
    title.trim() === session.title &&
    date === saved.date &&
    time === saved.time &&
    length === (session.duration_minutes ?? 60) &&
    mode === session.mode &&
    // only the box that belongs to the chosen mode is compared.
    (mode === "online" ? link.trim() === (session.meeting_link ?? "") : location.trim() === (session.location ?? "")) &&
    topic.trim() === (session.topic ?? "") &&
    description.trim() === (session.description ?? "");

  // checks the boxes in the browser first. the server checks everything again.
  function check(timeChanged: boolean): FieldErrors {
    const found: FieldErrors = {};
    if (title.trim().length < rules.TITLE_MIN) found.title = [`Write at least ${rules.TITLE_MIN} letters`];
    if (!date) found.date = ["Choose a day"];
    // an unchanged old time is allowed on an edit, the same as on the server.
    if (date && timeChanged) {
      // text without a zone is read in the time zone of the computer.
      const start = new Date(`${date}T${time}:00`).getTime();
      if (start <= Date.now()) found.time = ["The session must start in the future"];
      if (start > Date.now() + rules.MAX_DAYS_AHEAD * 24 * 60 * 60 * 1000) {
        found.date = ["The session must start within one year"];
      }
    }
    // a typed time that cannot be read stops the save.
    if (clockProblem) found.time = [clockProblem];
    if (mode === "online" && !link.trim().startsWith("https://")) {
      found.meeting_link = ["Write a full link that starts with https://"];
    }
    if (mode === "in_person" && !location.trim()) found.location = ["Write the place"];
    return found;
  }

  // runs when "Save" is pressed.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    const timeChanged = !saved || saved.date !== date || saved.time !== time;
    const found = check(timeChanged);
    setErrors(found);
    setProblem("");
    if (Object.keys(found).length > 0) return;

    setIsSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        topic: topic.trim() || null,
        description: description.trim() || null,
        // the time is left out when an edit did not change it.
        // "toISOString" turns the viewer's clock time into utc, which the server stores.
        ...(timeChanged && { scheduled_at: new Date(`${date}T${time}:00`).toISOString() }),
        duration_minutes: length,
        mode,
        // the server refuses a link on an in person session, and a place on an online one.
        location: mode === "in_person" ? location.trim() : null,
        meeting_link: mode === "online" ? link.trim() : null,
      });
    } catch (error) {
      const fields = getFieldErrors(error);
      setErrors(fields);
      // a 400 with a field list shows under the boxes, and everything else in the red box.
      if (getErrorStatus(error) !== 400 || Object.keys(fields).length === 0) {
        setProblem(rules.getSessionErrorText(error));
      } else {
        setProblem("Please check the marked boxes.");
      }
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      // "noValidate" turns off the browser's own popups, so the messages look like the rest of the app.
      noValidate
      aria-label={session ? "Edit session" : "New session"}
      className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 p-4 shadow-glow sm:p-6"
    >
      <h3 className="font-display text-lg font-semibold">{session ? "Edit session" : "New session"}</h3>
      {session && !isRunning && <p className="text-sm text-muted">Members are not told about changes.</p>}
      {/* a running session needs a louder warning, because people may be waiting in the meeting. */}
      {isRunning && (
        <p className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          This session has started. Members are not told about changes, so post in the group chat.
        </p>
      )}

      <FormField id="session-title" label="Title" value={title} maxLength={rules.TITLE_MAX} errors={errors.title}
        onChange={(event) => setTitle(event.target.value)} />

      <div className="grid gap-4 sm:grid-cols-2">
        <DatePicker id="session-date" label="Date" value={date} onChange={setDate} placeholder="Choose a day"
          min={todayLocal(new Date())} errors={errors.date ?? errors.scheduled_at} />
        <Select id="session-mode" label="Mode" value={mode} onChange={(value) => setMode(value as GroupMode)}
          options={[{ value: "online", label: "Online" }, { value: "in_person", label: "In person" }]} />
      </div>

      <TimeClock time={time} length={length} timeFormat={timeFormat} errors={errors.time ?? errors.duration_minutes}
        onTimeChange={setTime} onLengthChange={setLength} onProblem={setClockProblem} />
      {/* tells the leader which clock the start time uses. */}
      <p className="text-xs text-muted">Times are in your time zone ({zoneName(new Date(date ? `${date}T${time}:00` : openedAt))}).</p>

      {mode === "online" ? (
        <FormField id="session-link" label="Meeting link" type="url" value={link} maxLength={rules.LINK_MAX}
          placeholder="https://meet.example.com/abc" errors={errors.meeting_link}
          onChange={(event) => setLink(completeLink(event.target.value))} />
      ) : (
        <FormField id="session-location" label="Location" value={location} maxLength={rules.PLACE_MAX}
          errors={errors.location} onChange={(event) => setLocation(event.target.value)} />
      )}

      <FormField id="session-topic" label="Topic" optional value={topic} maxLength={rules.TOPIC_MAX} errors={errors.topic}
        onChange={(event) => setTopic(event.target.value)} />
      <TextAreaField id="session-description" label="Description" optional rows={3} value={description}
        maxLength={rules.DESCRIPTION_MAX} errors={errors.description}
        onChange={(event) => setDescription(event.target.value)} />

      {problem && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {problem}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={isSaving || isUnchanged} className={buttonStyles()}>
          {session ? <CheckIcon className="h-4 w-4" /> : <HubIcon name="plus" className="h-4 w-4" />}
          {isSaving ? "Saving..." : session ? "Save changes" : "Create session"}
        </button>
        <button type="button" disabled={isSaving} onClick={onCancel} className={buttonStyles({ variant: "outline" })}>
          <CloseIcon className="h-4 w-4 text-danger" />
          Close
        </button>
        {isUnchanged && <span className="text-xs text-muted">No changes yet.</span>}
      </div>
    </form>
  );
}
