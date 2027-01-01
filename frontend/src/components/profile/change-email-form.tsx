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
// borrows the longest email and password the server accepts.
import { EMAIL_MAX_LENGTH, PASSWORD_MAX_LENGTH } from "@/lib/auth-rules";
// borrows "who is logged in", to read the current email.
import { useAuth } from "@/hooks/use-auth";
// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared text field.
import { FormField } from "@/components/ui/form-field";
// borrows the password box with the eye button.
import { PasswordField } from "@/components/auth/password-field";
// borrows the steps that light up, the same ones as on the forgot password page.
import { ResetSteps } from "@/components/auth/reset-steps";
// borrows the small drawings of the buttons.
import { BackIcon, SendIcon } from "@/components/ui/icons";

// the ids of the two boxes.
const EMAIL_ID = "change-email-new";
const PASSWORD_ID = "change-email-password";

// a simple check: text, "@", text, a dot, text. the server does the real check.
const LOOKS_LIKE_EMAIL = /^\S+@\S+\.\S+$/;

// the three steps shown beside the form.
const STEPS = [
  { title: "Type the new email", help: "Use an inbox you can open." },
  { title: "Open the link", help: "Look in the new inbox and in Spam." },
  { title: "Log in again", help: "With the new email." },
];

/**
 * the "change email" card: the steps on the left, the form or the result on the right.
 * the email changes only after the link in the new inbox is confirmed. the old email works until then.
 */
export function ChangeEmailForm() {
  const { user } = useAuth();

  // useState remembers each value between draws.
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  // true after the button was pressed once. missing things show from then on.
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  // the messages the server sent for the two boxes.
  const [emailServerError, setEmailServerError] = useState<string | null>(null);
  const [passwordServerError, setPasswordServerError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  // the address the link was sent to, or "" while the form is shown.
  const [sentTo, setSentTo] = useState("");
  // holds on to the title of the result, to move the focus there.
  const sentTitleRef = useRef<HTMLHeadingElement>(null);

  // useEffect runs after a draw. it moves the focus to the new title, so a screen reader reads it.
  useEffect(() => {
    if (sentTo) sentTitleRef.current?.focus();
  }, [sentTo]);

  // the typed address without spaces at the ends.
  const email = newEmail.trim();
  // capital letters do not make a different address.
  const isSameEmail = email !== "" && email.toLowerCase() === user?.email.toLowerCase();

  // the messages under each box.
  const emailMessages: string[] = [];
  if (hasTriedSubmit && email === "") emailMessages.push("Enter the new email");
  else if (hasTriedSubmit && !LOOKS_LIKE_EMAIL.test(email)) emailMessages.push("Enter a full email, like name@example.com");
  else if (hasTriedSubmit && isSameEmail) emailMessages.push("The new email must be different from the current one");
  else if (emailServerError) emailMessages.push(emailServerError);

  const passwordMessages: string[] = [];
  if (hasTriedSubmit && password === "") passwordMessages.push("Enter your current password");
  else if (passwordServerError) passwordMessages.push(passwordServerError);

  // runs when the form is sent with the button or the Enter key.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    // a second click while a request is running does nothing.
    if (isSending) return;

    setFormError(null);
    setEmailServerError(null);
    setPasswordServerError(null);
    setHasTriedSubmit(true);

    // a clear mistake gets a message without a request. the cursor jumps to that box.
    if (!LOOKS_LIKE_EMAIL.test(email) || isSameEmail) {
      document.getElementById(EMAIL_ID)?.focus();
      return;
    }
    if (password === "") {
      document.getElementById(PASSWORD_ID)?.focus();
      return;
    }

    setIsSending(true);
    try {
      // the server mails a link to the new address. nothing changes yet.
      await api.post("/auth/change-email", { new_email: email, current_password: password });
      // safety: the password is not needed any more, so it is forgotten at once.
      setPassword("");
      setSentTo(email);
    } catch (error) {
      const fields = getFieldErrors(error);
      const message = getErrorMessage(error);
      // puts the server's sentence under the box it talks about.
      if (fields.new_email) setEmailServerError(fields.new_email[0]);
      else if (fields.current_password) setPasswordServerError(fields.current_password[0]);
      else if (message.includes("current password is not correct")) setPasswordServerError(message);
      else if (message.includes("already registered") || message.includes("must be different")) setEmailServerError(message);
      // too many tries, no server, or anything else: one message in the red box.
      else setFormError(message);
    } finally {
      // the button works again, whatever happened.
      setIsSending(false);
    }
  }

  return (
    // one card, two columns from 768px.
    <div className="grid overflow-hidden rounded-3xl border border-line bg-surface shadow-glow md:min-h-[32rem] md:grid-cols-[5fr_6fr]">
      {/* after a good send, step 2 lights up. */}
      <ResetSteps current={sentTo ? 2 : 1} heading="Move to a new email" steps={STEPS} />

      <div className="flex min-w-0 flex-col justify-center gap-4 p-6 sm:p-8">
        {/* a square with an envelope. the drawing is only decoration. */}
        <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary-strong to-electric text-white shadow-glow">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8">
            <path d="M3 6h18v12H3zM3 7l9 6 9-6" />
          </svg>
        </span>

        {sentTo ? (
          <>
            <h1 ref={sentTitleRef} tabIndex={-1} className="font-display text-2xl font-bold tracking-tight outline-none sm:text-3xl">
              Check your new inbox to confirm.
            </h1>
            {/* "break-words" keeps a very long email inside the card. */}
            <p className="text-sm break-words text-muted">
              We sent a link to <span className="font-semibold text-foreground">{sentTo}</span>. Until you confirm, keep logging in
              with your old email.
            </p>
            <Link href="/profile" className={`${buttonStyles()} w-full`}>
              <BackIcon className="h-4 w-4" />
              Back to profile
            </Link>
          </>
        ) : (
          // noValidate turns off the browser's own pop-up messages.
          <form noValidate onSubmit={handleSubmit} aria-labelledby="change-email-title" className="flex flex-col gap-4">
            <h1 id="change-email-title" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Change email
            </h1>
            <p className="text-sm break-words text-muted">
              Your email now is <span className="font-semibold text-foreground">{user?.email}</span>
            </p>

            {/* role="alert" makes screen readers say the problem at once. */}
            {formError && (
              <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
                {formError}
              </div>
            )}

            <FormField
              id={EMAIL_ID}
              label="New email"
              type="email"
              inputMode="email"
              // "off" stops the browser from filling in the old address.
              autoComplete="off"
              maxLength={EMAIL_MAX_LENGTH}
              required
              value={newEmail}
              onChange={(event) => {
                setNewEmail(event.target.value);
                setEmailServerError(null);
              }}
              errors={emailMessages}
            />

            <PasswordField
              id={PASSWORD_ID}
              label="Current password"
              autoComplete="current-password"
              maxLength={PASSWORD_MAX_LENGTH}
              value={password}
              onChange={(value) => {
                setPassword(value);
                setPasswordServerError(null);
              }}
              errors={passwordMessages}
              isVisible={isPasswordVisible}
              onVisibleChange={setIsPasswordVisible}
            />

            <button type="submit" disabled={isSending} className={`${buttonStyles()} w-full`}>
              <SendIcon className="h-4 w-4" />
              {isSending ? "Sending..." : "Send link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
