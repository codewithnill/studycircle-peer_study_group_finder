// "use client" must be the very first line. this menu reacts to clicks, so it runs in the browser.
"use client";

// borrows the drawings of the choices.
import { FlagIcon, PencilIcon, PinIcon, TrashIcon } from "@/components/ui/icons";
// borrows the one three dots menu of the app, so it looks the same as in the chats.
import { RowMenu, type RowMenuItem } from "@/components/ui/row-menu";

// the props: a missing action (undefined) means this person may not do it.
type PostMenuProps = {
  isPinned: boolean;
  onTogglePin?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onReport?: () => void;
};

/**
 * the three dots menu of one post, with "pin", "edit", "report", and "delete".
 */
export function PostMenu({ isPinned, onTogglePin, onEdit, onDelete, onReport }: PostMenuProps) {
  // the list of choices starts empty. only allowed actions are added.
  const items: RowMenuItem[] = [];
  if (onTogglePin) items.push({ label: isPinned ? "Unpin post" : "Pin post", Icon: PinIcon, onSelect: onTogglePin });
  if (onEdit) items.push({ label: "Edit post", Icon: PencilIcon, onSelect: onEdit });
  if (onReport) items.push({ label: "Report post", Icon: FlagIcon, onSelect: onReport });
  // the removing choice comes last, in red, under a line.
  if (onDelete) items.push({ label: "Delete post", Icon: TrashIcon, isDanger: true, onSelect: onDelete });

  // "shrink-0" keeps the button round when the name beside it is long.
  return <RowMenu label="Post actions" items={items} className="shrink-0" />;
}
