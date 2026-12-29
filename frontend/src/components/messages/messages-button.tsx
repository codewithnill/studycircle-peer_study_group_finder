// "use client" must be the very first line. this button runs in the browser.
"use client";

// borrows the message drawing.
import { MessagesIcon } from "@/components/ui/icons";
// borrows the shared chat values.
import { useChatDock } from "@/components/messages/chat-dock-context";

/**
 * the message button of the header, with the unread number. it opens and closes the chat list.
 */
export function MessagesButton({ onClick }: { onClick?: () => void }) {
  const { unread, isListOpen, toggleList } = useChatDock();

  return (
    <button
      type="button"
      // lets the list know that this click is not an "outside" click.
      data-messages-button
      onClick={() => {
        onClick?.();
        toggleList();
      }}
      // the words for screen readers, because the button holds only a drawing.
      aria-label={unread > 0 ? `Messages, ${unread} unread` : "Messages"}
      aria-expanded={isListOpen}
      // "group" lets the drawing and the label inside react when the mouse is over the button.
      className={`group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[7px] border transition ${
        isListOpen
          ? "border-transparent bg-linear-to-br from-primary-strong to-electric text-white shadow-lg shadow-primary/40"
          : "border-line bg-surface text-muted hover:border-primary hover:bg-primary/15 hover:text-foreground"
      }`}
    >
      {/* people who turned animations off see the drawing stand still. */}
      <span className="flex group-hover:animate-[message-pop_0.8s_ease-in-out] motion-reduce:animate-none!">
        <MessagesIcon />
      </span>
      {/* the small label under the button, the same look as the one of the bell. */}
      {!isListOpen && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-full mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-surface-raised px-2.5 py-1 text-xs font-medium text-foreground group-hover:block group-focus-visible:block"
        >
          Messages
        </span>
      )}
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-2 -top-2 min-w-5 rounded-full bg-danger px-1.5 text-center text-[11px] font-bold leading-5 text-background"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
}
