"use client";

// borrows the shared button look with less round corners.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the drawings of the choices.
import { CheckIcon, CloseIcon, LockIcon, PencilIcon } from "@/components/ui/icons";
// borrows the one dropdown menu of the app, so it looks the same as in the chats.
import { RowMenu, type RowMenuItem } from "@/components/ui/row-menu";

type SessionMenuProps = {
  // a session can be marked as completed only after it starts.
  hasStarted: boolean;
  // false after the end time, because a finished session should not be moved.
  canEdit: boolean;
  onEdit: () => void;
  onCancelSession: () => void;
  onComplete: () => void;
};

/**
 * the leader's "Manage" button and the list of actions it opens.
 * safety: hiding this from members is only for tidiness. the server checks the leader on every action.
 */
export function SessionMenu({ hasStarted, canEdit, onEdit, onCancelSession, onComplete }: SessionMenuProps) {
  // the list of choices, from top to bottom.
  const items: RowMenuItem[] = [];
  if (canEdit) items.push({ label: "Edit session", Icon: PencilIcon, onSelect: onEdit });
  // a lock is shown until the session starts, and a tick after that.
  items.push({
    label: "Mark as completed",
    Icon: hasStarted ? CheckIcon : LockIcon,
    isDisabled: !hasStarted,
    note: hasStarted ? "Then mark who came" : "Opens after it starts",
    onSelect: onComplete,
  });
  // the risky action comes last, in red, under a line.
  items.push({ label: "Cancel session", Icon: CloseIcon, isDanger: true, onSelect: onCancelSession });

  return (
    // on a phone "ml-auto" keeps the button at the right edge.
    <RowMenu label="Manage session" items={items} className="ml-auto sm:ml-0"
      // the same look as the other buttons of the group page. a violet edge stays while the list is open.
      triggerClassName={`${flatButtonStyles({ variant: "outline", size: "sm" })} aria-expanded:border-primary`}>
      {/* the icon shows two sliders, a common sign for settings. "currentColor" takes the text color. */}
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-primary">
        <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="8" cy="17" r="2" />
      </svg>
      Manage
    </RowMenu>
  );
}
