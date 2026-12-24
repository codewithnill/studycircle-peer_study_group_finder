// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";

// the props of one row of choices. "Value" is the list of allowed words, for example "all" or "online".
type FilterChipsProps<Value extends string> = {
  // the name of the filter, for example "Mode".
  label: string;
  // the choices: the word used in code, and the words shown to the person.
  options: readonly { value: Value; label: string }[];
  // the choice that is on now.
  value: Value;
  // runs when another choice is pressed.
  onChange: (value: Value) => void;
};

/**
 * one filter as a row of small buttons. every choice is visible, so one tap is enough.
 */
export function FilterChips<Value extends string>({ label, options, value, onChange }: FilterChipsProps<Value>) {
  return (
    // "role=group" with a label tells screen readers that these buttons belong together.
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold tracking-wider text-muted uppercase">{label}</span>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          // "aria-pressed" says which choice is on, so color is not the only sign.
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
            option.value === value
              ? "border-accent/40 bg-accent/10 text-accent"
              : "border-line bg-surface/60 text-muted hover:border-primary hover:text-foreground"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/**
 * the button that turns all filters off. it has a small cross, so it is easy to spot.
 */
export function ClearFiltersButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`${buttonStyles({ variant: "ghost", size: "sm" })} gap-2 self-start`}>
      {/* "aria-hidden" hides the cross from screen readers, because the words already say what the button does. */}
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="h-4 w-4">
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9l6 6M15 9l-6 6" />
      </svg>
      Clear filters
    </button>
  );
}