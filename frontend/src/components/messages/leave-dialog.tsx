// "use client" must be the very first line. this part runs in the browser.
"use client";

// useLayoutEffect opens the popup before it is painted. useRef holds it. useState remembers the progress.
import { useLayoutEffect, useRef, useState } from "react";
// borrows the shared "are you sure?" box.
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the words of a failure.
import { getErrorMessage } from "@/lib/api-error";
// borrows the request that leaves a group.
import { leaveGroup } from "@/lib/members";
// borrows the shape of one chat row.
import type { InboxItem } from "@/types/inbox";

/**
 * asks "are you sure?" before a group is left from the chat list.
 * "dialog" is the html popup. the browser keeps the keyboard inside it.
 */
export function LeaveDialog({ item, onClose, onLeft }: { item: InboxItem; onClose: () => void; onLeft: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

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
    <dialog
      ref={dialogRef}
      aria-label={`Leave ${item.title}`}
      // the escape key.
      onCancel={(event) => {
        event.preventDefault();
        if (!isLeaving) onClose();
      }}
      className="m-auto w-[calc(100%-1.5rem)] max-w-md rounded-2xl border border-danger/50 bg-surface p-4 text-foreground backdrop:bg-black/70"
    >
      <ConfirmBox
        tone="danger"
        question={`Leave ${item.title}?`}
        detail={
          item.my_role === "leader"
            ? "Leadership passes to the member who joined first. A group with no other member is archived."
            : "The chat, posts, and files of this group will be closed for you."
        }
        cancelLabel="Stay"
        confirmLabel="Leave group"
        busyLabel="Leaving..."
        isBusy={isLeaving}
        onCancel={onClose}
        onConfirm={handleLeave}
      />
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </dialog>
  );
}
