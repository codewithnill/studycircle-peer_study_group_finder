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
// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the three steps shown beside the form.
import { ResetSteps } from "@/components/auth/reset-steps";
// borrows the shared text field.
import { FormField } from "@/components/ui/form-field";
// borrows the longest email the server accepts.
import { EMAIL_MAX_LENGTH } from "@/lib/auth-rules";
// borrows the email that was typed on the login page.
import { readTypedEmail, saveTypedEmail } from "@/lib/forgot-email";
// borrows the small drawings of the buttons.
import { MailIcon, SendIcon, CheckIcon } from "@/components/ui/icons";

// how long a reset link works: 30 minutes, written in seconds. the backend uses the same time.
const LINK_SECONDS = 30 * 60;

// the seconds to wait before "Send again" can be pressed.
const RESEND_WAIT = 60;

// a simple check for the tick: text, "@", text, a dot, text. the server does the real check.
const LOOKS_LIKE_EMAIL = /^\S+@\S+\.\S+$/;

// the id of the email box.
const EMAIL_ID = "forgot-email";

// writes seconds as minutes and seconds, for example 108 becomes "1:48".
function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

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
 * the "forgot password" card: the steps on the left, the form or the result on the right.
 * it asks for an email, then always shows the same message,
 * so nobody can learn which emails have an account.
 */
