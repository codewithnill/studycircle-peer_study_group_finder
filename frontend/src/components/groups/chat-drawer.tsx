// "use client" must be the very first line. this part runs in the browser and listens to the keyboard.
"use client";

// useEffect runs code after a draw. useRef holds the close button.
import { useEffect, useRef } from "react";
// borrows the chat itself.
import { ChatPanel } from "@/components/groups/chat-panel";
// borrows the type that says why the chat closed.
import type { ChatLostReason } from "@/hooks/use-group-chat";
// borrows the shape of a group.
import type { GroupDetails } from "@/types/group";

type ChatDrawerProps = {
  group: GroupDetails;
  onClose: () => void;
  onLost: (reason: ChatLostReason) => void;
};

/**
 * the chat panel on the right side of the screen. on a phone it covers the whole screen.
 * on a computer the page stays usable beside it.
 */
export function ChatDrawer({ group, onClose, onLost }: ChatDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  // moves the keyboard focus into the panel when it opens, so keyboard users start inside it.
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  return (
    // "aside" is a side area of a page. "h-dvh" is the height of the visible screen.
    <aside
      aria-label="Group chat"
      // the escape key closes the panel, while the focus is inside it.
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
      className="fixed top-0 right-0 z-50 flex h-dvh w-full flex-col border-l border-line bg-surface shadow-glow sm:w-96"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate font-display text-base font-semibold">{group.title}</h2>
          <p className="text-xs text-muted">Group chat</p>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="rounded-lg px-3 py-1.5 text-lg text-muted transition hover:bg-surface-raised hover:text-foreground"
        >
          ✕
        </button>
      </div>

      <ChatPanel group={group} onLost={onLost} />
    </aside>
  );
}
