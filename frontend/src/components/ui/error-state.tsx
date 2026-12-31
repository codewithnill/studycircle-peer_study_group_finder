// borrows the shared button classes, so "Try again" matches every other button in the app.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { RetryIcon } from "@/components/ui/icons";

// the props this component accepts.
type ErrorStateProps = {
  // the short title. "Something went wrong" when left out.
  title?: string;
  // the message that explains the problem, usually from getErrorMessage() in src/lib/api-error.ts.
  message: string;
  // what "Try again" should do. without it, the button is hidden, because a button that does nothing confuses people.
  onRetry?: () => void;
};

/**
 * the shared error state: shown when loading or saving fails.
 * it says what went wrong in plain words and offers one clear next step ("Try again").
 * note: onRetry works only when the parent is a client component, because a function cannot travel from the server to the browser.
 */
export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    // role="alert" makes a screen reader read this message at once, because an error needs attention now.
    // the card: the same shape as the other states, with a red tint on the border and the background,
    // so red always means "something is wrong" in this app.
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-danger/40 bg-danger/5 px-4 py-12 text-center"
    >
      {/* the icon: a red circle with "!". aria-hidden, because it is only decoration. */}
      <div
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-danger/15 font-display text-xl font-bold text-danger"
      >
        !
      </div>

      <div className="flex flex-col gap-1.5">
        <h2 className="font-display text-lg font-semibold text-foreground">{title}</h2>
        {/* safety: the message is shown as plain text inside {}, so react escapes it.
            a message that holds html never runs as code. */}
        <p className="mx-auto max-w-md text-sm text-muted">{message}</p>
      </div>

      {/* the button shows only when the page passes in what "Try again" should do.
          it uses the outline look, so the red card stays calm and the button does not shout. */}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={buttonStyles({ variant: "outline" })}
        >
          <RetryIcon className="h-4 w-4 text-accent" />
          Try again
        </button>
      )}
    </div>
  );
}