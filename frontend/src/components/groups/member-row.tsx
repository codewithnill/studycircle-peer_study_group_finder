// "use client" must be the very first line. this row has buttons that run in the browser.
"use client";

// borrows the shared button look, the "are you sure?" box, and the three dots picture.
// borrows the name that opens a profile and shows a small card on hover.
import { StudentNameWithCard } from "@/components/admin/user-hover-card";
import { flatButtonStyles } from "@/components/ui/button-styles";
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the three dots picture and the pictures of the two actions.
import { DotsIcon, PersonRemoveIcon, PersonUpIcon } from "@/components/ui/icons";
// borrows the circle of a person: the photo, or colored letters.
import { PersonAvatar } from "@/components/profile/person-avatar";
// borrows the shape of one member. "import type" loads no running code.
import type { GroupMember } from "@/types/group";

// the two things a leader can do to a member.
export type MemberAction = "remove" | "handover";

// the props of one row.
type MemberRowProps = {
  member: GroupMember;
  // true when the leader may act on this person.
  canManage: boolean;
  // true while the two action buttons of this row are showing.
  isOpen: boolean;
  // the action that waits for "are you sure?", or null.
  asking: MemberAction | null;
  isBusy: boolean;
  onToggle: () => void;
  onAsk: (action: MemberAction) => void;
  onCancel: () => void;
  onConfirm: (action: MemberAction) => void;
};

/**
 * one person in the members list, with the leader's controls under the name.
 * safety: the name comes from another person. react shows it as plain text, so it never runs as code.
 */
export function MemberRow({
  member,
  canManage,
  isOpen,
  asking,
  isBusy,
  onToggle,
  onAsk,
  onCancel,
  onConfirm,
}: MemberRowProps) {
  // joins the department and the year, and leaves out whichever is missing.
  const details = [member.department, member.academic_year ? `Year ${member.academic_year}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex items-center gap-3">
        {/* the avatar. it is only decoration, because the full name is written next to it. */}
        <PersonAvatar userId={member.user_id} name={member.name} className="h-10 w-10" />
        {/* "min-w-0" lets a long name wrap, in place of pushing the row wider. */}
        <div className="min-w-0 flex-1">
          {/* the name opens the public profile of the member, and shows a small card on hover.
              nothing else happens on a click, so "onClick" is empty. */}
          <p className="text-sm font-semibold wrap-break-word">
            <StudentNameWithCard id={member.user_id} name={member.name} className="transition hover:text-accent" onClick={() => {}} />
          </p>
          {details && <p className="text-xs wrap-break-word text-muted">{details}</p>}
        </div>
        {member.role === "leader" && (
          <span className="shrink-0 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
            Leader
          </span>
        )}
        {/* the three dots open the actions of this row. */}
        {canManage && (
          <button
            type="button"
            onClick={onToggle}
            disabled={isBusy}
            aria-expanded={isOpen}
            aria-label={`Actions for ${member.name}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-muted transition hover:border-primary hover:text-foreground aria-expanded:border-primary aria-expanded:text-foreground disabled:opacity-50"
          >
            <DotsIcon />
          </button>
        )}
      </div>

      {/* the two actions. they give way to the question after a press. */}
      {canManage && isOpen && asking === null && (
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => onAsk("handover")} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            {/* the picture comes before the words, so the button can be found at a glance. */}
            <PersonUpIcon className="h-4 w-4 text-primary" />
            Make leader
          </button>
          <button type="button" onClick={() => onAsk("remove")} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            <PersonRemoveIcon className="h-4 w-4 text-danger" />
            Remove
          </button>
        </div>
      )}

      {canManage && asking === "handover" && (
        <ConfirmBox
          question={`Make ${member.name} the leader?`}
          // handing over removes nothing, so the box is violet.
          tone="primary"
          detail="This happens at once. You stay in the group as a member."
          cancelLabel="Cancel"
          confirmLabel="Yes, make leader"
          busyLabel="Changing..."
          isBusy={isBusy}
          onCancel={onCancel}
          onConfirm={() => onConfirm("handover")}
        />
      )}

      {canManage && asking === "remove" && (
        <ConfirmBox
          question={`Remove ${member.name} from the group?`}
          detail="This person loses access at once. To come back, a new join request is needed."
          cancelLabel="Keep member"
          confirmLabel="Yes, remove"
          busyLabel="Removing..."
          isBusy={isBusy}
          onCancel={onCancel}
          onConfirm={() => onConfirm("remove")}
        />
      )}
    </li>
  );
}
