// "use client" must be the very first line. the form remembers what is typed.
"use client";

// borrows useState (remember a value) and the type of a form "send" event.
import { useState, type FormEvent } from "react";
// borrows the shared button look, text box, and long text box.
import { buttonStyles } from "@/components/ui/button-styles";
import { FormField, TextAreaField } from "@/components/ui/form-field";
// borrows the error helpers.
import { getErrorMessage, getErrorStatus, getFieldErrors, type FieldErrors } from "@/lib/api-error";
// borrows the save helpers and the limits.
import { LEVEL_DESCRIPTION_MAX, LEVEL_NAME_MAX, LEVEL_SORT_MAX, createLookup, updateLookup } from "@/lib/admin";
// borrows the shape of a level.
import type { AdminLevel } from "@/types/admin";
// borrows the small drawings of the buttons.
import { CloseIcon, PlusSignIcon, CheckIcon } from "@/components/ui/icons";

// the props: the level to edit (null means "add a new one"), and what to do at the end.
type LevelFormProps = {
  level: AdminLevel | null;
  onSaved: (message: string) => void;
  onCancel: () => void;
};

/**
 * the form that adds or edits one level.
 */
export function LevelForm({ level, onSaved, onCancel }: LevelFormProps) {
  // the boxes start with the saved values, or empty.
  const [name, setName] = useState(level?.name ?? "");
  const [description, setDescription] = useState(level?.description ?? "");
  const [order, setOrder] = useState(level ? String(level.sort_order) : "");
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

    // quick checks before any request.
    const errors: FieldErrors = {};
    if (name.trim() === "") errors.name = ["Enter a name"];
    if (description.trim() === "") errors.description = ["Enter a description"];
    const orderText = order.trim();
    // the order may stay empty. otherwise it must be plain digits inside the limit.
    if (orderText !== "" && (!/^\d+$/.test(orderText) || Number(orderText) > LEVEL_SORT_MAX)) {
      errors.sort_order = [`Use a whole number from 0 to ${LEVEL_SORT_MAX}`];
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    // an empty order is left out of the request.
    const values = {
      name: name.trim(),
      description: description.trim(),
      ...(orderText === "" ? {} : { sort_order: Number(orderText) }),
    };
    setIsSaving(true);
    try {
      if (level) {
        await updateLookup("levels", level.id, values);
        onSaved("Level saved.");
      } else {
        await createLookup("levels", values);
        onSaved("Level added.");
      }
    } catch (error) {
      const status = getErrorStatus(error);
      const serverErrors = getFieldErrors(error);
      if (status === 409) {
        setFieldErrors({ name: [getErrorMessage(error)] });
      } else if (status === 400 && Object.keys(serverErrors).length > 0) {
        setFieldErrors(serverErrors);
      } else {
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
      aria-labelledby="level-form-title"
      className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 p-4 shadow-glow sm:p-6"
    >
      <h2 id="level-form-title" className="font-display text-lg font-semibold">
        {level ? "Edit level" : "Add level"}
      </h2>

      {formError && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-[3fr_1fr]">
        <FormField id="level-name" label="Name" autoFocus maxLength={LEVEL_NAME_MAX} value={name} onChange={(event) => setName(event.target.value)} errors={fieldErrors.name} />
        <FormField id="level-order" label="Order" optional inputMode="numeric" maxLength={5} value={order} onChange={(event) => setOrder(event.target.value)} errors={fieldErrors.sort_order} />
      </div>
      <TextAreaField id="level-description" label="Description" rows={2} maxLength={LEVEL_DESCRIPTION_MAX} value={description} onChange={(event) => setDescription(event.target.value)} errors={fieldErrors.description} />

      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onCancel} disabled={isSaving} className={buttonStyles({ variant: "outline" })}>
          <CloseIcon className="h-4 w-4 text-danger" />
          Cancel
        </button>
        <button type="submit" disabled={isSaving} className={buttonStyles()}>
          {level ? <CheckIcon className="h-5 w-5" /> : <PlusSignIcon className="h-4.5 w-4.5" />}
          {isSaving ? "Saving..." : level ? "Save changes" : "Add level"}
        </button>
      </div>
    </form>
  );
}
