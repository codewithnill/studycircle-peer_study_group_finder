// borrows react's list of the settings a normal "input" accepts. "import type" loads no running code.
import type { ComponentProps } from "react";

// every input setting is allowed, except the two this piece decides by itself.
// "small" is one extra setting: a smaller box with slight corners and no glow, for a single line of text.
type TickBoxProps = Omit<ComponentProps<"input">, "type" | "className"> & { small?: boolean };

/**
 * the app's tick box: violet when ticked, with a tick that draws itself.
 * it is a real checkbox underneath, so the keyboard and screen readers work as usual.
 */
export function TickBox({ small = false, ...props }: TickBoxProps) {
  // the classes that differ between the two sizes. small is 18px, normal is 24px.
  const size = small ? "h-4.5 w-4.5" : "h-6 w-6";
  const shape = small ? "rounded-sm border-[1.5px]" : "rounded-md border-2 checked:shadow-glow";
  const tickSize = small ? "h-3 w-3" : "h-4 w-4";

  return (
    // "relative" lets the tick sit on top of the box.
    <span className={`relative flex shrink-0 ${size}`}>
      {/* "{...props}" passes on "checked", "onChange" and the rest.
          "appearance-none" removes the browser's own look. "peer" lets the tick react to this box. */}
      <input
        {...props}
        type="checkbox"
        className={`peer cursor-pointer appearance-none border-muted/60 transition duration-200 checked:border-transparent checked:bg-linear-to-br checked:from-primary checked:to-electric disabled:cursor-default disabled:opacity-60 ${size} ${shape}`}
      />
      {/* the tick is one line that draws itself: its dash starts pushed out of sight and slides in. */}
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" className={`pointer-events-none absolute inset-0 m-auto text-white opacity-0 peer-checked:opacity-100 peer-checked:[&>path]:[stroke-dashoffset:0] ${tickSize}`}>
        <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="transition-[stroke-dashoffset] duration-300 [stroke-dasharray:1] [stroke-dashoffset:1] motion-reduce:transition-none" />
      </svg>
    </span>
  );
}
