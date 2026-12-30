// "use client" must be the very first line. the form runs in the browser,
// because it remembers what is typed and reacts to clicks.
"use client";

// useState remembers a value between draws. FormEvent describes the "send" event of a form.
import { type FormEvent, type ReactNode, useState } from "react";
// Link moves between pages without loading the whole app again.
import Link from "next/link";
// borrows the line drawings of the study hub, for the two small headings.
import { HubIcon, type HubIconName } from "@/components/dashboard/hub-look";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared date field, text boxes, and dropdown, so this form matches every other form.
import { DatePicker } from "@/components/ui/date-picker";
import { FieldMessages, FormField, TextAreaField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
// borrows the box where the leader writes the join questions.
import { QuestionsEditor } from "@/components/groups/questions-editor";
// borrows the shared tick box.
import { TickBox } from "@/components/ui/tick-box";
// borrows the helpers that read the server's error replies.
import { getErrorMessage, getErrorStatus, getFieldErrors, type FieldErrors } from "@/lib/api-error";
// borrows "today" in bangladesh. no earlier exam day can be picked.
import { todayInBangladesh } from "@/lib/exam-date";
// borrows the limits, the checks, and the type of the form values.
import {
  checkGroupForm,
  EXAM_DATE_IN_PAST_MESSAGE,
  GROUP_DESCRIPTION_MAX_LENGTH,
  GROUP_FIELD_ORDER,
  GROUP_LOCATION_MAX_LENGTH,
  GROUP_SIZE_MAX,
  GROUP_SIZE_MIN,
  GROUP_TITLE_MAX_LENGTH,
  GROUP_TOPIC_MAX_LENGTH,
  LOCATION_REQUIRED_MESSAGE,
  SIZE_BELOW_MEMBERS_MESSAGE,
  toGroupUpdateBody,
  type GroupFormValues,
} from "@/lib/group-form";
// borrows the shape of one subject or level row.
import type { LookupOption } from "@/types/group";

// the two modes. the values are the exact words of the fixed values file.
const MODE_OPTIONS = [
  { value: "online", label: "Online" },
  { value: "in_person", label: "In person" },
];

// the id of each control is this word plus the field name, so no id clashes with another part of the page.
const ID_PREFIX = "group-";

// turns the rows of the api into dropdown choices. a dropdown value is always text.
function toOptions(rows: LookupOption[]) {
  return rows.map((row) => ({ value: String(row.id), label: row.name }));
}

// the picture on the button: a team of people. it says that a group is being made.
// screen readers skip it, because the words say enough.
function AddGroupIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] shrink-0">
      <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.3a3.5 3.5 0 0 1 0 6.4M17.5 14.4c2.1.8 3.5 3 3.5 5.6" />
    </svg>
  );
}

/**
 * a small heading inside the form, with a thin line after it. it only helps the eye find a part.
 */
function PartHeading({ icon, children }: { icon: HubIconName; children: string }) {
  return (
    <div className="flex items-center gap-3">
      {/* the icon is decoration, and the words carry the meaning. */}
      <span className="text-primary"><HubIcon name={icon} className="h-4 w-4" /></span>
      <h2 className="font-display text-sm font-semibold">{children}</h2>
      {/* the line takes all the room that is left. */}
      <span aria-hidden="true" className="h-px flex-1 bg-linear-to-r from-primary/40 to-transparent" />
    </div>
  );
}

// moves the cursor to the first box on the screen that has an error.
function focusFirstError(errors: FieldErrors) {
  // the question boxes are checked after the other boxes, so the upper boxes get the cursor first.
  const first = GROUP_FIELD_ORDER.find((field) => errors[field]) ?? Object.keys(errors).find((key) => key.startsWith("questions_"));
  if (first) document.getElementById(`${ID_PREFIX}${first}`)?.focus();
}

// the props of the form.
type GroupFormProps = {
  // the values the form starts with.
  initialValues: GroupFormValues;
  subjects: LookupOption[];
  levels: LookupOption[];
  submitLabel: string;
  busyLabel: string;
  // the picture before the button words. "null" shows none.
  submitIcon?: ReactNode;
  // true keeps the button off until something differs from the starting values. the edit page uses it.
  requireChange?: boolean;
  // when given, a "cancel" link to this address shows beside the button.
  cancelHref?: string;
  // the saved exam date of an existing group. it may stay even after that day has passed.
  savedExamDate?: string;
  // runs after every change, for example to save a draft.
  onChange?: (values: GroupFormValues) => void;
  // sends the values. it throws the request error, and the form shows it.
  // after a good send, the parent moves to another page.
  onSubmit: (values: GroupFormValues) => Promise<void>;
};

