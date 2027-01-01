// "use client" must be the very first line. the form remembers what is typed.
"use client";

// borrows useState (remember a value) and the type of a form "send" event.
import { useState, type FormEvent } from "react";
// borrows the shared button look and text box.
import { buttonStyles } from "@/components/ui/button-styles";
import { FormField } from "@/components/ui/form-field";
// borrows the error helpers.
import { getErrorMessage, getErrorStatus, getFieldErrors, type FieldErrors } from "@/lib/api-error";
// borrows the save helpers and the text limits.
import { SUBJECT_CATEGORY_MAX, SUBJECT_CODE_MAX, SUBJECT_NAME_MAX, createLookup, updateLookup } from "@/lib/admin";
// borrows the shape of a subject.
import type { AdminSubject } from "@/types/admin";
// borrows the small drawings of the buttons.
import { CloseIcon, PlusSignIcon, CheckIcon } from "@/components/ui/icons";

// the props: the subject to edit (null means "add a new one"), and what to do at the end.
type SubjectFormProps = {
  subject: AdminSubject | null;
  onSaved: (message: string) => void;
  onCancel: () => void;
};

/**
 * the form that adds or edits one subject.
 */
export function SubjectForm({ subject, onSaved, onCancel }: SubjectFormProps) {
  // the three boxes start with the saved values, or empty.
  const [name, setName] = useState(subject?.name ?? "");
  const [category, setCategory] = useState(subject?.category ?? "");
  const [code, setCode] = useState(subject?.course_code ?? "");
  // the problems to show.
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // checks the boxes, sends the request, and shows any problem.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    if (isSaving) return;
    setFormError(null);

    // a quick check, so an empty name needs no request.
    if (name.trim() === "") {
      setFieldErrors({ name: ["Enter a name"] });
      return;
    }
    setFieldErrors({});

    // the values without outer spaces. an empty optional box means "no value" (null).
    const values = { name: name.trim(), category: category.trim() || null, course_code: code.trim() || null };
    setIsSaving(true);
    try {
      if (subject) {
        await updateLookup("subjects", subject.id, values);
        onSaved("Subject saved.");
      } else {
        await createLookup("subjects", values);
        onSaved("Subject added.");
      }
    } catch (error) {
      const status = getErrorStatus(error);
      const serverErrors = getFieldErrors(error);
      if (status === 409) {
        // the name or the course code is taken, so the message sits under that box.
        const message = getErrorMessage(error);
        setFieldErrors(message.includes("course code") ? { course_code: [message] } : { name: [message] });
      } else if (status === 400 && Object.keys(serverErrors).length > 0) {
        setFieldErrors(serverErrors);
      } else {
        // a server problem, a stopped server, or too many requests.
        setFormError(getErrorMessage(error));
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby="subject-form-title"
      className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 p-4 shadow-glow sm:p-6"
    >
      <h2 id="subject-form-title" className="font-display text-lg font-semibold">
        {subject ? "Edit subject" : "Add subject"}
      </h2>

      {formError && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-[2fr_2fr_1fr]">
        {/* autoFocus puts the cursor in the first box when the form opens. */}
        <FormField id="subject-name" label="Name" autoFocus maxLength={SUBJECT_NAME_MAX} value={name} onChange={(event) => setName(event.target.value)} errors={fieldErrors.name} />
        <FormField id="subject-category" label="Category" optional maxLength={SUBJECT_CATEGORY_MAX} value={category} onChange={(event) => setCategory(event.target.value)} errors={fieldErrors.category} />
        <FormField id="subject-code" label="Course code" optional maxLength={SUBJECT_CODE_MAX} value={code} onChange={(event) => setCode(event.target.value)} errors={fieldErrors.course_code} />
      </div>

      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onCancel} disabled={isSaving} className={buttonStyles({ variant: "outline" })}>
          <CloseIcon className="h-4 w-4 text-danger" />
          Cancel
        </button>
        <button type="submit" disabled={isSaving} className={buttonStyles()}>
          {subject ? <CheckIcon className="h-5 w-5" /> : <PlusSignIcon className="h-4.5 w-4.5" />}
          {isSaving ? "Saving..." : subject ? "Save changes" : "Add subject"}
        </button>
      </div>
    </form>
  );
}
