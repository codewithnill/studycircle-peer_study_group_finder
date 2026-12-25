// "use client" must be the very first line. this form runs in the browser.
"use client";

// borrows FormEvent (the type of a form send), useEffect (run after drawing),
// useRef (keep a link to an element), and useState (remember a value).
import { type FormEvent, useEffect, useRef, useState } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared text box and text area.
import { FormField, TextAreaField } from "@/components/ui/form-field";
// borrows the shared dropdown.
import { Select, type SelectOption } from "@/components/ui/select";
// borrows the helper that sorts server errors by field.
import { getFieldErrors, type FieldErrors } from "@/lib/api-error";
// borrows the department list and the "Other" value.
import { DEPARTMENTS, OTHER_DEPARTMENT } from "@/lib/departments";
// borrows the limits, the save call, and the error words.
import {
  BIO_MAX_LENGTH,
  DEPARTMENT_TEXT_MAX_LENGTH,
  getProfileError,
  NAME_MAX_LENGTH,
  PROFILE_TARGETS,
  updateProfile,
  YEARS,
  type ProfileChanges,
} from "@/lib/profile";
// borrows the shape of the own profile.
import type { OwnProfile } from "@/types/profile";

// the choices of the two dropdowns.
const DEPARTMENT_OPTIONS: SelectOption[] = [
  ...DEPARTMENTS.map((name) => ({ value: name, label: name })),
  { value: OTHER_DEPARTMENT, label: "Other" },
];
const YEAR_OPTIONS: SelectOption[] = YEARS.map((year) => ({ value: String(year), label: `Year ${year}` }));

const CARD = "rounded-2xl border border-line bg-surface/70 p-6";

type ProfileDetailsProps = {
  profile: OwnProfile;
  isEditing: boolean;
  onEdit: () => void;
  onClose: () => void;
  onSaved: (profile: OwnProfile) => void;
};

