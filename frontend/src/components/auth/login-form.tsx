// "use client" must be the very first line. this form runs in the browser,
// because it remembers what is typed and sends the login request.
"use client";

// borrows useState from react (it remembers values and redraws when they change),
// and the FormEvent type, which describes the "send" event of a form.
import { useState, type FormEvent } from "react";
// borrows the Link component for moving to the sign up form without a full page load.
import Link from "next/link";
// borrows the one shared api client. every api call goes through it.
import { api } from "@/lib/api";
// borrows the error helpers: the readable message, the status code, and the field errors of a 400 reply.
import { getErrorMessage, getErrorStatus, getFieldErrors, type FieldErrors } from "@/lib/api-error";
// borrows the hook that reads and refreshes "who is logged in".
import { useAuth } from "@/hooks/use-auth";
// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared text field and password field.
import { FormField } from "@/components/ui/form-field";
import { PasswordField } from "@/components/auth/password-field";
// borrows the helper that carries the typed email to the "forgot password" page.
import { saveTypedEmail } from "@/lib/forgot-email";
// borrows the shared tick box, used here for "Remember me".
import { TickBox } from "@/components/ui/tick-box";
// borrows the length limits, so the boxes stop at the server's maximum.
import { EMAIL_MAX_LENGTH, PASSWORD_MAX_LENGTH } from "@/lib/auth-rules";
// borrows the helper that keeps the "come back to" page on the link to the sign up form.
import { addNextParam } from "@/lib/safe-redirect";
// borrows the drawing of the log in button.
import { LoginIcon } from "@/components/ui/icons";

// the id of each box, by the field name the server uses. the ids start with "login-",
// because the sign up form sits on the same screen and must never use the same id.
const FIELD_IDS: Record<string, string> = {
  email: "login-email",
  password: "login-password",
};

// the order of the fields on the screen, so the cursor jumps to the first field with a problem.
const FIELD_ORDER = ["email", "password"];

// the props of the login form.
type LoginFormProps = {
  // true when this form is the one on screen. the other form is switched off.
  isActive: boolean;
  // the email lives in the shared screen, so it stays when the student switches between the two forms.
  email: string;
  onEmailChange: (value: string) => void;
  // true after an account was created but the automatic login did not work.
  showRegisteredNotice: boolean;
  // true after a password reset.
  showResetNotice: boolean;
  // the safe "come back to" page (already checked by the shared screen), or null.
  next: string | null;
};

/**
 * moves the cursor to the first field that has an error.
 */
function focusFirstError(errors: FieldErrors) {
  // finds the first field, in screen order, with at least one message.
  const firstField = FIELD_ORDER.find((field) => (errors[field]?.length ?? 0) > 0);
  if (firstField) {
    document.getElementById(FIELD_IDS[firstField])?.focus();
  }
}

/**
 * the login form: email, password, "Remember me", the "Forgot password?" link, and the "Log in" button.
 * after a good login it asks "who is logged in" again, and the shared screen then moves the person on.
 */
