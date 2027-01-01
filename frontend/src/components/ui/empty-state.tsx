// borrows the type of "anything react can draw", for the drawing of a button.
import type { ReactNode } from "react";
// borrows the Link component from next.js, for a button that opens another page.
import Link from "next/link";
// borrows the shared button classes, so this button matches every other button in the app.
import { buttonStyles, flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { BackIcon, CloseIcon } from "@/components/ui/icons";

// the optional button of the empty state. it comes in two kinds:
// 1. a link that opens a page (href), for example "Create your own group",
// 2. a button that runs an action (onClick), for example "Clear filters".
// the "|" means "one or the other". typescript then refuses an action with both href and onClick.
type EmptyStateAction =
  // "isBack" puts the back arrow before the words.
  | { label: string; href: string; onClick?: never; isClear?: never; isBack?: boolean; icon?: ReactNode }
  // "isClear" gives the quiet look of every "clear filters" button.
  | { label: string; onClick: () => void; href?: never; isClear?: boolean; isBack?: never; icon?: ReactNode };

// the props this component accepts.
type EmptyStateProps = {
  // the short title, for example "No groups found".
  title: string;
  // an optional line that says what to do next.
  message?: string;
  // the optional button. without it, no button shows.
  action?: EmptyStateAction;
  // an optional second link, shown beside the first button in the quieter outline look.
  secondaryAction?: { label: string; href: string; icon?: ReactNode };
  // true when the card is the whole page, so its title is the main heading.
  isPageTitle?: boolean;
};

/**
 * the shared empty state: shown when a list has nothing in it, for example a search with no results.
 * it always tells the person what to do next, so an empty page never feels like a dead end.
 * note: an onClick action works only when the parent is a client component,
 * because a function cannot travel from the server to the browser. a link (href) works everywhere.
 */
export function EmptyState({ title, message, action, secondaryAction, isPageTitle = false }: EmptyStateProps) {
  // "h1" is the main heading of a page. "h2" is the heading of a part of a page.
  const Heading = isPageTitle ? "h1" : "h2";

  return (
    // the card: the same shape as the loading and error cards, so a page can switch between them without jumping.
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-line bg-surface/70 px-4 py-12 text-center">
      {/* the icon: a soft violet ring with a small cyan dot in the middle, a quiet echo of the logo.
          aria-hidden, because it is only decoration. */}
      <div
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-primary/60 bg-primary/10"
      >
        <span className="h-2 w-2 rounded-full bg-accent" />
      </div>

      {/* the texts in one small group, so the title and the message sit close together. */}
      <div className="flex flex-col gap-1.5">
        {/* usually h2, because the page itself already has the main h1 title. */}
        <Heading className="font-display text-lg font-semibold text-foreground">{title}</Heading>
        {/* the message shows only when one is given. max-w-md keeps long lines short enough to read easily. */}
        {message && <p className="mx-auto max-w-md text-sm text-muted">{message}</p>}
      </div>

      {/* the buttons sit side by side, and move onto two lines on a narrow phone. */}
      {(action || secondaryAction) && (
        <div className="flex flex-wrap justify-center gap-3">
          {/* the button: a link when "href" is given, a real button when "onClick" is given, nothing when there is no action.
              it uses the primary gradient look, because moving forward is the main action here. */}
          {action?.href !== undefined && (
            <Link href={action.href} className={buttonStyles({ variant: "primary" })}>
              {action.isBack && <BackIcon className="h-4 w-4" />}
              {action.icon}
              {action.label}
            </Link>
          )}
          {action?.onClick !== undefined && (
            // type="button" stops the button from acting like a form submit button.
            <button
              type="button"
              onClick={action.onClick}
              className={action.isClear ? flatButtonStyles({ variant: "outline", size: "sm" }) : buttonStyles({ variant: "primary" })}
            >
              {action.isClear && <CloseIcon className="h-4 w-4 text-danger" />}
              {action.icon}
              {action.label}
            </button>
          )}
          {/* the second button, for a second way forward, for example "Create a group". */}
          {secondaryAction && (
            <Link href={secondaryAction.href} className={buttonStyles({ variant: "outline" })}>
              {secondaryAction.icon}
              {secondaryAction.label}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}