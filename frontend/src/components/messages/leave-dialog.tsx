// "use client" must be the very first line. this part runs in the browser.
"use client";

// useState remembers the progress.
import { useState } from "react";
// borrows the shared popup.
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
// borrows the words of a failure.
import { getErrorMessage } from "@/lib/api-error";
// borrows the request that leaves a group.
import { leaveGroup } from "@/lib/members";
// borrows the shape of one chat row.
import type { ChatTarget } from "@/types/inbox";

/**
 * asks "are you sure?" before a group is left from the chat list.
 */
export function LeaveDialog({ item, onClose, onLeft }: { item: ChatTarget; onClose: () => void; onLeft: () => void }) {
  const [isLeaving, setIsLeaving] = useState(false);
  const [error, setError] = useState("");

  async function handleLeave() {
    setIsLeaving(true);
    setError("");
    try {
      await leaveGroup(item.group_id);
      onLeft();
    } catch (failure) {
      setError(getErrorMessage(failure));
      setIsLeaving(false);
    }
  }

  return (
    <ConfirmDialog
      title={`Leave ${item.title}?`}
      detail={
        item.my_role === "leader"
          ? "Leadership passes to the member who joined first. A group with no other member is archived."
          : "The chat, posts, and files of this group will be closed for you."
      }
      confirmLabel="Leave group"
      busyLabel="Leaving..."
      isBusy={isLeaving}
      error={error}
      onCancel={onClose}
      onConfirm={() => void handleLeave()}
    />
  );
}
