// "use client" must be the very first line. this form runs in the browser,
// because it remembers what is typed, checks the password live, and sends the requests.
"use client";

// borrows useState from react, and the FormEvent type for the "send" event of a form.
import { useState, type FormEvent } from "react";
// borrows the Link component, for the links to the login form.
import Link from "next/link";
// borrows useRouter from next.js. it moves to another address from code (after a failed automatic login).
import { useRouter } from "next/navigation";
// borrows the one shared api client.
import { api } from "@/lib/api";
// borrows the error helpers.
import { getErrorMessage, getErrorStatus, getFieldErrors, type FieldErrors } from "@/lib/api-error";
// borrows the hook that reads and refreshes "who is logged in".
import { useAuth } from "@/hooks/use-auth";
// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared text field.
import { FormField } from "@/components/ui/form-field";
// borrows the site-wide custom dropdown and the type of one choice.
import { Select, type SelectOption } from "@/components/ui/select";
// borrows the password pieces.
import { PasswordField } from "@/components/auth/password-field";
import { PasswordChecklist } from "@/components/auth/password-checklist";
// borrows the limits and the password rules, copied from the backend.
import {
  ACADEMIC_YEARS,
  checkPassword,
  DEPARTMENT_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  isPasswordAccepted,
  NAME_MAX_LENGTH,
  PASSWORD_ALLOWED_CHARACTERS_MESSAGE,
  PASSWORD_MAX_LENGTH,
} from "@/lib/auth-rules";
// borrows the department list and the value of the "Other" choice.
import { DEPARTMENTS, OTHER_DEPARTMENT } from "@/lib/departments";
// borrows the helper that keeps the "come back to" page on the links and on the move to the login form.
import { addNextParam } from "@/lib/safe-redirect";
// borrows the drawing of the sign up button.
import { PersonAddIcon, CheckIcon } from "@/components/ui/icons";

// the id of each box, by the field name the server uses in its "errors" list.
// "academic_year" is the server's name for the year dropdown.
// "confirm_password" exists only in this form. the server never gets it, so it never sends an error for it.
const FIELD_IDS: Record<string, string> = {
  name: "register-name",
  email: "register-email",
  password: "register-password",
  confirm_password: "register-password-confirm",
  department: "register-department",
  academic_year: "register-year",
};

// the id of the text box that appears when "Other" is chosen in the department dropdown.
const OTHER_DEPARTMENT_ID = "register-department-other";

// the order of the fields on the screen, so the cursor jumps to the first field with a problem.
const FIELD_ORDER = ["name", "email", "password", "confirm_password", "department", "academic_year"];

// the id of the strength meter and rules card, so the password box can point to it.
const RULES_ID = "register-password-rules";

// the choices of the department dropdown: every department of the list, then "Other".
// the saved value and the shown words are the same full name, for example "Computer Science and Engineering (CSE)".
const DEPARTMENT_OPTIONS: SelectOption[] = [
  ...DEPARTMENTS.map((department) => ({ value: department, label: department })),
  { value: OTHER_DEPARTMENT, label: "Other" },
];

// the choices of the year dropdown: "1" to "6" as text, shown as "Year 1" to "Year 6".
const YEAR_OPTIONS: SelectOption[] = ACADEMIC_YEARS.map((number) => ({
  value: String(number),
  label: `Year ${number}`,
}));

// the three steps of sending: nothing is running, the account is being created, or the automatic login is running.
type Phase = "idle" | "creating" | "logging-in";

// the props of the sign up form.
type RegisterFormProps = {
  // true when this form is the one on screen.
  isActive: boolean;
  // the email lives in the shared screen, so it stays when the student switches forms.
  email: string;
  onEmailChange: (value: string) => void;
  // the safe "come back to" page (already checked by the shared screen), or null.
  next: string | null;
};

/**
 * moves the cursor to the first field that has an error.
 * "ids" can point a field to another box, for example the department to the "Other" text box.
 */
function focusFirstError(errors: FieldErrors, ids: Record<string, string> = FIELD_IDS) {
  const firstField = FIELD_ORDER.find((field) => (errors[field]?.length ?? 0) > 0);
  if (firstField) {
    document.getElementById(ids[firstField])?.focus();
  }
}

/**
 * the sign up form: name, email, password (with the strength meter and the rules card), the confirm password box,
 * the optional department (a dropdown with an "Other" text box) and year, and the "Create account" button.
 * the backend sets no cookies on sign up, so after a good sign up this form logs the person in by itself.
 */