// the details card. it shows the values, or a form after "Edit profile".
export function ProfileDetails({ profile, isEditing, onEdit, onClose, onSaved }: ProfileDetailsProps) {
  // true right after a good save, to show a short message.
  const [isSaved, setIsSaved] = useState(false);
  // a link to the "Edit profile" button, and a note that the form was open.
  const editRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);

  // after the form closes, the keyboard focus goes back to "Edit profile",
  // so a keyboard user does not start again from the top of the page.
  useEffect(() => {
    if (isEditing) {
      wasEditing.current = true;
    } else if (wasEditing.current) {
      wasEditing.current = false;
      editRef.current?.focus();
    }
  }, [isEditing]);

  if (isEditing) {
    return (
      <ProfileForm
        profile={profile}
        onClose={onClose}
        onSaved={(next) => {
          setIsSaved(true);
          onSaved(next);
        }}
      />
    );
  }

  // the rows of the read view. an empty value gets quiet words.
  const rows = [
    { label: "Name", value: profile.name },
    { label: "Department", value: profile.department },
    { label: "Year of study", value: profile.academic_year ? `Year ${profile.academic_year}` : null },
    { label: "Bio", value: profile.bio },
  ];

  return (
    <section aria-labelledby="details-title" className={`${CARD} flex flex-col gap-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="details-title" className="font-display text-lg font-semibold">
          About you
        </h2>
        <button
          ref={editRef}
          type="button"
          onClick={() => {
            setIsSaved(false);
            onEdit();
          }}
          className={buttonStyles({ variant: "outline", size: "sm" })}
        >
          Edit profile
        </button>
      </div>
      {isSaved && (
        <p role="status" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
          Your profile was saved.
        </p>
      )}
      <dl className="grid gap-4 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className={`min-w-0 ${row.label === "Bio" ? "sm:col-span-2" : ""}`}>
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{row.label}</dt>
            <dd className="mt-1 text-sm wrap-break-word whitespace-pre-line">
              {row.value || <span className="text-muted">Not added yet</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

type ProfileFormProps = {
  profile: OwnProfile;
  onClose: () => void;
  onSaved: (profile: OwnProfile) => void;
};

// the edit form. it starts with the saved values.
function ProfileForm({ profile, onClose, onSaved }: ProfileFormProps) {
  // a saved department that is not in the list belongs in the "Other" text box.
  const saved = profile.department ?? "";
  const isListed = saved === "" || DEPARTMENTS.includes(saved);

  const [name, setName] = useState(profile.name);
  const [choice, setChoice] = useState(isListed ? saved : OTHER_DEPARTMENT);
  const [other, setOther] = useState(isListed ? "" : saved);
  const [year, setYear] = useState(profile.academic_year ? String(profile.academic_year) : "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // runs when the form is sent with the button or the Enter key.
  async function save(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    // the server also removes spaces at both ends.
    const cleanName = name.trim();
    if (cleanName === "") {
      setFieldErrors({ name: ["Enter your name."] });
      return;
    }
    const department = (choice === OTHER_DEPARTMENT ? other : choice).trim();
    // only changed values are sent. null clears a value.
    const changes: ProfileChanges = {};
    if (cleanName !== profile.name) changes.name = cleanName;
    if (department !== saved) changes.department = department || null;
    if ((year ? Number(year) : null) !== profile.academic_year) changes.academic_year = year ? Number(year) : null;
    if (bio.trim() !== (profile.bio ?? "")) changes.bio = bio.trim() || null;
    // nothing changed: close without a request, because the server refuses an empty one.
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    setIsBusy(true);
    try {
      onSaved(await updateProfile(changes));
    } catch (caught) {
      const fields = getFieldErrors(caught);
      // errors for a field show under it. other errors show in one red box.
      if (Object.keys(fields).length > 0) setFieldErrors(fields);
      else setError(getProfileError(caught));
      setIsBusy(false);
    }
  }

  return (
    <form onSubmit={save} noValidate aria-labelledby="edit-title" className={`${CARD} flex flex-col gap-4`}>
      <h2 id="edit-title" className="font-display text-lg font-semibold">
        Edit profile
      </h2>
      <FormField
        id="profile-name"
        label="Name"
        autoFocus
        autoComplete="name"
        maxLength={NAME_MAX_LENGTH}
        value={name}
        onChange={(event) => setName(event.target.value)}
        errors={fieldErrors.name}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          id={PROFILE_TARGETS.department}
          label="Department"
          optional
          placeholder="Choose a department"
          emptyOptionLabel="No department"
          options={DEPARTMENT_OPTIONS}
          value={choice}
          onChange={setChoice}
          errors={choice === OTHER_DEPARTMENT ? undefined : fieldErrors.department}
        />
        <Select
          id={PROFILE_TARGETS.year}
          label="Year of study"
          optional
          placeholder="Choose a year"
          emptyOptionLabel="No year"
          options={YEAR_OPTIONS}
          value={year}
          onChange={setYear}
          errors={fieldErrors.academic_year}
        />
      </div>
      {choice === OTHER_DEPARTMENT && (
        <FormField
          id="profile-department-other"
          label="Your department"
          maxLength={DEPARTMENT_TEXT_MAX_LENGTH}
          value={other}
          onChange={(event) => setOther(event.target.value)}
          errors={fieldErrors.department}
        />
      )}
      <TextAreaField
        id={PROFILE_TARGETS.bio}
        label="Bio"
        optional
        rows={4}
        placeholder="For example: I like solving problems together before exams."
        maxLength={BIO_MAX_LENGTH}
        value={bio}
        onChange={(event) => setBio(event.target.value)}
        errors={fieldErrors.bio}
      />
      {error && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {error}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} disabled={isBusy} className={buttonStyles({ variant: "ghost" })}>
          Cancel
        </button>
        <button type="submit" disabled={isBusy} className={buttonStyles()}>
          {isBusy ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