export function LoginForm({ isActive, email, onEmailChange, showRegisteredNotice, showResetNotice, next }: LoginFormProps) {
  // reload() asks GET /auth/me again, so the header and every page learn about the login.
  const { reload } = useAuth();
  // useState remembers each value of the form between draws.
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  // the "Remember me" box. it starts unticked, so a shared computer does not keep the login by accident.
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // remembers whether the form was on screen during the last draw.
  const [wasActive, setWasActive] = useState(isActive);
  // when the form is switched off, the password and the old messages are cleared at once, during this draw.
  // this is react's own pattern for "change state when a prop changes", and it needs no effect.
  // safety: a typed password must not wait inside a hidden form.
  if (wasActive !== isActive) {
    setWasActive(isActive);
    if (!isActive) {
      setPassword("");
      setIsPasswordVisible(false);
      // the box goes back to unticked too.
      setRememberMe(false);
      setFieldErrors({});
      setFormError(null);
    }
  }

  // the page has one h1. this form's title is the h1 only while the form is on screen.
  const Heading = isActive ? "h1" : "h2";

  // removes the error of one field, as soon as the student changes that field.
  function clearFieldError(field: string) {
    setFieldErrors((previous) => {
      // nothing to remove: the same object is kept, so react does not redraw for nothing.
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  /**
   * checks the two boxes, sends the login request, and shows any error.
   */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser's own form sending, which would reload the page.
    event.preventDefault();
    // a second click while a request is running does nothing.
    if (isSending) return;

    // quick checks in the browser, so an empty box gets a clear message without a request.
    const errors: FieldErrors = {};
    if (email.trim() === "") errors.email = ["Enter your email"];
    if (password === "") errors.password = ["Enter your password"];

    setFieldErrors(errors);
    setFormError(null);

    // stops here when a box is empty, and puts the cursor in it.
    if (Object.keys(errors).length > 0) {
      focusFirstError(errors);
      return;
    }

    setIsSending(true);
    try {
      // the server checks the email and password and sets the two httponly cookies.
      // safety: the reply never holds a token, and the password is never stored or logged here.
      // "remember_me" true keeps the login after the browser closes. false ends it with the browser.
      await api.post("/auth/login", { email, password, remember_me: rememberMe });
      // the password is not needed any more, so it is forgotten at once.
      setPassword("");
      // asks "who is logged in" again. the shared screen sees "logged-in" and moves the person on.
      await reload();
    } catch (error) {
      const status = getErrorStatus(error);

      // 400: the server named the fields with a problem (for example an email in a wrong shape).
      if (status === 400) {
        const serverErrors = getFieldErrors(error);
        if (Object.keys(serverErrors).length > 0) {
          setFieldErrors(serverErrors);
          focusFirstError(serverErrors);
          return;
        }
      }

      // 401: a wrong email or password. the server's one message never says which part was wrong.
      // the password box is cleared, so the next try starts fresh.
      if (status === 401) {
        setPassword("");
      }

      // 401, 429, a server that does not answer, and any other error: one message in the red box.
      setFormError(getErrorMessage(error));
    } finally {
      // the button works again after the request ends, whatever happened.
      setIsSending(false);
    }
  }

  return (
    // noValidate turns off the browser's own pop-up messages, so the form shows its own clear messages instead.
    // aria-labelledby gives the form the name of its title, so screen readers say "Log in, form".
    <form noValidate onSubmit={handleSubmit} aria-labelledby="login-title" className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        {/* tabIndex={-1} lets the shared screen move the focus to the title after a switch.
            outline-none hides the focus ring, because a title is not a button. */}
        <Heading
          id="login-title"
          tabIndex={-1}
          className="font-display text-2xl font-bold tracking-tight outline-none sm:text-3xl"
        >
          Log in
        </Heading>
        <p className="text-sm text-muted">Log in to see your groups and study sessions.</p>
      </div>

      {/* the cyan note after "account created, but the automatic login failed". role="status" is read politely. */}
      {showRegisteredNotice && (
        <div
          role="status"
          className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-foreground"
        >
          Account created. Please log in.
        </div>
      )}

      {/* the cyan note after a password reset. */}
      {showResetNotice && (
        <div
          role="status"
          className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-foreground"
        >
          Password changed. Log in with the new one.
        </div>
      )}

      {/* the red box for errors that belong to no single field. role="alert" makes screen readers say it at once. */}
      {formError && (
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {formError}
        </div>
      )}

      <FormField
        id={FIELD_IDS.email}
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        maxLength={EMAIL_MAX_LENGTH}
        required
        value={email}
        onChange={(event) => {
          onEmailChange(event.target.value);
          clearFieldError("email");
        }}
        errors={fieldErrors.email}
      />

      <PasswordField
        id={FIELD_IDS.password}
        label="Password"
        autoComplete="current-password"
        maxLength={PASSWORD_MAX_LENGTH}
        value={password}
        onChange={(value) => {
          setPassword(value);
          clearFieldError("password");
        }}
        errors={fieldErrors.password}
        isVisible={isPasswordVisible}
        onVisibleChange={setIsPasswordVisible}
      />

      {/* one row: the tick box on the left, the link on the right. "flex-wrap" moves the link down on a very narrow screen. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* the box sits inside its label, so a click on the words ticks the box too. */}
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
          {/* "checked" shows the saved choice. "onChange" saves the new choice after a click or the space key. */}
          <TickBox small checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
          Remember me
        </label>
        {/* opens the page that mails a password reset link. */}
        <Link href="/forgot-password" onClick={() => saveTypedEmail(email.trim())} className="text-sm font-semibold text-accent hover:underline">
          Forgot password?
        </Link>
      </div>

      {/* the one main button of this form. " w-full" makes it as wide as the form. */}
      <button type="submit" disabled={isSending} className={`${buttonStyles()} w-full`}>
        <LoginIcon className="h-4 w-4" />
        {isSending ? "Logging in..." : "Log in"}
      </button>

      <p className="text-center text-sm text-muted">
        No account yet?{" "}
        {/* the "come back to" page travels along, so a student who signs up instead still comes back to it. */}
        <Link href={addNextParam("/register", next)} className="font-semibold text-accent hover:underline">
          Sign up
        </Link>
      </p>
    </form>
  );
}