export function RegisterForm({ isActive, email, onEmailChange, next }: RegisterFormProps) {
  // reload() asks GET /auth/me again after the automatic login.
  const { reload } = useAuth();
  // the router moves to /login when the automatic login fails.
  const router = useRouter();

  // each value of the form. the year is kept as text ("" or "1" to "6"), because a dropdown always gives text.
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  // the second password box. it is compared with the first one in the browser and never sent to the server.
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);
  // true after the cursor left the confirm box once, so "do not match" never shows while the student is still typing.
  const [isConfirmTouched, setIsConfirmTouched] = useState(false);
  // the department dropdown: "" (nothing chosen), a department name from the list, or OTHER_DEPARTMENT.
  const [departmentChoice, setDepartmentChoice] = useState("");
  // the text typed into the "Other" box.
  const [otherDepartment, setOtherDepartment] = useState("");
  const [year, setYear] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  // true after a 409, so the "Log in instead" link shows under the email.
  const [isEmailTaken, setIsEmailTaken] = useState(false);
  // true after "Create account" was pressed once. missing password rules and an empty confirm box show their errors from then on.
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");

  // remembers whether the form was on screen during the last draw.
  const [wasActive, setWasActive] = useState(isActive);
  // when the form is switched off, both passwords and the old messages are cleared at once, during this draw.
  // the name, department, and year stay, so a student who switches by mistake loses nothing but the passwords.
  // safety: a typed password must not wait inside a hidden form.
  if (wasActive !== isActive) {
    setWasActive(isActive);
    if (!isActive) {
      setPassword("");
      setIsPasswordVisible(false);
      setConfirmPassword("");
      setIsConfirmVisible(false);
      setIsConfirmTouched(false);
      setFieldErrors({});
      setFormError(null);
      setIsEmailTaken(false);
      setHasTriedSubmit(false);
    }
  }

  // the page has one h1. this form's title is the h1 only while the form is on screen.
  const Heading = isActive ? "h1" : "h2";
  // true while either request is running.
  const isBusy = phase !== "idle";

  // true when "Other" is chosen, so the extra text box shows.
  const isOtherDepartment = departmentChoice === OTHER_DEPARTMENT;
  // the department that will be sent: the typed text for "Other", the chosen name otherwise, or "" for none.
  const departmentValue = isOtherDepartment ? otherDepartment.trim() : departmentChoice;
  // a department error from the server shows under the box the student can fix: the "Other" box when it is open.
  const fieldIds = { ...FIELD_IDS, department: isOtherDepartment ? OTHER_DEPARTMENT_ID : FIELD_IDS.department };

  // checks each password rule on its own, for the error lines below the rules card.
  const checks = checkPassword(password);

  // the messages under the password box, in this order:
  // 1. a character that is not allowed (shown at once, while typing, because it is a real mistake),
  // 2. an empty box or a missing rule (only after "Create account" was pressed),
  // 3. the server's own messages.
  const passwordMessages: string[] = [];
  if (!checks.allowedCharacters) {
    passwordMessages.push(PASSWORD_ALLOWED_CHARACTERS_MESSAGE);
  }
  if (hasTriedSubmit && password === "") {
    passwordMessages.push("Enter a password");
  } else if (hasTriedSubmit && checks.allowedCharacters && !isPasswordAccepted(password)) {
    passwordMessages.push("Your password does not meet every rule yet");
  }
  for (const message of fieldErrors.password ?? []) {
    // the server's allowed-characters message is the same sentence as message 1, so it is not shown twice.
    const isDuplicate = passwordMessages.some((shown) => shown.toLowerCase() === message.toLowerCase());
    if (!isDuplicate) passwordMessages.push(message);
  }

  // true when the confirm box is filled and is exactly the same as the password.
  // the comparison is exact on purpose: spaces count, and capital letters count, the same as on the server.
  const passwordsMatch = confirmPassword !== "" && confirmPassword === password;

  // the messages under the confirm box:
  // an empty box after "Create account" was pressed, or a different password after the student left the box (or pressed send).
  // the check runs on every draw, so changing the first password later is noticed at once.
  const confirmMessages: string[] = [];
  if (hasTriedSubmit && confirmPassword === "") {
    confirmMessages.push("Confirm your password");
  } else if ((isConfirmTouched || hasTriedSubmit) && confirmPassword !== "" && !passwordsMatch) {
    confirmMessages.push("Passwords do not match");
  }

  // removes the error of one field, as soon as the student changes that field.
  function clearFieldError(field: string) {
    setFieldErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  // forgets both passwords at once. it runs after the requests, whatever happened.
  function clearPasswords() {
    setPassword("");
    setConfirmPassword("");
    setIsConfirmTouched(false);
  }

  /**
   * shows the reply of a failed sign up in the right place.
   */
  function showRegisterError(error: unknown) {
    const status = getErrorStatus(error);

    // 409: the email already has an account. the message goes under the email, with a "Log in instead" link.
    if (status === 409) {
      setFieldErrors({ email: [getErrorMessage(error)] });
      setIsEmailTaken(true);
      focusFirstError({ email: ["taken"] }, fieldIds);
      return;
    }

    // 400: the server named the fields with a problem.
    if (status === 400) {
      const serverErrors = getFieldErrors(error);
      if (Object.keys(serverErrors).length > 0) {
        setFieldErrors(serverErrors);
        focusFirstError(serverErrors, fieldIds);
        return;
      }
    }

    // 429, a server that does not answer, and any other error: one message in the red box.
    setFormError(getErrorMessage(error));
  }

  /**
   * checks the form, creates the account, then logs the person in.
   */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser's own form sending, which would reload the page.
    event.preventDefault();
    // a second click while a request is running does nothing.
    if (isBusy) return;

    setFormError(null);
    setIsEmailTaken(false);
    // from now on, missing rules and an empty or different confirm box show their errors.
    setHasTriedSubmit(true);

    // quick checks in the browser, so a clear mistake gets a message without a request.
    const errors: FieldErrors = {};
    if (name.trim() === "") errors.name = ["Enter your full name"];
    if (email.trim() === "") errors.email = ["Enter your email"];
    setFieldErrors(errors);

    // the password must pass the same rules as on the server, and the confirm box must be the same password.
    const isPasswordOk = isPasswordAccepted(password);
    const isConfirmOk = confirmPassword !== "" && confirmPassword === password;

    // stops here when anything is wrong, and puts the cursor in the first field with a problem.
    // the two password boxes count as problems too, even though their messages are built above from the live checks.
    if (Object.keys(errors).length > 0 || !isPasswordOk || !isConfirmOk) {
      focusFirstError(
        {
          ...errors,
          ...(isPasswordOk ? {} : { password: ["missing rule"] }),
          ...(isConfirmOk ? {} : { confirm_password: ["no match"] }),
        },
        fieldIds,
      );
      return;
    }

    // step 1: create the account. the confirm box is never sent: the server has no such field,
    // and it refuses every field it does not know with a 400.
    setPhase("creating");
    try {
      await api.post("/auth/register", {
        name,
        email,
        password,
        // an empty department or year is left out (undefined is not sent), because both are optional.
        // an "Other" box left empty counts as no department.
        // the server expects a whole number for the year, so the text "3" becomes the number 3.
        department: departmentValue === "" ? undefined : departmentValue,
        academic_year: year === "" ? undefined : Number(year),
      });
    } catch (error) {
      setPhase("idle");
      showRegisterError(error);
      return;
    }

    // step 2: the account exists. the backend sets no cookies on sign up, so the form logs in by itself.
    setPhase("logging-in");
    try {
      await api.post("/auth/login", { email, password });
      // both passwords are not needed any more, so they are forgotten at once.
      clearPasswords();
      // asks "who is logged in" again. the shared screen sees "logged-in" and moves the person on.
      await reload();
    } catch {
      // the account was created, but the login did not work (for example a 429).
      // the email stays in the shared screen, so the login form shows it already filled in.
      clearPasswords();
      setPhase("idle");
      // "registered=1" holds no personal data. it only tells the login form to show "Account created".
      // the "come back to" page travels along, so the login that follows still comes back to it.
      router.push(addNextParam("/login?registered=1", next));
    }
  }

  // the button text for each step, so the student always knows what is happening.
  const buttonText =
    phase === "creating"
      ? "Creating account..."
      : phase === "logging-in"
        ? "Account created. Logging you in..."
        : "Create account";

  return (
    <form noValidate onSubmit={handleSubmit} aria-labelledby="register-title" className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Heading
          id="register-title"
          tabIndex={-1}
          className="font-display text-2xl font-bold tracking-tight outline-none sm:text-3xl"
        >
          Create your account
        </Heading>
        <p className="text-sm text-muted">It takes less than a minute.</p>
      </div>

      {/* the red box for errors that belong to no single field. */}
      {formError && (
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {formError}
        </div>
      )}

      <FormField
        id={FIELD_IDS.name}
        label="Full name"
        autoComplete="name"
        maxLength={NAME_MAX_LENGTH}
        required
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          clearFieldError("name");
        }}
        errors={fieldErrors.name}
      />

      <FormField
        id={FIELD_IDS.email}
        label="Email"
        type="email"
        inputMode="email"
        // "off" asks the browser not to fill a saved email here, because a new account rarely uses one.
        // the login form keeps "email", so saved logins still work there.
        autoComplete="off"
        maxLength={EMAIL_MAX_LENGTH}
        required
        value={email}
        onChange={(event) => {
          onEmailChange(event.target.value);
          clearFieldError("email");
          setIsEmailTaken(false);
        }}
        errors={fieldErrors.email}
        errorExtra={
          // after a 409, a link to the login form. the email stays filled in there.
          isEmailTaken ? (
            <Link href={addNextParam("/login", next)} className="font-semibold text-accent underline">
              Log in instead
            </Link>
          ) : null
        }
      />

      <PasswordField
        id={FIELD_IDS.password}
        label="Password"
        autoComplete="new-password"
        maxLength={PASSWORD_MAX_LENGTH}
        value={password}
        onChange={(value) => {
          setPassword(value);
          clearFieldError("password");
        }}
        errors={passwordMessages}
        isVisible={isPasswordVisible}
        onVisibleChange={setIsPasswordVisible}
        childrenId={RULES_ID}
      >
        <PasswordChecklist id={RULES_ID} password={password} showMissing={hasTriedSubmit} />
      </PasswordField>

      {/* the confirm box. it catches a typo in the password, which matters a lot here:
          there is no password reset yet, so a wrong password at sign up would lock the student out for good. */}
      <PasswordField
        id={FIELD_IDS.confirm_password}
        label="Confirm password"
        // "new-password" lets a password manager offer its suggested password for this box too.
        autoComplete="new-password"
        maxLength={PASSWORD_MAX_LENGTH}
        value={confirmPassword}
        onChange={setConfirmPassword}
        // the "do not match" line may show from the first time the student leaves the box.
        onBlur={() => setIsConfirmTouched(true)}
        errors={confirmMessages}
        isVisible={isConfirmVisible}
        onVisibleChange={setIsConfirmVisible}
      >
        {/* the cyan "match" line. it is a picture of the state, so screen readers skip it,
            and the hidden line below tells them the same thing politely. */}
        {passwordsMatch && (
          <p aria-hidden="true" className="flex items-center gap-1 text-xs font-medium text-accent">
            <CheckIcon className="h-3.5 w-3.5" /> Passwords match
          </p>
        )}
        {/* a live region must stay on the page to be read out, so this hidden line is always there and only its words change. */}
        <span aria-live="polite" className="sr-only">
          {passwordsMatch ? "Passwords match" : ""}
        </span>
      </PasswordField>

      {/* the two optional dropdowns side by side from 640px wide, one above the other on phones. */}
      <div className="grid gap-5 sm:grid-cols-2">
        <Select
          id={FIELD_IDS.department}
          label="Department"
          optional
          placeholder="Choose"
          // the first choice takes the department back, because the field is optional.
          emptyOptionLabel="None"
          options={DEPARTMENT_OPTIONS}
          value={departmentChoice}
          onChange={(value) => {
            setDepartmentChoice(value);
            clearFieldError("department");
          }}
          // the server's department error shows here only while "Other" is closed. otherwise it shows under the "Other" box.
          errors={isOtherDepartment ? undefined : fieldErrors.department}
        />

        <Select
          id={FIELD_IDS.academic_year}
          label="Year of study"
          optional
          placeholder="Choose"
          emptyOptionLabel="None"
          options={YEAR_OPTIONS}
          value={year}
          onChange={(value) => {
            setYear(value);
            clearFieldError("academic_year");
          }}
          errors={fieldErrors.academic_year}
        />
      </div>

      {/* the text box for a department that is not in the list. it shows right under the dropdowns, full width.
          it does not take the focus by itself, because arrow keys on a closed dropdown pass through "Other"
          while a keyboard user browses the list, and a jump at that moment would be confusing. */}
      {isOtherDepartment && (
        <FormField
          id={OTHER_DEPARTMENT_ID}
          label="Your department"
          placeholder="e.g. Bangla"
          maxLength={DEPARTMENT_MAX_LENGTH}
          value={otherDepartment}
          onChange={(event) => {
            setOtherDepartment(event.target.value);
            clearFieldError("department");
          }}
          errors={fieldErrors.department}
        />
      )}

      <button type="submit" disabled={isBusy} className={`${buttonStyles()} w-full`}>
        <PersonAddIcon className="h-4 w-4" />
        {buttonText}
      </button>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        {/* the "come back to" page travels along to the login form. */}
        <Link href={addNextParam("/login", next)} className="font-semibold text-accent hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
