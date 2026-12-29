// borrows the Link component for moving between pages without a full reload.
import Link from "next/link";
// borrows the bell drawing.
import { BellIcon } from "@/components/ui/icons";

// the props: the unread number, whether the page is open, and what to do on a click.
type BellLinkProps = {
  count: number;
  isCurrent: boolean;
  onClick?: () => void;
};

/**
 * the bell in the header. it opens /notifications and shows the unread number in red.
 */
export function BellLink({ count, isCurrent, onClick }: BellLinkProps) {
  return (
    <Link
      href="/notifications"
      onClick={onClick}
      // the words for screen readers, because the link holds only a drawing.
      aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
      aria-current={isCurrent ? "page" : undefined}
      // "group" lets the drawing and the label inside react when the mouse is over the link.
      // quiet on other pages, violet under the mouse, and a violet to blue fill on the notifications page.
      className={`group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[7px] border transition ${
        isCurrent
          ? "border-transparent bg-linear-to-br from-primary-strong to-electric text-white shadow-lg shadow-primary/40"
          : "border-line bg-surface text-muted hover:border-primary hover:bg-primary/15 hover:text-foreground"
      }`}
    >
      {/* "origin-top" makes the bell swing from its top. people who turned animations off see it stand still. */}
      <span className="flex origin-top group-hover:animate-[bell-swing_0.8s_ease-in-out] motion-reduce:animate-none!">
        <BellIcon />
      </span>
      {/* the small label under the bell, shown under the mouse or with the keyboard.
          aria-hidden, because the link already has its own words for screen readers. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-full mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-surface-raised px-2.5 py-1 text-xs font-medium text-foreground group-hover:block group-focus-visible:block"
      >
        Notifications
      </span>
      {/* the red number. a very big number is cut to "99+", so it stays small. */}
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-2 -top-2 min-w-5 rounded-full bg-danger px-1.5 text-center text-[11px] font-bold leading-5 text-background"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
