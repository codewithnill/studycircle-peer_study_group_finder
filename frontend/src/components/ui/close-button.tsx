// borrows the shared drawn cross.
import { CloseIcon } from "@/components/ui/icons";

// the values the close button needs.
type CloseButtonProps = {
  // runs when the button is pressed.
  onClick: () => void;
  // what a screen reader (a tool that reads the page aloud) says for this button.
  label?: string;
  // true while something is being sent, so the popup cannot be closed halfway.
  disabled?: boolean;
  // extra classes that place the button, for example in the top corner.
  className?: string;
  // lets a popup move the keyboard focus to this button.
  ref?: React.Ref<HTMLButtonElement>;
};

/**
 * the small button with a gray cross that closes a popup or a drawer.
 * it has no border. the cross only turns brighter while the mouse is over it.
 * every popup uses this one, so they all look the same.
 */
export function CloseButton({ onClick, label = "Close", disabled, className = "", ref }: CloseButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={disabled}
      // the cross is only a drawing, so these words name the button.
      aria-label={label}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition hover:text-foreground disabled:opacity-50 ${className}`}
    >
      <CloseIcon className="h-4 w-4" />
    </button>
  );
}
