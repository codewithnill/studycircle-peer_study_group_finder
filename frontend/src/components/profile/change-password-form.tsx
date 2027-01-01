// "use client" must be the very first line. this form runs in the browser,
// because it remembers what is typed and sends the request.
"use client";

// borrows useState (remembers values), useEffect (runs code after a draw),
// useRef (holds on to one element), and the FormEvent type of the "send" event.
import { useEffect, useRef, useState, type FormEvent } from "react";
// borrows the Link component for moving to another page without a full page load.
import Link from "next/link";
// borrows the one shared api client. every api call goes through it.
import { api } from "@/lib/api";
// borrows the error helpers: the readable message and the field errors of a 400 reply.
import { getErrorMessage, getFieldErrors } from "@/lib/api-error";
// borrows the password rules of the sign up form, so every form accepts the same passwords.
import {
  checkPassword,
  isPasswordAccepted,
  PASSWORD_ALLOWED_CHARACTERS_MESSAGE,
  PASSWORD_MAX_LENGTH,
} from "@/lib/auth-rules";
// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the password box with the eye button.
import { PasswordField } from "@/components/auth/password-field";
// borrows the strength meter and the rules card, the same ones as on sign up.
import { PasswordChecklist } from "@/components/auth/password-checklist";
// borrows the steps that light up, the same ones as on the forgot password page.
import { ResetSteps } from "@/components/auth/reset-steps";
// borrows the small drawings of the buttons.
import { BackIcon, KeyIcon } from "@/components/ui/icons";

// the ids of the three boxes and of the rules card.
const CURRENT_ID = "change-password-current";
const NEW_ID = "change-password-new";
const CONFIRM_ID = "change-password-confirm";
const RULES_ID = "change-password-rules";

// the three steps shown beside the form.
const STEPS = [
  { title: "Type your current password", help: "This shows it is really you." },
  { title: "Choose a new one", help: "Meet all five rules, twice." },
  { title: "Save it", help: "Use it from the next login." },
];

/**
 * the "change password" card: the steps on the left, the form or the result on the right.
 */
