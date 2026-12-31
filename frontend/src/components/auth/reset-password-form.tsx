// "use client" must be the very first line. this form runs in the browser,
// because it remembers what is typed and sends the request.
"use client";

// borrows useState (remembers values), useEffect (runs code after a draw),
// useRef (holds on to one element), and the FormEvent type of the "send" event.
import { useEffect, useRef, useState, type FormEvent } from "react";
// borrows the Link component for moving to another page without a full page load.
import Link from "next/link";
// borrows the router, to move to the login page from code.
import { useRouter } from "next/navigation";
// borrows the one shared api client. every api call goes through it.
import { api } from "@/lib/api";
// borrows the error helpers: the readable message, the status number, and the field errors.
import { getErrorMessage, getErrorStatus, getFieldErrors } from "@/lib/api-error";
// borrows the password rules of the sign up form, so both forms accept the same passwords.
import {
  checkPassword,
  isPasswordAccepted,
  PASSWORD_ALLOWED_CHARACTERS_MESSAGE,
  PASSWORD_MAX_LENGTH,
} from "@/lib/auth-rules";
// borrows "who is logged in".
import { useAuth } from "@/hooks/use-auth";
// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the password box with the eye button.
import { PasswordField } from "@/components/auth/password-field";
// borrows the strength meter and the rules card, the same ones as on sign up.
import { PasswordChecklist } from "@/components/auth/password-checklist";
// borrows the "checking" and "could not check" views.
import { LinkCheckStatus } from "@/components/auth/link-check-status";
// borrows the question "does this link still work?".
import { useLinkCheck } from "@/hooks/use-link-check";
// borrows the three steps shown beside the form.
import { ResetSteps } from "@/components/auth/reset-steps";
// borrows the small drawings of the buttons.
import { BackIcon, KeyIcon, SendIcon } from "@/components/ui/icons";

// the ids of the two boxes and of the rules card.
const PASSWORD_ID = "reset-password";
const CONFIRM_ID = "reset-password-confirm";
const RULES_ID = "reset-password-rules";

// the square with a drawing above each title. the drawing is only decoration.
function IconSquare({ path }: { path: string }) {
  return (
    <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary-strong to-electric text-white shadow-glow">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8">
        <path d={path} />
      </svg>
    </span>
  );
}

/**
 * the "set a new password" card. "token" is the secret part of the link in the email.
 * the server is asked about the link when the page opens, and checks it again when the form is sent.
 */
