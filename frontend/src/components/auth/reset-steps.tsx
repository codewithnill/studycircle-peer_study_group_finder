// the left side of the password and email pages: three steps that light up as the student moves on.
// it has no state of its own, so it needs no "use client" line.

// borrows the shared drawn tick, so every tick looks the same.
import { CheckIcon } from "@/components/ui/icons";

// the three steps, in order: a title and one line of help.
const STEPS = [
  { title: "Type your email", help: "The one used to log in." },
  { title: "Open the link", help: "Look in the inbox and in Spam." },
  { title: "Set a new password", help: "Then log in again." },
];

// the settings of the list. "current" is the step being done now: 1, 2 or 3, and 4 means all are done.
// a page that gives only "current" gets the words of the password reset.
type ResetStepsProps = {
  current: 1 | 2 | 3 | 4;
  heading?: string;
  steps?: { title: string; help: string }[];
  note?: string;
};

/**
 * the list of steps, with a title above and a short note below.
 */
export function ResetSteps({
  current,
  heading = "Get back to your groups",
  steps = STEPS,
  note = "The link works once, for 30 minutes.",
}: ResetStepsProps) {
  return (
    // a soft violet to blue background sets this side apart from the form.
    <div className="flex flex-col border-b border-line bg-linear-to-br from-primary-strong/20 via-surface to-electric/15 p-6 sm:p-8 md:border-r md:border-b-0">
      <p className="text-xs font-semibold uppercase tracking-wider text-accent">3 easy steps</p>
      <h2 className="mt-1 mb-5 font-display text-2xl font-bold tracking-tight">{heading}</h2>

      {/* "ol" is a numbered list, so screen readers know the steps have an order. */}
      <ol>
        {steps.map((step, index) => {
          // the position of this step, counting from 1.
          const number = index + 1;
          const isDone = number < current;
          const isNow = number === current;
          // the last step has no line under it.
          const isLast = number === steps.length;

          return (
            // "aria-current" tells screen readers which step is the present one.
            <li key={step.title} aria-current={isNow ? "step" : undefined} className="flex gap-3.5">
              <div className="flex flex-col items-center">
                {/* the number square: glowing now, a cyan tick when done, quiet when still to come. */}
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold transition duration-500 motion-reduce:transition-none ${
                    isNow
                      ? "bg-linear-to-br from-primary-strong to-electric text-white shadow-glow"
                      : isDone
                        ? "border border-accent bg-accent/10 text-accent"
                        : "border border-line text-muted"
                  }`}
                >
                  {isDone ? <CheckIcon className="h-4 w-4" /> : number}
                </span>
                {/* the line to the next step turns cyan once this step is done. it is only decoration. */}
                {!isLast && <span aria-hidden="true" className={`my-1 w-0.5 flex-1 ${isDone ? "bg-accent" : "bg-line"}`} />}
              </div>
              <div className={isLast ? "" : "pb-5"}>
                <p className={`text-sm font-semibold ${isNow || isDone ? "text-foreground" : "text-muted"}`}>{step.title}</p>
                <p className="text-sm text-muted">{step.help}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {/* one safety note. the lock drawing is only decoration. */}
      <p className="mt-6 flex items-center gap-2.5 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-accent">
          <path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
        {note}
      </p>
    </div>
  );
}
