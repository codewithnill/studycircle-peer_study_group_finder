// what the right side of the card shows while the link is being checked, or when the check did not work.
// it has no state of its own, so it needs no "use client" line.

// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { RetryIcon } from "@/components/ui/icons";

// the settings: the server's sentence when the check failed (or null while checking), and what "Try again" does.
type LinkCheckStatusProps = {
  message: string | null;
  onRetry: () => void;
};

/**
 * "Checking your link...", or the reason the check failed with a button to try again.
 * nothing else is shown, so a dead link never looks usable, not even for a moment.
 */
export function LinkCheckStatus({ message, onRetry }: LinkCheckStatusProps) {
  if (message === null) {
    return (
      // role="status" makes screen readers say the words.
      <p role="status" className="text-center text-sm text-muted">
        Checking your link...
      </p>
    );
  }

  return (
    <>
      <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Could not check the link</h1>
      {/* role="alert" makes screen readers say the problem at once. */}
      <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
        {message}
      </p>
      <button type="button" onClick={onRetry} className={`${buttonStyles()} w-full`}>
        <RetryIcon className="h-4 w-4" />
        Try again
      </button>
    </>
  );
}
