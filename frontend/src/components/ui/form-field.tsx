// borrows only types from react (nothing runs in the browser from this line):
// InputHTMLAttributes describes every normal setting of an <input>, and ReactNode is "anything react can draw".
// TextareaHTMLAttributes does the same for a <textarea> (a box with many lines).
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
// borrows the warning triangle shown before an error line.
import { WarningIcon } from "@/components/ui/icons";

// note: this file has no "use client" line. it has no hooks, and only client components import it,
// so it already runs in the browser as part of those forms.
// it lives in components/ui/ because every form of the site uses it, not only the login and sign up forms.

/**
 * gives the text with a capital first letter.
 * the server's field messages start with the field name in lowercase (for example "email must be an email"),
 * so this makes them read like a normal sentence on the screen.
 */
export function toSentence(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * gives the tailwind classes for a text box or a dropdown box.
 * a red border shows only when the field has an error, because red means "something is wrong" (design system).
 */
export function inputClasses(hasError: boolean): string {
  // the shared look: 44px tall (the same as the md button), rounded, the dark inner box color,
  // a violet border on hover, and a violet border with a soft glow while the box has the focus.
  // the focus look: one violet border with a soft violet glow (a "ring") around it, in place of the cyan outline.
  // the cyan outline from globals.css stays on buttons and links. a text box gets ":focus-visible" whenever it is typed in,
  // so without this it would show the outline and the violet border together.
  // "outline-hidden" makes the outline see-through instead of removing it, so it still shows in windows high contrast mode.
  // the "!" at the end makes it win over the global outline rule.
  // safety for keyboard users: a visible focus sign is required, and the ring keeps it clear on the dark background.
  const base =
    "h-11 w-full rounded-xl border bg-background/60 px-3.5 text-sm text-foreground placeholder:text-muted/70 transition duration-200 hover:border-primary/60 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-hidden!";
  // the autofill look. when the browser fills a box by itself (a saved email or password),
  // chrome and edge paint it in their own light color with pale text, which looks like a placeholder.
  // "autofill:" applies a class only to a box the browser filled.
  // the browser's own background cannot be changed directly, so a very wide inner shadow
  // in the page color covers it, and -webkit-text-fill-color sets the text back to the normal soft white.
  const autofill =
    "autofill:shadow-[inset_0_0_0_1000px_var(--color-background)] autofill:[-webkit-text-fill-color:var(--color-foreground)]";

  return `${base} ${autofill} ${hasError ? "border-danger/70" : "border-line"}`;
}

/**
 * builds the value of aria-describedby: the ids of the hint and the error text of a field.
 * a screen reader reads those texts right after the field's label, so the student hears the hint and the error.
 */
export function describedBy(
  id: string,
  hasHint: boolean,
  hasError: boolean,
): string | undefined {
  // only the parts that exist are listed.
  const ids = [
    hasHint ? `${id}-hint` : null,
    hasError ? `${id}-error` : null,
  ].filter(Boolean);
  // undefined leaves the attribute out completely when there is nothing to describe.
  return ids.length > 0 ? ids.join(" ") : undefined;
}

// the props of the label: the field id, the visible text, and whether the field may stay empty.
type FieldLabelProps = {
  id: string;
  label: string;
  optional?: boolean;
};

/**
 * the visible label of a field. htmlFor links it to the field, so a click on the label puts the cursor in the field,
 * and a screen reader reads the label when the field gets focus.
 * the label also gets its own id ("<field id>-label"), so the custom dropdown can name its list with it.
 */
export function FieldLabel({ id, label, optional = false }: FieldLabelProps) {
  return (
    <label
      id={`${id}-label`}
      htmlFor={id}
      className="text-sm font-medium text-foreground"
    >
      {label}
      {/* a soft "(optional)" tells the student this box may stay empty. */}
      {optional && (
        <span className="ml-1 font-normal text-muted">(optional)</span>
      )}
    </label>
  );
}

// the props of the messages under a field.
type FieldMessagesProps = {
  id: string;
  hint?: string;
  errors?: string[];
  // something extra inside the error area, for example a "Log in instead" link.
  errorExtra?: ReactNode;
  // true puts a warning triangle before each error line.
  errorIcon?: boolean;
};

/**
 * the hint and the error lines under a field.
 * their ids match describedBy(), so screen readers connect them to the field.
 */
export function FieldMessages({
  id,
  hint,
  errors = [],
  errorExtra,
  errorIcon = false,
}: FieldMessagesProps) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {errors.length > 0 && (
        <div
          id={`${id}-error`}
          className="flex flex-col gap-0.5 text-xs text-danger"
        >
          {/* each message on its own line. the message itself is used as the key, because one field never repeats a message. */}
          {errors.map((message) => (
            <p key={message} className="flex items-center gap-1.5">
              {errorIcon && <WarningIcon className="h-3.5 w-3.5 shrink-0" />}
              {toSentence(message)}
            </p>
          ))}
          {errorExtra}
        </div>
      )}
    </>
  );
}

// the props of a text field: its own settings, plus every normal <input> setting (type, value, onChange...).
// Omit removes "id" and "className" from the normal settings, because this component sets those itself.
type FormFieldProps = {
  id: string;
  label: string;
  optional?: boolean;
  hint?: string;
  errors?: string[];
  errorExtra?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className">;

/**
 * one labelled text field with its hint and error lines.
 * every text box of the site uses it, so they all look and behave the same.
 */
export function FormField({
  id,
  label,
  optional = false,
  hint,
  errors = [],
  errorExtra,
  ...inputProps
}: FormFieldProps) {
  // true when the field has at least one error message.
  const hasError = errors.length > 0;

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} optional={optional} />
      <input
        id={id}
        // the "...inputProps" part passes on every normal setting, for example type, value, and onChange.
        {...inputProps}
        // aria-invalid tells screen readers that the value has a problem. undefined leaves it out when all is fine.
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy(id, Boolean(hint), hasError)}
        className={inputClasses(hasError)}
      />
      <FieldMessages
        id={id}
        hint={hint}
        errors={errors}
        errorExtra={errorExtra}
      />
    </div>
  );
}

// the props of a text area: its own settings, plus every normal <textarea> setting.
// "value" and "maxLength" must be given, because the letter counter needs both.
type TextAreaFieldProps = {
  id: string;
  label: string;
  optional?: boolean;
  errors?: string[];
  value: string;
  maxLength: number;
  // true puts a warning triangle before each error line.
  errorIcon?: boolean;
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id" | "className" | "value" | "maxLength">;

/**
 * a labelled box for longer text, with a counter like "120 / 2000" and its error lines.
 */
export function TextAreaField({
  id,
  label,
  optional = false,
  errors = [],
  value,
  maxLength,
  errorIcon,
  ...textAreaProps
}: TextAreaFieldProps) {
  // true when the field has at least one error message.
  const hasError = errors.length > 0;

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} optional={optional} />
      <textarea
        id={id}
        {...textAreaProps}
        value={value}
        // the browser stops the typing at this length.
        maxLength={maxLength}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy(id, true, hasError)}
        // the same look as a text box. "h-auto!" lets the "rows" setting decide the height.
        className={`${inputClasses(hasError)} h-auto! resize-y py-2.5`}
      />
      <FieldMessages id={id} hint={`${value.length} / ${maxLength}`} errors={errors} errorIcon={errorIcon} />
    </div>
  );
}
