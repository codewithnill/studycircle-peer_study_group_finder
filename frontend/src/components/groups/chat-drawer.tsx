// "use client" must be the very first line. this part runs in the browser and listens to the keyboard.
"use client";

// useEffect runs code after a draw. useRef holds the close button.
import { useEffect, useRef } from "react";
// borrows the chat itself.
import { ChatPanel } from "@/components/groups/chat-panel";
// borrows the color of a round picture, so a group has the same color here and in the chat list.
import { avatarColor } from "@/lib/avatar";
// borrows the helper that makes two letters from a name.
import { getInitials } from "@/lib/initials";
// borrows the type that says why the chat closed.
import type { ChatLostReason } from "@/hooks/use-group-chat";
// borrows the shape of a group.
import type { GroupDetails } from "@/types/group";

// what the window needs: the group, and what to do on close or on lost access.
type ChatDrawerProps = {
  group: GroupDetails;
  onClose: () => void;
  onLost: (reason: ChatLostReason) => void;
};

/**
 * the chat window at the bottom right of the screen. on a phone it covers the whole screen.
 * on a computer the page stays usable behind it.
 */
export function ChatDrawer({ group, onClose, onLost }: ChatDrawerProps) {
  // holds the close button, so the focus can be moved to it.
  const closeRef = useRef<HTMLButtonElement>(null);

  // moves the keyboard focus into the window when it opens, so keyboard users start inside it.
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  return (
    // "aside" is a side area of a page. "h-dvh" is the height of the visible screen.
    // the "sm:" classes turn the full screen into a small window from 640px.
    // "max-h" keeps the window inside a short screen.
    <aside
      aria-label="Group chat"
      // the escape key closes the window, while the focus is inside it.
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
      className="fixed right-0 bottom-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-surface sm:right-5 sm:bottom-5 sm:h-136 sm:max-h-[calc(100dvh-6rem)] sm:w-96 sm:rounded-2xl sm:border sm:border-primary/70 sm:shadow-glow"
    >
      {/* the top bar: two letters of the group, the group name, and the close button. */}
      <div className="flex items-center gap-3 border-b border-line bg-linear-to-r from-primary-strong/30 to-electric/15 px-4 py-3">
        {/* decoration only, because the name is written next to it. */}
        <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br font-display text-xs font-bold text-white ${avatarColor(group.id)}`}>
          {getInitials(group.title)}
        </span>
        {/* "flex-1" takes the free width, so the close button stays at the right end. */}
        <div className="min-w-0 flex-1">
          {/* "truncate" cuts a long title with "...". */}
          <h2 className="truncate font-display text-base font-semibold">{group.title}</h2>
          <p className="text-xs text-muted">
            Group chat · {group.member_count} {group.member_count === 1 ? "member" : "members"}
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="rounded-lg px-3 py-1.5 text-lg text-muted transition hover:bg-surface hover:text-foreground"
        >
          ✕
        </button>
      </div>

      {/* the messages and the message box. */}
      <ChatPanel group={group} onLost={onLost} />
    </aside>
  );
}