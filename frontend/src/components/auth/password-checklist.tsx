// borrows the password helpers and limits, so the meter and the card use the exact server rules.
import {
  checkPassword,
  getPasswordStrength,
  PASSWORD_MIN_LENGTH,
  type PasswordStrength,
} from "@/lib/auth-rules";
// borrows the shared drawn tick, so every tick looks the same.
import { CheckIcon } from "@/components/ui/icons";

// note: no "use client" line. this file has no hooks, and only client forms (sign up, reset password) import it.

// how each strength word looks: the label, how many of the 4 bars are filled, and the colors.
// each grade has its own theme color, going from red through violet and blue to cyan,
// so the meter visibly "fills up and cools down" as the password gets stronger. no new color is added (design system rule).
// red is used only for "weak", because a weak password is refused by the server, so it really is a problem.
// the word of "fair" and "good" stays soft white: violet and electric blue text on the dark card are too hard to read,
// so those two colors are used only for the bars. "strong" uses cyan text, which is easy to read on dark backgrounds.
const STRENGTH_DETAILS: Record<
  PasswordStrength,
  { label: string; filled: number; barClass: string; textClass: string }
> = {
  none: { label: "None yet", filled: 0, barClass: "", textClass: "text-muted" },
  weak: { label: "Weak", filled: 1, barClass: "bg-danger", textClass: "text-danger" },
  fair: { label: "Fair", filled: 2, barClass: "bg-primary", textClass: "text-foreground" },
  good: { label: "Good", filled: 3, barClass: "bg-electric", textClass: "text-foreground" },
  strong: { label: "Strong", filled: 4, barClass: "bg-accent", textClass: "text-accent" },
};

// the numbers of the four bars of the meter.
const BAR_NUMBERS = [1, 2, 3, 4];

// the props of the checklist.
type PasswordChecklistProps = {
  // the id of the whole block, so the password box can point to it with aria-describedby.
  id: string;
  password: string;
  // true after the student pressed "Create account" with a rule still missing. missing rules then turn red.
  showMissing: boolean;
};

/**
 * the strength meter and the rules card under a new password box.
 * each rule gets a cyan tick as soon as it is met, while the student types.
 */
export function PasswordChecklist({
  id,
  password,
  showMissing,
}: PasswordChecklistProps) {
  // checks each rule on its own, and grades the whole password.
  const checks = checkPassword(password);
  const details = STRENGTH_DETAILS[getPasswordStrength(password)];

  // the five rules shown in the card, in the order a student usually meets them.
  const rules = [
    {
      key: "length",
      label: `At least ${PASSWORD_MIN_LENGTH} characters`,
      example: null,
      met: checks.length,
    },
    {
      key: "uppercase",
      label: "One uppercase letter",
      example: "e.g. A, B, C",
      met: checks.uppercase,
    },
    {
      key: "lowercase",
      label: "One lowercase letter",
      example: "e.g. a, b, c",
      met: checks.lowercase,
    },
    {
      key: "number",
      label: "One number",
      example: "e.g. 1, 2, 3",
      met: checks.number,
    },
    {
      key: "symbol",
      label: "One symbol",
      example: "e.g. ! @ # $ % _ .",
      met: checks.symbol,
    },
  ];

  return (
    <div id={id} className="flex flex-col gap-3">
      {/* the strength meter: four bars and a word. */}
      <div className="flex items-center gap-3">
        {/* the bars are only a picture, so screen readers skip them. the word below says the same thing. */}
        <div aria-hidden="true" className="grid flex-1 grid-cols-4 gap-1.5">
          {BAR_NUMBERS.map((number) => (
            <span
              key={number}
              className={`h-1.5 rounded-full transition-colors duration-200 ${
                number <= details.filled
                  ? details.barClass
                  : "bg-surface-raised"
              }`}
            />
          ))}
        </div>
        {/* aria-live="polite" makes a screen reader say the new word when it changes, without cutting other speech. */}
        <p
          aria-live="polite"
          className={`w-20 text-right text-xs font-semibold ${details.textClass}`}
        >
          <span className="sr-only">Password strength: </span>
          {details.label}
        </p>
      </div>

      {/* the rules card. */}
      <div className="rounded-xl border border-line bg-background/60 p-4">
        {/* the card has no visible title, so aria-label names the list for screen readers. */}
        <ul
          aria-label="Password rules"
          className="flex flex-col gap-1.5 text-sm"
        >
          {rules.map((rule) => {
            // a rule is shown in red only after a failed "Create account", never while typing.
            const isMissing = !rule.met && showMissing;

            return (
              <li
                key={rule.key}
                className={`flex items-start gap-2 ${
                  rule.met
                    ? "text-foreground"
                    : isMissing
                      ? "text-danger"
                      : "text-muted"
                }`}
              >
                {/* the circle: an empty ring before, a cyan tick after. it is decoration, so screen readers skip it. */}
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    rule.met
                      ? "bg-accent/15 text-accent"
                      : "border border-current"
                  }`}
                >
                  {rule.met && <CheckIcon className="h-3 w-3" />}
                </span>
                <span>
                  {/* the hidden words tell screen reader users the state, because they cannot see the tick. */}
                  <span className="sr-only">
                    {rule.met ? "Done: " : "Missing: "}
                  </span>
                  {rule.label}
                  {rule.example && (
                    <span className="text-muted"> ({rule.example})</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