export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  // "status" says whether someone is logged in here. "reload" asks the server again.
  const { status, reload } = useAuth();

  // useState remembers each value between draws.
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);
  // true after the cursor left the second box once, so "do not match" never shows while typing.
  const [isConfirmTouched, setIsConfirmTouched] = useState(false);
  // true after the button was pressed once. missing rules show from then on.
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  // the first question to the server, and a second chance to fail when the form is sent.
  const link = useLinkCheck("/auth/reset-password/check", token);
  const [isRefused, setIsRefused] = useState(false);
  const isBadLink = isRefused || link.state === "bad";
  // holds on to the title of that view, to move the focus there.
  const badTitleRef = useRef<HTMLHeadingElement>(null);

  // useEffect runs after a draw. it moves the focus to the new title, so a screen reader reads it.
  useEffect(() => {
    if (isBadLink) badTitleRef.current?.focus();
  }, [isBadLink]);

  // checks each password rule on its own.
  const checks = checkPassword(password);

  // the messages under the first box.
  const passwordMessages: string[] = [];
  if (!checks.allowedCharacters) {
    passwordMessages.push(PASSWORD_ALLOWED_CHARACTERS_MESSAGE);
  } else if (hasTriedSubmit && password === "") {
    passwordMessages.push("Enter a new password");
  } else if (hasTriedSubmit && !isPasswordAccepted(password)) {
    passwordMessages.push("Your password does not meet every rule yet");
  }
  passwordMessages.push(...serverErrors.filter((message) => !passwordMessages.includes(message)));

  // the messages under the second box.
  const confirmMessages: string[] = [];
  if (hasTriedSubmit && confirmPassword === "") {
    confirmMessages.push("Type the new password again");
  } else if ((isConfirmTouched || hasTriedSubmit) && confirmPassword !== "" && confirmPassword !== password) {
    confirmMessages.push("Passwords do not match");
  }

  // runs when the form is sent with the button or the Enter key.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    // a second click while a request is running does nothing.
    if (isSending) return;

    setFormError(null);
    setServerErrors([]);
    setHasTriedSubmit(true);

    // a clear mistake gets a message without a request. the cursor jumps to the box with the problem.
    if (!isPasswordAccepted(password)) {
      document.getElementById(PASSWORD_ID)?.focus();
      return;
    }
    if (confirmPassword !== password) {
      document.getElementById(CONFIRM_ID)?.focus();
      return;
    }

    setIsSending(true);
    try {
      await api.post("/auth/reset-password", { token, password });
    } catch (error) {
      setIsSending(false);
      if (getErrorStatus(error) === 400) {
        // a problem with the password shows under its box. any other 400 is about the link.
        const fromServer = getFieldErrors(error).password;
        if (fromServer) setServerErrors(fromServer);
        else setIsRefused(true);
        return;
      }
      // too many tries, no server, or anything else: one message in the red box.
      setFormError(getErrorMessage(error));
      return;
    }

    // safety: the new password is not needed any more, so it is forgotten at once.
    setPassword("");
    setConfirmPassword("");
    // the emptied boxes must not show "missing" messages in the short moment before the login page opens.
    setHasTriedSubmit(false);
    setIsConfirmTouched(false);

    // safety: the server ended every login. a login still open in this browser is closed here too.
    if (status === "logged-in") {
      try {
        await api.post("/auth/logout");
      } catch {
        // the password is already changed, so a failed logout does not stop the person.
      }
      await reload();
    }

    // "replace" keeps the used link out of the back button. "reset=1" only shows a note on the login page.
    router.replace("/login?reset=1");
  }

  return (
    // one card, two columns from 768px.
    <div className="grid overflow-hidden rounded-3xl border border-line bg-surface shadow-glow md:min-h-[32rem] md:grid-cols-[5fr_6fr]">
      {/* step 3 is lit, and steps 1 and 2 have ticks. */}
      <ResetSteps current={3} />

      <div className="flex min-w-0 flex-col justify-center gap-4 p-6 sm:p-8">
        {link.state === "checking" || link.state === "failed" ? (
          <LinkCheckStatus message={link.message} onRetry={link.retry} />
        ) : isBadLink ? (
          <>
            {/* a broken chain. */}
            <IconSquare path="M4 4l16 16M10 14a4 4 0 0 1-5-5l3-3M14 10a4 4 0 0 1 5 5l-3 3" />
            <h1 ref={badTitleRef} tabIndex={-1} className="font-display text-2xl font-bold tracking-tight outline-none sm:text-3xl">
              This link does not work
            </h1>
            <p className="text-sm text-muted">It may be more than 30 minutes old, or already used, or not copied in full.</p>
            <Link href="/forgot-password" className={`${buttonStyles()} w-full`}>
              <SendIcon className="h-4 w-4" />
              Send a new link
            </Link>
            <Link href="/login" className={`${buttonStyles({ variant: "outline" })} w-full`}>
              <BackIcon className="h-4 w-4 text-accent" />
              Back to log in
            </Link>
          </>
        ) : (
          // noValidate turns off the browser's own pop-up messages.
          <form noValidate onSubmit={handleSubmit} aria-labelledby="reset-title" className="flex flex-col gap-4">
            {/* a key: a ring, a long stem, and two teeth. */}
            <IconSquare path="M3 15.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M10.7 12.3L20 3M16 7l3 3M13.5 9.5l2.5 2.5" />
            <h1 id="reset-title" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Set a new password
            </h1>
            <p className="text-sm text-muted">Choose a password for your account.</p>

            {/* role="alert" makes screen readers say the problem at once. */}
            {formError && (
              <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
                {formError}
              </div>
            )}

            <PasswordField
              id={PASSWORD_ID}
              label="New password"
              // "new-password" lets a password manager offer a strong password.
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              value={password}
              onChange={(value) => {
                setPassword(value);
                setServerErrors([]);
              }}
              errors={passwordMessages}
              isVisible={isPasswordVisible}
              onVisibleChange={setIsPasswordVisible}
              childrenId={RULES_ID}
            >
              <PasswordChecklist id={RULES_ID} password={password} showMissing={hasTriedSubmit} />
            </PasswordField>

            <PasswordField
              id={CONFIRM_ID}
              label="Confirm new password"
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              value={confirmPassword}
              onChange={setConfirmPassword}
              onBlur={() => setIsConfirmTouched(true)}
              errors={confirmMessages}
              isVisible={isConfirmVisible}
              onVisibleChange={setIsConfirmVisible}
            />

            <button type="submit" disabled={isSending} className={`${buttonStyles()} w-full`}>
              <KeyIcon className="h-4 w-4" />
              {isSending ? "Saving..." : "Set new password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
