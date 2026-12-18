// borrows the ReactNode type from react, for the extra content (the strength meter and the rules card).
import type { ReactNode } from "react";
// borrows the shared label, messages, classes, and aria helper, so the password box matches the other fields.
import { describedBy, FieldLabel, FieldMessages, inputClasses } from "@/components/auth/form-field";

// note: no "use client" line. this file has no hooks, and only the two client forms import it.

// the props of the password field.
type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  // "current-password" on login, "new-password" on sign up. password managers use this to fill or suggest a password.
  autoComplete: "current-password" | "new-password";
  maxLength: number;
  errors?: string[];
  // whether the password is shown as plain text. the form keeps this value, so it can hide the password again on a switch.
  isVisible: boolean;
  onVisibleChange: (isVisible: boolean) => void;
  // extra content under the box (the strength meter and the rules card on sign up), and its id for screen readers.
  children?: ReactNode;
  childrenId?: string;
};

/**
 * a labelled password box with a "Show" or "Hide" button inside it, and the error lines under it.
 * safety: the value lives only in the form's react memory. it is never saved, logged, or put in the address.
 */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  maxLength,
  errors = [],
  isVisible,
  onVisibleChange,
  children,
  childrenId,
}: PasswordFieldProps) {
  // true when the field has at least one error message.
  const hasError = errors.length > 0;

  // the ids that describe the box: the error lines, and the rules card when there is one.
  const described =
    [describedBy(id, false, hasError), childrenId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} />

      {/* "relative" lets the Show button sit inside the right end of the box. */}
      <div className="relative">
        <input
          id={id}
          // "text" shows the letters, "password" shows dots.
          type={isVisible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          // the browser stops taking letters at the server's maximum, so the limit can never be passed.
          maxLength={maxLength}
          // phones must not change the first letter to a capital or "fix" the spelling of a password.
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          aria-invalid={hasError || undefined}
          aria-describedby={described}
          // extra space on the right, so the typed text never runs under the Show button.
          className={`${inputClasses(hasError)} pr-20`}
        />
        <button
          // type="button" stops this button from sending the form.
          type="button"
          onClick={() => onVisibleChange(!isVisible)}
          // aria-controls tells screen readers which box this button changes.
          aria-controls={id}
          className="absolute inset-y-1.5 right-1.5 rounded-lg px-3 text-xs font-semibold text-muted transition hover:bg-surface-raised hover:text-foreground"
        >
          {isVisible ? "Hide" : "Show"}
          {/* the hidden word makes the button read as "Show password" or "Hide password". */}
          <span className="sr-only"> password</span>
        </button>
      </div>

      {children}

      <FieldMessages id={id} errors={errors} />
    </div>
  );
}