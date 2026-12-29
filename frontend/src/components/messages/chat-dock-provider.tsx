// "use client" must be the very first line. this part keeps state and listens to the browser.
"use client";

// useState remembers a value between draws. "ReactNode" is the type of anything react can draw.
import { type ReactNode, useState } from "react";
// borrows the current address.
import { usePathname, useRouter } from "next/navigation";
// borrows the logged-in person.
import { useAuth } from "@/hooks/use-auth";
// borrows the live chat list.
import { useInbox } from "@/hooks/use-inbox";
// borrows the shared box, the chat window, and the list.
import { ChatDockContext } from "@/components/messages/chat-dock-context";
import { ChatDock } from "@/components/messages/chat-dock";
import { MessagesPopup } from "@/components/messages/messages-popup";
// borrows the two popups of the row menu.
import { LeaveDialog } from "@/components/messages/leave-dialog";
import { ReportDialog } from "@/components/reports/report-dialog";
import { GROUP_LEFT_EVENT, INBOX_CHANGED_EVENT } from "@/lib/inbox";
import type { ChatTarget } from "@/types/inbox";

/**
 * holds the chat list and the chat window opened from it. it sits above the pages,
 * so an open chat stays on screen while the person moves between pages.
 */
export function ChatDockProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  // safety: only a logged-in student has group chats.
  const userId = status === "logged-in" && user !== null && user.role !== "admin" ? user.id : null;

  // the address on which the list was opened, or null while it is closed.
  const [listPath, setListPath] = useState<string | null>(null);
  // the chat opened from the list, with its owner.
  const [dock, setDock] = useState<{ userId: number; groupId: number } | null>(null);

  // the popup opened from a row menu, or null.
  const [dialog, setDialog] = useState<{ userId: number; kind: "report" | "leave"; item: ChatTarget } | null>(null);

  // moving to another page closes the list. react allows this kind of update while drawing.
  if (listPath !== null && listPath !== pathname) setListPath(null);
  // safety: a logout forgets the open chat, so the next person never sees it.
  if (dock !== null && dock.userId !== userId) setDock(null);

  const isListOpen = userId !== null && listPath === pathname;
  if (dialog !== null && dialog.userId !== userId) setDialog(null);
  const inbox = useInbox(userId, isListOpen);
  const dockGroupId = dock !== null && dock.userId === userId ? dock.groupId : null;

  return (
    <ChatDockContext.Provider
      value={{
        isListOpen,
        unread: inbox.unread,
        dockGroupId,
        toggleList: () => setListPath(isListOpen ? null : pathname),
        closeChat: () => setDock(null),
        askReport: (item) => {
          if (userId !== null) setDialog({ userId, kind: "report", item });
        },
        askLeave: (item) => {
          if (userId !== null) setDialog({ userId, kind: "leave", item });
        },
      }}
    >
      {children}
      {/* the chat window. "key" starts a fresh window when another group is picked. */}
      {userId !== null && dockGroupId !== null && (
        <ChatDock key={dockGroupId} groupId={dockGroupId} onClose={() => setDock(null)} />
      )}
      {/* the list is drawn after the window and above it. */}
      {isListOpen && (
        <MessagesPopup
          userId={userId}
          inbox={inbox}
          onView={(groupId) => {
            setListPath(null);
            // on a phone the chat window covers the whole screen, so it is closed.
            if (window.matchMedia("(max-width: 639px)").matches) setDock(null);
            router.push(`/groups/${groupId}`);
          }}
          onReport={(item) => {
            setListPath(null);
            setDialog({ userId, kind: "report", item });
          }}
          onLeave={(item) => {
            setListPath(null);
            setDialog({ userId, kind: "leave", item });
          }}
          onClose={() => setListPath(null)}
          // picking a chat closes the list and switches the window to that group.
          onPick={(groupId) => {
            setListPath(null);
            setDock({ userId, groupId });
          }}
        />
      )}
      {dialog?.kind === "report" && (
        <ReportDialog targetType="group" targetId={dialog.item.group_id} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "leave" && (
        <LeaveDialog
          item={dialog.item}
          onClose={() => setDialog(null)}
          onLeft={() => {
            const groupId = dialog.item.group_id;
            setDialog(null);
            if (dockGroupId === groupId) setDock(null);
            // tells the list, and a group page that is open behind.
            window.dispatchEvent(new Event(INBOX_CHANGED_EVENT));
            window.dispatchEvent(new CustomEvent(GROUP_LEFT_EVENT, { detail: groupId }));
          }}
        />
      )}
    </ChatDockContext.Provider>
  );
}
