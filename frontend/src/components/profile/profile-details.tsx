// "use client" must be the very first line. this form runs in the browser.
"use client";

// borrows FormEvent (the type of a form send) and useState (remember a value).
import { type FormEvent, useState } from "react";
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
// borrows the small drawings of the buttons.
import { CloseIcon, CheckIcon } from "@/components/ui/icons";

// the choices of the two dropdowns.
const DEPARTMENT_OPTIONS: SelectOption[] = [
  ...DEPARTMENTS.map((name) => ({ value: name, label: name })),
  { value: OTHER_DEPARTMENT, label: "Other" },
];
const YEAR_OPTIONS: SelectOption[] = YEARS.map((year) => ({ value: String(year), label: `Year ${year}` }));

const CARD = "rounded-2xl border border-line bg-surface/70 p-6";

type ProfileFormProps = {
  profile: OwnProfile;
  onClose: () => void;
  onSaved: (profile: OwnProfile) => void;
};

// the edit form of the "About" card. it starts with the saved values.
export function ProfileForm({ profile, onClose, onSaved }: ProfileFormProps) {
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
  // an admin is not a student, so department and year are not asked.
  const isAdmin = profile.role === "admin";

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
      {!isAdmin && (
        <>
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
        </>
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
        <button type="button" onClick={onClose} disabled={isBusy} className={buttonStyles({ variant: "outline" })}>
          <CloseIcon className="h-4 w-4 text-danger" />
          Cancel
        </button>
        <button type="submit" disabled={isBusy} className={buttonStyles()}>
          <CheckIcon className="h-5 w-5" />
          {isBusy ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
