// "use client" must be the very first line. this card runs in the browser,
// because it sends a request when the button is pressed.
"use client";

// borrows useState (remembers values), useEffect (runs code after a draw), and useRef (holds on to one element).
import { useEffect, useRef, useState } from "react";
// borrows the Link component for moving to another page without a full page load.
import Link from "next/link";
// borrows the one shared api client. every api call goes through it.
import { api } from "@/lib/api";
// borrows the error helpers: the readable message and the status number.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows "who is logged in".
import { useAuth } from "@/hooks/use-auth";
// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the "checking" and "could not check" views.
import { LinkCheckStatus } from "@/components/auth/link-check-status";
// borrows the question "does this link still work?".
import { useLinkCheck } from "@/hooks/use-link-check";
// borrows the steps that light up.
import { ResetSteps } from "@/components/auth/reset-steps";
// borrows the small drawings of the buttons.
import { CheckIcon, LoginIcon } from "@/components/ui/icons";

// the three steps shown beside the card.
const STEPS = [
  { title: "Ask for the change", help: "On the profile page." },
  { title: "Open the link", help: "Sent to the new email." },
  { title: "Log in again", help: "With the new email." },
];

// what the card shows: the button, the good result, a dead link, or an address that someone else took.
type View = "confirm" | "changed" | "bad-link" | "taken";

// the title, the sentence, and the drawing of each view.
const VIEWS: Record<View, { title: string; text: string; path: string }> = {
  confirm: {
    title: "Confirm your new email",
    text: "Press the button to make this your login email.",
    // an envelope.
    path: "M3 6h18v12H3zM3 7l9 6 9-6",
  },
  changed: {
    title: "Email changed",
    text: "Your new email is now your login email. Your password stays the same.",
    // a tick.
    path: "M5 12.5l4.5 4.5L19 7.5",
  },
  "bad-link": {
    title: "This link does not work",
    text: "It may be more than 30 minutes old, or already used, or not copied in full. Log in and ask for the change again.",
    // a broken chain.
    path: "M4 4l16 16M10 14a4 4 0 0 1-5-5l3-3M14 10a4 4 0 0 1 5 5l-3 3",
  },
  taken: {
    title: "This email is already registered",
    text: "Another account uses it now. Log in with the old email and choose a different one.",
    // a warning triangle.
    path: "M12 4l9 16H3zM12 10v4M12 17h.01",
  },
};

/**
 * the "confirm your new email" card. nothing changes until the button is pressed,
 * so a mail program that opens links by itself cannot use up the link.
 */
export function ConfirmEmailCard({ token }: { token: string }) {
  // "status" says whether someone is logged in here. "reload" asks the server again.
  const { status, reload } = useAuth();

  // the server is asked about the link as soon as the page opens.
  const link = useLinkCheck("/auth/confirm-email-change/check", token);
  // what happened after the button was pressed. until then it stays "confirm".
  const [result, setResult] = useState<View>("confirm");
  // a dead link wins over the button.
  const view: View = result === "confirm" && link.state === "bad" ? "bad-link" : result;
  const [formError, setFormError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  // holds on to the title, to move the focus there when the view changes.
  const titleRef = useRef<HTMLHeadingElement>(null);

  // useEffect runs after a draw. a new view gets the focus, so a screen reader reads its title.
  useEffect(() => {
    if (view !== "confirm") titleRef.current?.focus();
  }, [view]);

  // runs when the button is pressed.
  async function confirm() {
    // a second click while a request is running does nothing.
    if (isSending) return;

    setFormError(null);
    setIsSending(true);
    try {
      await api.post("/auth/confirm-email-change", { token });
      // safety: the server ended every login, so the page forgets the old one too.
      if (status === "logged-in") await reload();
      setResult("changed");
    } catch (error) {
      const code = getErrorStatus(error);
      // 409: the address was taken. 400: the link is dead.
      if (code === 409) setResult("taken");
      else if (code === 400) setResult("bad-link");
      // too many tries, no server, or anything else: one message in the red box.
      else setFormError(getErrorMessage(error));
    } finally {
      // the button works again, whatever happened.
      setIsSending(false);
    }
  }

  const { title, text, path } = VIEWS[view];

  return (
    // one card, two columns from 768px, at least as tall as the login card.
    <div className="grid overflow-hidden rounded-3xl border border-line bg-surface shadow-glow md:min-h-[32rem] md:grid-cols-[5fr_6fr]">
      {/* step 3 lights up after the change. */}
      <ResetSteps current={view === "changed" ? 3 : 2} heading="Move to your new email" steps={STEPS} />

      <div className="flex min-w-0 flex-col justify-center gap-4 p-6 sm:p-8">
        {link.state === "checking" || link.state === "failed" ? (
          <LinkCheckStatus message={link.message} onRetry={link.retry} />
        ) : (
          <>
            {/* a square with a drawing. it is only decoration. */}
            <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary-strong to-electric text-white shadow-glow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8">
                <path d={path} />
              </svg>
            </span>
            <h1 ref={titleRef} tabIndex={-1} className="font-display text-2xl font-bold tracking-tight outline-none sm:text-3xl">
              {title}
            </h1>
            <p className="text-sm text-muted">{text}</p>

            {view === "confirm" ? (
              <>
                <p className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
                  After this, every device is logged out. Log in with the new email.
                </p>
                {/* role="alert" makes screen readers say the problem at once. */}
                {formError && (
                  <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
                    {formError}
                  </div>
                )}
                <button type="button" onClick={() => void confirm()} disabled={isSending} className={`${buttonStyles()} w-full`}>
                  <CheckIcon className="h-4 w-4" />
                  {isSending ? "Confirming..." : "Confirm new email"}
                </button>
              </>
            ) : (
              <Link href="/login" className={`${buttonStyles()} w-full`}>
                <LoginIcon className="h-4 w-4" />
                Log in
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
}
