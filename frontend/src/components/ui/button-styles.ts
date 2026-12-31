// the three button looks used across the app.
// primary: the gradient button for the main action (for example "Sign up").
// outline: a bordered button for a second action (for example "Log in").
// ghost: a quiet button with no border, for small actions.
// danger: a red button, only for the final "yes" of a delete.
type ButtonVariant = "primary" | "outline" | "ghost" | "danger";

// the two button sizes. sm fits the header. md is the normal size for pages and forms.
type ButtonSize = "sm" | "md";

// the options this helper accepts. both have a default value, so they can be left out.
type ButtonStyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

// classes that every button shares:
// inline-flex and the center classes keep text and icons centered,
// rounded-xl gives the clearly rounded corners, and font-display uses the sora font.
// transition with duration-150 makes the hover and click changes quick and smooth.
// hover:-translate-y-0.5 lifts the button 2px when the mouse is over it, so the hover is easy to notice.
// active:translate-y-0 and active:scale-[0.98] push it back down and shrink it a tiny bit while it is pressed,
// so a click feels like pressing a real button.
// the motion-reduce: classes turn off the lift and the shrink for people who turned off animations on their computer.
// they still see the color changes below.
// the disabled classes fade a button that cannot be pressed and stop it from reacting.
const BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 rounded-xl font-display font-semibold transition duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none disabled:pointer-events-none disabled:opacity-50";

// the classes for each look.
// note: every class is written in full on purpose. tailwind finds classes by reading the files,
// so a class name built from pieces (like "bg-" + color) would be missing from the final css.
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  // the gradient with its soft violet glow stays the same on hover: no extra glow.
  // hover:brightness-110 makes the gradient 10% brighter, and active:brightness-95 makes it 5% darker while pressed.
  primary:
    "bg-linear-to-r from-primary-strong to-electric text-white shadow-glow hover:brightness-110 active:brightness-95",
  // the border turns violet on hover, and the background gets a little darker while pressed.
  outline:
    "border border-line bg-surface/60 text-foreground hover:border-primary hover:bg-surface active:bg-surface-raised",
  // a soft background shows on hover, and a slightly stronger one while pressed.
  ghost:
    "text-muted hover:bg-surface hover:text-foreground active:bg-surface-raised",
  // a filled red with dark text, so the words stay easy to read.
  danger: "bg-danger text-background hover:brightness-110 active:brightness-95",
};

// the classes for each size: the height, the side padding, and the text size.
const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-sm",
};

/**
 * returns the tailwind classes for a button, so every button in the app looks and feels the same.
 * example: className={buttonStyles({ variant: "outline", size: "sm" })}
 */
export function buttonStyles({
  variant = "primary",
  size = "md",
}: ButtonStyleOptions = {}): string {
  // joins the shared classes, the look classes, and the size classes into one string, with spaces between them.
  return [BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size]].join(" ");
}

/**
 * the same buttons with less round corners. the group page uses them, with a colored icon before the words.
 * the "!" makes this class win over the round corners of the shared classes.
 */
export function flatButtonStyles(options: ButtonStyleOptions = {}): string {
  return `${buttonStyles(options)} rounded-md!`;
}