/**
 * the form of a study group. it knows nothing about "create" or "edit":
 * the parent gives the starting values, the button words, and the send function.
 */
export function GroupForm({
  initialValues,
  subjects,
  levels,
  submitLabel,
  busyLabel,
  submitIcon = <AddGroupIcon />,
  cancelHref,
  requireChange = false,
  savedExamDate,
  onChange,
  onSubmit,
}: GroupFormProps) {
  // what is in the boxes now.
  const [values, setValues] = useState(initialValues);
  // the messages under the boxes.
  const [errors, setErrors] = useState<FieldErrors>({});
  // the message of the red box above the button, or null.
  const [formError, setFormError] = useState<string | null>(null);
  // true while the request runs.
  const [isBusy, setIsBusy] = useState(false);

  // true when the group meets in person, so the location is required.
  const isInPerson = values.mode === "in_person";

  // true when a save would send nothing new. both sides are turned into the request body first,
  // so extra spaces alone do not count, and a change that is undone counts as no change.
  const isUnchanged =
    requireChange && JSON.stringify(toGroupUpdateBody(values)) === JSON.stringify(toGroupUpdateBody(initialValues));

  // saves one value and removes the old error of that box.
  function change<Key extends keyof GroupFormValues>(key: Key, value: GroupFormValues[Key]) {
    const next = { ...values, [key]: value };
    setValues(next);
    onChange?.(next);
    setErrors((previous) => {
      const rest = { ...previous };
      delete rest[key];
      // the location rule depends on the mode, so a new mode also removes the location error.
      if (key === "mode") delete rest.location;
      return rest;
    });
  }

  // puts the reply of a failed send in the right place.
  function showError(error: unknown) {
    const status = getErrorStatus(error);
    const message = getErrorMessage(error);
    // starts with the field list of a 400 reply.
    let fields = status === 400 ? getFieldErrors(error) : {};

    // some replies name no field, so the message itself tells which box is wrong.
    if (Object.keys(fields).length === 0) {
      if (message === LOCATION_REQUIRED_MESSAGE) fields = { location: [message] };
      else if (message === EXAM_DATE_IN_PAST_MESSAGE) fields = { exam_date: [message] };
      else if (message === "This subject does not exist") fields = { subject_id: [message] };
      else if (message === "This level does not exist") fields = { level_id: [message] };
      // the 409 of a size below the member count belongs under "maximum size".
      else if (message === SIZE_BELOW_MEMBERS_MESSAGE) fields = { max_size: [message] };
    }

    // at least one message must belong to a box that is on the screen.
    if (GROUP_FIELD_ORDER.some((field) => fields[field]) || fields.questions) {
      setErrors(fields);
      focusFirstError(fields);
      return;
    }

    // 429, a server error, no reply, and anything else: one red box.
    if (status === 429) setFormError("Too many tries. Please wait one minute, then try again.");
    else if (status !== null && status >= 500) setFormError("The server had a problem. Please try again.");
    else setFormError(message);
  }

  // runs when the button or the enter key sends the form.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    // a second press during a request does nothing, so one group is not made twice.
    // the enter key does nothing too while there is nothing to save.
    if (isBusy || isUnchanged) return;

    setFormError(null);
    const found = checkGroupForm(values, subjects, levels, savedExamDate);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusFirstError(found);
      return;
    }

    setIsBusy(true);
    try {
      await onSubmit(values);
      // the button stays busy on purpose, because the page is about to change.
    } catch (error) {
      setIsBusy(false);
      showError(error);
    }
  }

  return (
    // "noValidate" turns off the browser's own popup messages, so only the messages of the site show.
    // the same glowing card as the last band of the landing page: a violet border, a soft tint, and the violet glow.
    <form
      noValidate
      onSubmit={handleSubmit}
      className="relative flex flex-col gap-5 rounded-2xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 p-4 shadow-glow sm:p-8"
    >
      {/* a thin violet to cyan line along the top of the card. it is decoration only. */}
      <span aria-hidden="true" className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-linear-to-r from-primary via-electric to-accent" />

      <PartHeading icon="book">About the group</PartHeading>

      <FormField
        id="group-title"
        label="Title"
        type="text"
        placeholder="For example: Data Structures exam prep"
        maxLength={GROUP_TITLE_MAX_LENGTH}
        value={values.title}
        onChange={(event) => change("title", event.target.value)}
        errors={errors.title}
        aria-required
      />

      {/* two columns from 640px, one on a phone. "items-start" keeps each box at the top when one has an error. */}
      <div className="grid items-start gap-5 sm:grid-cols-2">
        <Select
          id="group-subject_id"
          label="Subject"
          placeholder="Choose a subject"
          options={toOptions(subjects)}
          value={values.subject_id}
          onChange={(value) => change("subject_id", value)}
          errors={errors.subject_id}
        />
        <Select
          id="group-level_id"
          label="Level"
          optional
          placeholder="None"
          emptyOptionLabel="None"
          options={toOptions(levels)}
          value={values.level_id}
          onChange={(value) => change("level_id", value)}
          errors={errors.level_id}
        />
      </div>

      <FormField
        id="group-topic"
        label="Topic"
        optional
        type="text"
        placeholder="For example: trees and graphs"
        maxLength={GROUP_TOPIC_MAX_LENGTH}
        value={values.topic}
        onChange={(event) => change("topic", event.target.value)}
        errors={errors.topic}
      />

      <TextAreaField
        id="group-description"
        label="Description"
        placeholder="What will the group study, and how often will it meet?"
        rows={5}
        maxLength={GROUP_DESCRIPTION_MAX_LENGTH}
        value={values.description}
        onChange={(event) => change("description", event.target.value)}
        errors={errors.description}
        aria-required
      />

      <PartHeading icon="calendar">Meeting and size</PartHeading>

      <div className="grid items-start gap-5 sm:grid-cols-2">
        <Select
          id="group-mode"
          label="Mode"
          placeholder="Choose a mode"
          options={MODE_OPTIONS}
          value={values.mode}
          onChange={(value) => change("mode", value)}
          errors={errors.mode}
        />
        {/* the location box always shows. only its label, hint, and rule follow the mode. */}
        <FormField
          id="group-location"
          label={isInPerson ? "Location" : "Area"}
          optional={!isInPerson}
          type="text"
          placeholder={isInPerson ? "For example: Boston Public Library" : "For example: Boston"}
          hint={isInPerson ? "Required for an in-person group." : "Needed only for an in-person group."}
          maxLength={GROUP_LOCATION_MAX_LENGTH}
          value={values.location}
          onChange={(event) => change("location", event.target.value)}
          errors={errors.location}
          aria-required={isInPerson}
        />
        <div className="flex flex-col gap-1.5">
          <DatePicker
            id="group-exam_date"
            label="Exam date"
            optional
            placeholder="No exam date"
            min={todayInBangladesh(new Date())}
            value={values.exam_date}
            onChange={(value) => change("exam_date", value)}
            errors={errors.exam_date}
          />
          <p className="text-xs text-muted">Today or a later day.</p>
        </div>
        <FormField
          id="group-max_size"
          label="Maximum size"
          // a text box with a number keypad on phones. a "number" box would change its value on mouse scroll.
          type="text"
          inputMode="numeric"
          placeholder="For example: 6"
          hint={`${GROUP_SIZE_MIN} to ${GROUP_SIZE_MAX} people, including you.`}
          maxLength={2}
          value={values.max_size}
          onChange={(event) => change("max_size", event.target.value)}
          errors={errors.max_size}
          aria-required
        />
      </div>

      {/* a thin line before the questions, which have their own label. */}
      <span aria-hidden="true" className="h-px bg-line" />

      <QuestionsEditor
        questions={values.questions}
        errors={errors}
        onChange={(questions) => {
          change("questions", questions);
          // a changed list moves the boxes, so every old question message is removed.
          setErrors((previous) =>
            Object.fromEntries(Object.entries(previous).filter(([key]) => !key.startsWith("questions"))),
          );
        }}
      />

      <div className="flex flex-col gap-1.5">
        {/* the whole row is a label, so a click anywhere on it ticks the box.
            "has-checked:" colors the row while the box inside it is ticked. */}
        <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-line bg-background/60 p-4 transition duration-200 hover:border-primary/60 has-checked:border-primary has-checked:bg-primary/10">
          {/* the shared tick box, also used by the attendance list. */}
          <TickBox
            id="group-members_can_post"
            checked={values.members_can_post}
            onChange={(event) => change("members_can_post", event.target.checked)}
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-foreground">Members can write posts</span>
            <span className="text-xs text-muted">When this is off, only the leader can write posts.</span>
          </span>
        </label>
        <FieldMessages id="group-members_can_post" errors={errors.members_can_post} />
      </div>

      {formError && (
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {formError}
        </div>
      )}

      {/* full width on a phone, on the right from 640px. "col-reverse" puts the main button on top on a phone. */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {cancelHref && (
          // "replace" keeps the back button from returning to the form.
          <Link href={cancelHref} replace className={buttonStyles({ variant: "outline" })}>
            Cancel
          </Link>
        )}
        <button type="submit" disabled={isBusy || isUnchanged} className={buttonStyles()}>
          {submitIcon}
          {isBusy ? busyLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
