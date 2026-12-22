// "use client" must be the very first line. the chat runs fully in the browser.
"use client";

// useLayoutEffect runs before the screen is painted, so scrolling does not "jump" visibly.
// useRef holds the scroll box. useState holds the delete error.
import { useLayoutEffect, useRef, useState } from "react";
// borrows the message bubble and the message box.
import { ChatComposer } from "@/components/groups/chat-composer";
import { ChatMessageItem } from "@/components/groups/chat-message-item";
// borrows the shared states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the logged-in person, to know which messages are their own.
import { useAuth } from "@/hooks/use-auth";
// borrows the chat logic.
import { useGroupChat, type ChatLostReason } from "@/hooks/use-group-chat";
// borrows the shape of a group.
import type { GroupDetails } from "@/types/group";

// how close to an edge (in pixels) still counts as "at the edge".
const EDGE_PX = 80;

type ChatPanelProps = {
  group: GroupDetails;
  onLost: (reason: ChatLostReason) => void;
};

/**
 * the messages and the message box of a group's chat. newest messages are at the bottom.
 * scrolling to the top loads older ones.
 */
export function ChatPanel({ group, onLost }: ChatPanelProps) {
  const { user } = useAuth();
  const chat = useGroupChat(group.id, onLost);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const boxRef = useRef<HTMLDivElement>(null);
  // true while the reader is at the bottom. then new messages scroll into view.
  const stickRef = useRef(true);
  // the distance from the bottom before older messages were added.
  const fromBottomRef = useRef<number | null>(null);

  const isArchived = group.status === "archived" || chat.isArchived;

  // after the list changes: stay at the bottom, or stay on the same message.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    if (fromBottomRef.current !== null && !chat.isLoadingOlder) {
      box.scrollTop = box.scrollHeight - fromBottomRef.current;
      fromBottomRef.current = null;
    } else if (stickRef.current) {
      box.scrollTop = box.scrollHeight;
    }
  }, [chat.messages, chat.isLoadingOlder]);

  function loadOlder() {
    const box = boxRef.current;
    if (!box || !chat.hasOlder || chat.isLoadingOlder) return;
    fromBottomRef.current = box.scrollHeight - box.scrollTop;
    void chat.loadOlder();
  }

  function handleScroll() {
    const box = boxRef.current;
    if (!box) return;
    stickRef.current = box.scrollHeight - box.scrollTop - box.clientHeight < EDGE_PX;
    // after a failed load, only the button tries again, so scrolling does not repeat the error.
    if (box.scrollTop < EDGE_PX && !chat.olderError) loadOlder();
  }

  async function handleSend(body: string) {
    const problem = await chat.sendMessage(body);
    // after an own message, the view goes to the bottom.
    if (problem === null) stickRef.current = true;
    return problem;
  }

  async function handleDelete(id: string) {
    setDeleteError(null);
    setDeleteError(await chat.deleteMessage(id));
  }

  // "min-h-0" lets the message box shrink and scroll inside the side panel.
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* the connection line. it shows only while the live link is not ready. */}
      {chat.connection !== "online" && (
        <p role="status" className="border-b border-line bg-accent/10 px-4 py-2 text-center text-xs font-semibold text-accent">
          {chat.connection === "connecting" ? "Connecting..." : "Reconnecting..."}
        </p>
      )}

      {/* the scroll box. it takes all the height that is left. */}
      <div
        ref={boxRef}
        onScroll={handleScroll}
        tabIndex={0}
        role="log"
        aria-label="Messages"
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-3 [overflow-anchor:none] sm:p-4"
      >
        {!chat.isLoaded ? (
          chat.loadError ? (
            <ErrorState title="Could not load the chat" message={chat.loadError} onRetry={() => void chat.retryLoad()} />
          ) : (
            <LoadingState label="Loading messages..." />
          )
        ) : chat.messages.length === 0 && !chat.hasOlder ? (
          <EmptyState
            title="No messages yet"
            message={isArchived ? "Nothing was written in this group." : "Say hello to your study group."}
          />
        ) : (
          // "mt-auto" pushes a short chat down to the bottom.
          <div className="mt-auto flex flex-col gap-4">
            {chat.hasOlder && (
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={loadOlder}
                  disabled={chat.isLoadingOlder}
                  className="rounded-lg px-3 py-1 text-xs font-semibold text-accent hover:bg-surface-raised"
                >
                  {chat.isLoadingOlder ? "Loading..." : "Load older messages"}
                </button>
                {chat.olderError && (
                  <p role="alert" className="text-xs text-danger">
                    {chat.olderError}
                  </p>
                )}
              </div>
            )}
            <ul className="flex flex-col gap-4">
              {chat.messages.map((message) => {
                const isOwn = message.author.id === user?.id;
                return (
                  <ChatMessageItem
                    key={message.id}
                    message={message}
                    isOwn={isOwn}
                    // safety: this only shows the button. the server checks every delete.
                    canDelete={!isArchived && (isOwn || group.my_role === "leader")}
                    onDelete={handleDelete}
                  />
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {deleteError && (
        <p role="alert" className="border-t border-line px-4 py-2 text-xs text-danger">
          {deleteError}
        </p>
      )}

      {isArchived ? (
        <p className="border-t border-line p-4 text-center text-sm text-muted">
          This group is archived. The old messages can be read, but no new ones can be sent.
        </p>
      ) : (
        <ChatComposer onSend={handleSend} />
      )}
    </div>
  );
}
