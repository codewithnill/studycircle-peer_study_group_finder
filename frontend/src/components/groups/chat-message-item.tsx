// "use client" must be the very first line. this part runs in the browser and reacts to clicks.
"use client";

// useState remembers whether the "delete?" question is open.
import { useState } from "react";
// borrows the "report" button and its popup.
import { ReportButton } from "@/components/reports/report-button";
// borrows the shape of one message.
import type { ChatMessage } from "@/types/chat";

// writes the time in bangladesh time, for example "22 Dec, 9:14 pm". built once and reused.
const TIME_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

// the look of the small text buttons under a message.
const SMALL_BUTTON = "rounded-md px-2 py-1 text-xs font-semibold transition hover:bg-surface-raised";

type ChatMessageItemProps = {
  message: ChatMessage;
  isOwn: boolean;
  canDelete: boolean;
  onDelete: (id: string) => Promise<void>;
};

/**
 * one message bubble. own messages sit on the right, other people's on the left.
 * safety: the name and the text are shown as plain text, so nothing in them can run as code.
 */
export function ChatMessageItem({ message, isOwn, canDelete, onDelete }: ChatMessageItemProps) {
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // sends the delete, after the person said yes.
  async function confirmDelete() {
    setIsDeleting(true);
    await onDelete(message.id);
    // when the delete worked, this bubble is already gone and these lines change nothing.
    setIsDeleting(false);
    setIsAsking(false);
  }

  return (
    <li className={`flex flex-col gap-1 ${isOwn ? "items-end" : "items-start"}`}>
      <p className="text-xs text-muted">
        <span className="font-semibold text-foreground">{isOwn ? "You" : message.author.name}</span>
        {" · "}
        <time dateTime={message.created_at}>{TIME_FORMAT.format(new Date(message.created_at))}</time>
      </p>

      {/* whitespace-pre-wrap keeps the line breaks. wrap-anywhere cuts a very long link. */}
      <p
        className={`max-w-[85%] rounded-2xl border px-4 py-2 text-sm whitespace-pre-wrap wrap-anywhere sm:max-w-[70%] ${
          isOwn ? "rounded-tr-md border-primary/40 bg-primary/15" : "rounded-tl-md border-line bg-surface-raised"
        }`}
      >
        {message.body}
      </p>

      {/* draws nothing under an own message. */}
      <ReportButton targetType="message" targetId={message.id} ownerId={message.author.id}
        ariaLabel={`Report the message of ${message.author.name}`} className={`${SMALL_BUTTON} text-muted`} />

      {canDelete &&
        (isAsking ? (
          <div className="flex flex-wrap items-center gap-1 text-xs">
            <span className="text-muted">Delete this message?</span>
            <button type="button" onClick={confirmDelete} disabled={isDeleting} className={`${SMALL_BUTTON} text-danger`}>
              {isDeleting ? "Deleting..." : "Yes, delete"}
            </button>
            <button
              type="button"
              onClick={() => setIsAsking(false)}
              disabled={isDeleting}
              className={`${SMALL_BUTTON} text-muted`}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setIsAsking(true)} className={`${SMALL_BUTTON} text-muted`}>
            Delete
          </button>
        ))}
    </li>
  );
}
