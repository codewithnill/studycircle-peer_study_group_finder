// "use client" must be the very first line. the chat runs fully in the browser.
"use client";

// useLayoutEffect runs before the screen is painted, so scrolling does not "jump" visibly.
// useRef holds the scroll box. useState holds values such as the delete error.
// useEffect runs code after a draw, and useCallback keeps the same function between draws.
// "Fragment" is an invisible wrapper: it holds the day line and the message together.
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
// borrows the message bubble and the message box.
import { ChatComposer } from "@/components/groups/chat-composer";
import { ChatMessageItem } from "@/components/groups/chat-message-item";
// borrows the shared states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the logged-in person, to know which messages are their own.
import { useAuth } from "@/hooks/use-auth";
// borrows the hook that downloads a private photo.
import { usePhoto } from "@/hooks/use-photo";
// borrows the chat logic.
import { useGroupChat, type ChatLostReason } from "@/hooks/use-group-chat";
// borrows the helpers for the day lines and for grouping bubbles.
import { formatDay, isSameDay, isSameGroup } from "@/lib/chat-time";
// borrows the shape of a group.
import type { GroupDetails } from "@/types/group";

// how close to an edge (in pixels) still counts as "at the edge".
const EDGE_PX = 80;

type ChatPanelProps = {
  group: GroupDetails;
  onLost: (reason: ChatLostReason) => void;
};

// what the photo loader needs: whose photo, and where to report the result.
type PhotoLoaderProps = {
  userId: number;
  onLoad: (userId: number, src: string | null) => void;
};

/**
 * downloads the photo of one writer and draws nothing.
 * one loader per person means one download, even when the person has many groups of bubbles.
 * safety: the server only sends a photo to a logged-in person.
 */
function PhotoLoader({ userId, onLoad }: PhotoLoaderProps) {
  // null while loading, and when the person has no photo.
  const src = usePhoto(`/api/v1/users/${userId}/avatar`);
  // hands the result to the panel each time it changes.
  useEffect(() => {
    onLoad(userId, src);
    // forgets the address when the loader goes away, because the address stops working then.
    return () => onLoad(userId, null);
  }, [userId, src, onLoad]);
  return null;
}

/**
 * the messages and the message box of a group's chat. newest messages are at the bottom.
 * scrolling to the top loads older ones.
 */
export function ChatPanel({ group, onLost }: ChatPanelProps) {
  const { user } = useAuth();
  const chat = useGroupChat(group.id, onLost);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // the photo address of each writer, found by the person's id.
  const [photos, setPhotos] = useState<Record<number, string | null>>({});
  // saves one photo address. "useCallback" keeps the function the same, so the loaders do not rerun.
  const savePhoto = useCallback((userId: number, src: string | null) => {
    setPhotos((current) => ({ ...current, [userId]: src }));
  }, []);
  // the ids of the other writers, each one once. a "Set" removes repeats.
  const writerIds = [...new Set(chat.messages.map((message) => message.author.id))].filter((id) => id !== user?.id);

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
            {/* draws nothing. it only downloads the photos. */}
            {writerIds.map((id) => (
              <PhotoLoader key={id} userId={id} onLoad={savePhoto} />
            ))}
            {/* the space between bubbles is set by each bubble itself. */}
            <ul className="flex flex-col">
              {chat.messages.map((message, index) => {
                const isOwn = message.author.id === user?.id;
                // the neighbours decide where a group of bubbles starts and ends.
                const previous = chat.messages[index - 1];
                const next = chat.messages[index + 1];
                // the first message of each day gets a day line above it.
                const startsDay = !previous || !isSameDay(previous.created_at, message.created_at);
                return (
                  <Fragment key={message.id}>
                    {startsDay && (
                      <li className="mt-3 self-center rounded-full border border-line bg-surface-raised px-3 py-0.5 text-xs text-muted">
                        {formatDay(message.created_at)}
                      </li>
                    )}
                    <ChatMessageItem
                      message={message}
                      isOwn={isOwn}
                      startsGroup={!previous || !isSameGroup(previous, message)}
                      endsGroup={!next || !isSameGroup(message, next)}
                      photo={photos[message.author.id] ?? null}
                      // safety: this only shows the button. the server checks every delete.
                      canDelete={!isArchived && (isOwn || group.my_role === "leader")}
                      onDelete={handleDelete}
                    />
                  </Fragment>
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