export function ForgotPasswordForm() {
  // useState remembers each value between draws. the email starts with the one from the login page.
  const [email, setEmail] = useState(readTypedEmail);
  const [emailErrors, setEmailErrors] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  // the moment the link stops working (in milliseconds), and the seconds still left.
  const [endsAt, setEndsAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(LINK_SECONDS);
  // holds on to the title of the message, to move the focus there.
  const sentTitleRef = useRef<HTMLHeadingElement>(null);

  // useEffect runs after a draw. after a good send it moves the focus to the new title,
  // so a screen reader reads it.
  useEffect(() => {
    if (isSent) sentTitleRef.current?.focus();
  }, [isSent]);

  // the countdown. it runs only while the message is on screen.
  useEffect(() => {
    if (!isSent) return;
    // once a second, the time left is worked out from the clock, so a sleeping tab stays correct.
    const timer = window.setInterval(() => {
      setSecondsLeft(Math.max(0, Math.round((endsAt - Date.now()) / 1000)));
    }, 1000);
    // stops the timer when the message leaves the screen.
    return () => window.clearInterval(timer);
  }, [isSent, endsAt]);

  /**
   * asks the server to mail the link. it is used by "Send link" and by "Send again".
   */
  async function sendLink() {
    // a second click while a request is running does nothing.
    if (isSending) return;

    setFormError(null);
    setEmailErrors([]);
    setIsSending(true);
    try {
      // safety: the server answers the same way whether the account exists or not.
      await api.post("/auth/forgot-password", { email: email.trim() });
      // the carried email is not needed any more.
      saveTypedEmail("");
      // starts the 30 minute countdown again.
      setEndsAt(Date.now() + LINK_SECONDS * 1000);
      setSecondsLeft(LINK_SECONDS);
      setIsSent(true);
    } catch (error) {
      // a 400 names the field, for example an email in a wrong shape.
      const fromServer = getFieldErrors(error).email;
      if (fromServer) {
        setEmailErrors(fromServer);
        setIsSent(false);
      } else {
        // too many tries, no server, or anything else: one message in the red box.
        setFormError(getErrorMessage(error));
      }
    } finally {
      // the button works again, whatever happened.
      setIsSending(false);
    }
  }

  // runs when the form is sent with the button or the Enter key.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    // an empty box gets a clear message without a request.
    if (email.trim() === "") {
      setEmailErrors(["Enter your email"]);
      document.getElementById(EMAIL_ID)?.focus();
      return;
    }
    void sendLink();
  }

  // the time left, written like "29:48".
  const clock = formatTime(secondsLeft);
  // the seconds until "Send again" works. 0 or less means it works now.
  const wait = secondsLeft - (LINK_SECONDS - RESEND_WAIT);

  // the red box, used by both views. role="alert" makes screen readers say the problem at once.
  const errorBox = formError && (
    <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
      {formError}
    </div>
  );

  return (
    // one card, two columns from 768px, the same width and height as the login card.
    <div className="grid overflow-hidden rounded-3xl border border-line bg-surface shadow-glow md:min-h-[32rem] md:grid-cols-[5fr_6fr]">
      {/* after a good send, step 2 lights up. */}
      <ResetSteps current={isSent ? 2 : 1} />

      <div className="flex min-w-0 flex-col justify-center gap-4 p-6 sm:p-8">
        {isSent ? (
          <>
            <IconSquare path="M3 6h18v12H3zM3 7l9 6 9-6" />
            <h1 ref={sentTitleRef} tabIndex={-1} className="font-display text-2xl font-bold tracking-tight outline-none sm:text-3xl">
              Check your email
            </h1>
            {/* "break-words" keeps a very long email inside the card. */}
            <p className="text-sm break-words text-muted">
              If an account uses <span className="font-semibold text-foreground">{email.trim()}</span>, a link is on its way.
              <br />
              {secondsLeft > 0 ? (
                <>
                  It works for <span className="font-semibold tabular-nums text-accent">{clock}</span> more.
                </>
              ) : (
                "The time is over. Please send a new link."
              )}
            </p>
            {errorBox}
            {/* two shortcuts to common mail sites. they open in a new tab.
                safety: "noopener noreferrer" stops the other site from reaching back to this page. */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <a href="https://mail.google.com/" target="_blank" rel="noopener noreferrer" className={buttonStyles()}>
                <MailIcon className="h-4 w-4" />
                Open Gmail
              </a>
              <a href="https://outlook.live.com/mail/" target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "outline" })}>
                <MailIcon className="h-4 w-4 text-accent" />
                Open Outlook
              </a>
            </div>
            <div className="rounded-xl border border-line bg-background/60 px-4 py-3 text-sm">
              <p className="font-semibold">Did not get it?</p>
              <p className="text-muted">
                Look in Spam, and check the spelling of the email.{" "}
                {/* goes back to an empty form, to fix a typing mistake. */}
                <button
                  type="button"
                  onClick={() => {
                    setEmail("");
                    setFormError(null);
                    setIsSent(false);
                  }}
                  className="cursor-pointer font-semibold text-accent hover:underline"
                >
                  Use another email
                </button>
              </p>
            </div>
            <button type="button" onClick={() => void sendLink()} disabled={isSending || wait > 0} className={`${buttonStyles({ variant: "outline" })} w-full`}>
              <SendIcon className="h-4 w-4 text-accent" />
              {isSending ? "Sending..." : wait > 0 ? `Send again in ${formatTime(wait)}` : "Send again"}
            </button>
          </>
        ) : (
          // noValidate turns off the browser's own pop-up messages.
          <form noValidate onSubmit={handleSubmit} aria-labelledby="forgot-title" className="flex flex-col gap-4">
            {/* a key: a ring, a long stem, and two teeth. */}
            <IconSquare path="M3 15.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M10.7 12.3L20 3M16 7l3 3M13.5 9.5l2.5 2.5" />
            <h1 id="forgot-title" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Forgot password?
            </h1>
            <p className="text-sm text-muted">Type your email. We will send a link to set a new password.</p>

            {errorBox}

            {/* "relative" lets the tick sit inside the right end of the box. */}
            <div className="relative">
              <FormField
                id={EMAIL_ID}
                label="Email"
                type="email"
                inputMode="email"
                autoComplete="email"
                maxLength={EMAIL_MAX_LENGTH}
                required
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setEmailErrors([]);
                }}
                errors={emailErrors}
              />
              {/* the tick is only a hint for the eyes, so screen readers skip it. */}
              {emailErrors.length === 0 && LOOKS_LIKE_EMAIL.test(email.trim()) && (
                <span aria-hidden="true" className="pointer-events-none absolute top-10 right-3.5 text-accent">
                  <CheckIcon className="h-4 w-4" />
                </span>
              )}
            </div>

            <button type="submit" disabled={isSending} className={`${buttonStyles()} w-full`}>
              <SendIcon className="h-4 w-4" />
              {isSending ? "Sending..." : "Send link"}
            </button>

            <div className="rounded-xl border border-line bg-background/60 px-4 py-3 text-sm">
              <p className="font-semibold">Stay safe</p>
              <p className="text-muted">StudyCircle never asks for your password by email.</p>
            </div>
          </form>
        )}

        {/* the bottom line, shown in both views. */}
        <p className="border-t border-line pt-4 text-center text-sm text-muted">
          No account?{" "}
          <Link href="/register" className="font-semibold text-accent hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
