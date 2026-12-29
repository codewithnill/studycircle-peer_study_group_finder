// borrows the small label of the project.
import { Tooltip } from "@/components/ui/tooltip";
// borrows the ReactNode type from react, for the extra content (the strength meter and the rules card).
import type { ReactNode } from "react";
// borrows the shared label, messages, classes, and aria helper, so the password box matches the other fields.
import { describedBy, FieldLabel, FieldMessages, inputClasses } from "@/components/ui/form-field";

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
  // runs when the cursor leaves the box. the confirm box uses it to show "do not match" only after the student moves on.
  onBlur?: () => void;
  // extra content under the box (the strength meter and the rules card on sign up), and its id for screen readers.
  children?: ReactNode;
  childrenId?: string;
};

/**
 * the "eye" icon: an open eye, shown while the password is hidden, meaning "click to show".
 * it is a small svg drawing on a 24 x 24 grid, written in the code, so no icon package is needed (design system, part 5).
 * aria-hidden hides it from screen readers, because the button already has a readable name.
 */
function EyeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      {/* the outline of the eye. */}
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      {/* the round pupil in the middle. */}
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/**
 * the "eye off" icon: a crossed-out eye, shown while the password is visible, meaning "click to hide".
 */
function EyeOffIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      {/* the upper part of the eye, broken where the line crosses it. */}
      <path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2" />
      {/* the lower part of the eye. */}
      <path d="M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
      {/* a piece of the pupil. */}
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      {/* the line across the whole eye. */}
      <path d="M3 3l18 18" />
    </svg>
  );
}

/**
 * a labelled password box with an eye button inside it, and the error lines under it.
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
  onBlur,
  children,
  childrenId,
}: PasswordFieldProps) {
  // true when the field has at least one error message.
  const hasError = errors.length > 0;

  // the ids that describe the box: the error lines, and the rules card when there is one.
  const described =
    [describedBy(id, false, hasError), childrenId].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} />

      {/* "relative" lets the eye button sit inside the right end of the box. */}
      <div className="relative">
        <input
          id={id}
          // "text" shows the letters, "password" shows dots.
          type={isVisible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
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
          // extra space on the right, so the typed text never runs under the eye button.
          // microsoft edge adds its own "reveal password" eye (::-ms-reveal) and a clear button (::-ms-clear)
          // to every password box. the form already has its own eye button, so edge's copies are hidden.
          // "[&::-ms-reveal]:hidden" means "hide the ::-ms-reveal part of this box". other browsers ignore it.
          className={`${inputClasses(hasError)} pr-12 [&::-ms-clear]:hidden [&::-ms-reveal]:hidden`}
        />
        {/* the label says what a click will do. the button sits inside the right end of the box, centred from top to bottom. */}
        <Tooltip label={isVisible ? "Hide password" : "Show password"} className="absolute right-1 top-1/2 flex -translate-y-1/2">
          <button
            // type="button" stops this button from sending the form.
            type="button"
            onClick={() => onVisibleChange(!isVisible)}
            // the button shows only an icon, so aria-label gives it a name that screen readers read.
            // the name stays the same, and aria-pressed says whether it is on ("pressed" = the password is shown).
            // this is the standard pattern for an on and off button.
            aria-label="Show password"
            aria-pressed={isVisible}
            aria-controls={id}
            // a 36px square.
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface-raised hover:text-foreground"
          >
            {isVisible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </Tooltip>
      </div>

      {children}

      <FieldMessages id={id} errors={errors} />
    </div>
  );
}
