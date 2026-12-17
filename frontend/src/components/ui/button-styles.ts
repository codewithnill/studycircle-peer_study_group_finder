// the three button looks used across the app.
// primary: the gradient button for the main action (for example "Sign up").
// outline: a bordered button for a second action (for example "Log in").
// ghost: a quiet button with no border, for small actions.
type ButtonVariant = "primary" | "outline" | "ghost";

// the two button sizes. sm fits the header. md is the normal size for pages and forms.
type ButtonSize = "sm" | "md";

// the options this helper accepts. both have a default value, so they can be left out.
type ButtonStyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

// classes that every button shares:
// inline-flex and the center classes keep text and icons centered,
// rounded-xl gives the clearly rounded corners, font-display uses the sora font,
// transition makes hover changes smooth, and the disabled classes fade a button that cannot be pressed.
const BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 rounded-xl font-display font-semibold transition duration-200 disabled:pointer-events-none disabled:opacity-50";

// the classes for each look.
// note: every class is written in full on purpose. tailwind finds classes by reading the files,
// so a class name built from pieces (like "bg-" + color) would be missing from the final css.
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-linear-to-r from-primary-strong to-electric text-white shadow-glow hover:shadow-glow-accent hover:brightness-110",
  outline:
    "border border-line bg-surface/60 text-foreground hover:border-primary hover:bg-surface",
  ghost: "text-muted hover:bg-surface hover:text-foreground",
};

// the classes for each size: the height, the side padding, and the text size.
const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-sm",
};

/**
 * returns the tailwind classes for a button, so every button in the app looks the same.
 * example: className={buttonStyles({ variant: "outline", size: "sm" })}
 */
export function buttonStyles({
  variant = "primary",
  size = "md",
}: ButtonStyleOptions = {}): string {
  // joins the shared classes, the look classes, and the size classes into one string, with spaces between them.
  return [BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size]].join(" ");
}