export function ChangePasswordForm() {
  // useState remembers each value between draws.
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // which boxes show their letters.
  const [isCurrentVisible, setIsCurrentVisible] = useState(false);
  const [isNewVisible, setIsNewVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);
  // true after the cursor left the last box once, so "do not match" never shows while typing.
  const [isConfirmTouched, setIsConfirmTouched] = useState(false);
  // true after the button was pressed once. missing things show from then on.
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  // the messages the server sent for the two upper boxes.
  const [currentServerError, setCurrentServerError] = useState<string | null>(null);
  const [newServerError, setNewServerError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isChanged, setIsChanged] = useState(false);
  // holds on to the title of the result, to move the focus there.
  const doneTitleRef = useRef<HTMLHeadingElement>(null);

  // useEffect runs after a draw. it moves the focus to the new title, so a screen reader reads it.
  useEffect(() => {
    if (isChanged) doneTitleRef.current?.focus();
  }, [isChanged]);

  // checks each password rule on its own.
  const checks = checkPassword(newPassword);
  // true when the new password is exactly the current one.
  const isSameAsCurrent = newPassword !== "" && newPassword === currentPassword;

  // the messages under each box.
  const currentMessages: string[] = [];
  if (hasTriedSubmit && currentPassword === "") currentMessages.push("Enter your current password");
  else if (currentServerError) currentMessages.push(currentServerError);

  const newMessages: string[] = [];
  if (!checks.allowedCharacters) newMessages.push(PASSWORD_ALLOWED_CHARACTERS_MESSAGE);
  else if (hasTriedSubmit && newPassword === "") newMessages.push("Enter a new password");
  else if (hasTriedSubmit && !isPasswordAccepted(newPassword)) newMessages.push("Your password does not meet every rule yet");
  else if (hasTriedSubmit && isSameAsCurrent) newMessages.push("The new password must be different from the current one");
  else if (newServerError) newMessages.push(newServerError);

  const confirmMessages: string[] = [];
  if (hasTriedSubmit && confirmPassword === "") confirmMessages.push("Type the new password again");
  else if ((isConfirmTouched || hasTriedSubmit) && confirmPassword !== "" && confirmPassword !== newPassword) {
    confirmMessages.push("Passwords do not match");
  }

  // which step is lit: 1 until the current password is typed, 2 until the new one is ready,
  // 3 when only the button is left, and 4 (all ticks) after the change.
  const isNewReady = isPasswordAccepted(newPassword) && !isSameAsCurrent && confirmPassword === newPassword;
  const currentStep = isChanged ? 4 : currentPassword === "" ? 1 : isNewReady ? 3 : 2;

  // runs when the form is sent with the button or the Enter key.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    // a second click while a request is running does nothing.
    if (isSending) return;

    setFormError(null);
    setCurrentServerError(null);
    setNewServerError(null);
    setHasTriedSubmit(true);

    // finds the first box with a clear problem, and moves the cursor there without a request.
    const badBox =
      currentPassword === ""
        ? CURRENT_ID
        : !isPasswordAccepted(newPassword) || isSameAsCurrent
          ? NEW_ID
          : confirmPassword !== newPassword
            ? CONFIRM_ID
            : null;
    if (badBox) {
      document.getElementById(badBox)?.focus();
      return;
    }

    setIsSending(true);
    try {
      // the server logs out every other device and gives this one new login cookies.
      await api.post("/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      // safety: the passwords are not needed any more, so they are forgotten at once.
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setIsChanged(true);
    } catch (error) {
      const fields = getFieldErrors(error);
      const message = getErrorMessage(error);
      // puts the server's sentence under the box it talks about.
      if (fields.current_password) setCurrentServerError(fields.current_password[0]);
      else if (fields.new_password) setNewServerError(fields.new_password[0]);
      else if (message.includes("current password is not correct")) setCurrentServerError(message);
      else if (message.includes("must be different")) setNewServerError(message);
      // too many tries, no server, or anything else: one message in the red box.
      else setFormError(message);
    } finally {
      // the button works again, whatever happened.
      setIsSending(false);
    }
  }

  return (
    // one card, two columns from 768px. "min-h" keeps it at least as tall as the login card, also after saving.
    <div className="grid overflow-hidden rounded-3xl border border-line bg-surface shadow-glow md:min-h-[32rem] md:grid-cols-[5fr_6fr]">
      {/* the steps light up as the boxes are filled in. */}
      <ResetSteps current={currentStep} heading="Keep your account safe" steps={STEPS} note="Your other devices will be logged out." />

      <div className="flex min-w-0 flex-col justify-center gap-4 p-6 sm:p-8">
        {/* a square with a key. the drawing is only decoration. */}
        <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary-strong to-electric text-white shadow-glow">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8">
            <path d="M3 15.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M10.7 12.3L20 3M16 7l3 3M13.5 9.5l2.5 2.5" />
          </svg>
        </span>

        {isChanged ? (
          <>
            <h1 ref={doneTitleRef} tabIndex={-1} className="font-display text-2xl font-bold tracking-tight outline-none sm:text-3xl">
              Password changed
            </h1>
            <p className="text-sm text-muted">Your other devices are logged out. You stay logged in here.</p>
            <Link href="/profile" className={`${buttonStyles()} w-full`}>
              <BackIcon className="h-4 w-4" />
              Back to profile
            </Link>
          </>
        ) : (
          // noValidate turns off the browser's own pop-up messages.
          <form noValidate onSubmit={handleSubmit} aria-labelledby="change-password-title" className="flex flex-col gap-4">
            <h1 id="change-password-title" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Change password
            </h1>

            {/* role="alert" makes screen readers say the problem at once. */}
            {formError && (
              <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
                {formError}
              </div>
            )}

            <PasswordField
              id={CURRENT_ID}
              label="Current password"
              autoComplete="current-password"
              maxLength={PASSWORD_MAX_LENGTH}
              value={currentPassword}
              onChange={(value) => {
                setCurrentPassword(value);
                setCurrentServerError(null);
              }}
              errors={currentMessages}
              isVisible={isCurrentVisible}
              onVisibleChange={setIsCurrentVisible}
            />

            <PasswordField
              id={NEW_ID}
              label="New password"
              // "new-password" lets a password manager offer a strong password.
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              value={newPassword}
              onChange={(value) => {
                setNewPassword(value);
                setNewServerError(null);
              }}
              errors={newMessages}
              isVisible={isNewVisible}
              onVisibleChange={setIsNewVisible}
              childrenId={RULES_ID}
            >
              <PasswordChecklist id={RULES_ID} password={newPassword} showMissing={hasTriedSubmit} />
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
              {isSending ? "Saving..." : "Change password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
