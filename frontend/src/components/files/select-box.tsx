// borrows the shape of the settings of an input box, only for the type check.
import type { InputHTMLAttributes, Ref } from "react";

// the props: everything a normal checkbox takes, and an optional link to the element.
type SelectBoxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> & {
  ref?: Ref<HTMLInputElement>;
};

/**
 * a real checkbox with the look of the design system, so the keyboard and screen readers work as usual.
 */
export function SelectBox(props: SelectBoxProps) {
  return (
    // "grid" with one cell lets the drawing sit exactly on top of the box.
    <span className="grid h-6 w-6 shrink-0 place-items-center">
      <input
        {...props}
        type="checkbox"
        // "appearance-none" removes the browser's own look. "peer" lets the drawing react to this box.
        className="peer col-start-1 row-start-1 h-6 w-6 cursor-pointer appearance-none rounded-md border-2 border-muted/60 transition checked:border-transparent checked:bg-linear-to-br checked:from-primary checked:to-electric checked:shadow-glow indeterminate:border-transparent indeterminate:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-50"
      />
      {/* the tick. it shows only when the box is ticked. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none col-start-1 row-start-1 h-4 w-4 text-white opacity-0 peer-checked:opacity-100"
      >
        <path d="m5 12 5 5 9-10" />
      </svg>
      {/* the short line. it shows when only some files are ticked. */}
      <span
        aria-hidden="true"
        className="pointer-events-none col-start-1 row-start-1 h-0.5 w-3 rounded-full bg-white opacity-0 peer-indeterminate:opacity-100"
      />
    </span>
  );
}
