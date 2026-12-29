// "use client" must be the very first line. this file keeps state in the browser.
"use client";

// createContext makes a shared box of values. useContext reads it from any part inside.
import { createContext, useContext } from "react";

// borrows the facts of a chat that a popup needs.
import type { ChatTarget } from "@/types/inbox";

// what the header and the group page may ask of the chat list and the chat window.
export type ChatDockValue = {
  isListOpen: boolean;
  unread: number;
  // the group whose chat was opened from the list, or null.
  dockGroupId: number | null;
  toggleList: () => void;
  closeChat: () => void;
  // open the "report" or "leave" popup for one chat.
  askReport: (target: ChatTarget) => void;
  askLeave: (target: ChatTarget) => void;
};

// the values used outside the provider. nothing is open, and the buttons do nothing.
export const ChatDockContext = createContext<ChatDockValue>({
  isListOpen: false,
  unread: 0,
  dockGroupId: null,
  toggleList: () => {},
  closeChat: () => {},
  askReport: () => {},
  askLeave: () => {},
});

/** reads the shared chat values. */
export function useChatDock(): ChatDockValue {
  return useContext(ChatDockContext);
}
