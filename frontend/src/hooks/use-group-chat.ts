// useCallback keeps the same function between draws. useEffect runs code after a draw.
// useRef holds a value that does not cause a new draw. useState holds a value that does.
import { useCallback, useEffect, useRef, useState } from "react";
// borrows the type of a socket. "type" means no running code is loaded here.
import type { Socket } from "socket.io-client";
// borrows the one shared api client, and the error helpers.
import { api } from "@/lib/api";
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the "everything here has been seen" request.
import { markGroupRead } from "@/lib/inbox";
// borrows the hook that notices a return to this tab.
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the helper that builds the chat socket.
import { createChatSocket } from "@/lib/chat-socket";
// borrows the shapes of chat data.
import type { ChatMessage, ChatReply, MessagePage } from "@/types/chat";

// why the chat was closed for this person.
// "removed": the server said so. "no-access": a request answered 404 (left in another tab, for example).
export type ChatLostReason = "removed" | "no-access";

// the state of the live connection.
export type ChatConnection = "connecting" | "online" | "reconnecting";

// how long to wait for the server to answer an event.
const REPLY_TIMEOUT_MS = 10_000;
// the longest wait between two tries to connect again.
const MAX_RETRY_MS = 15_000;

/**
 * compares two message ids. BigInt is used, because an id can be too big for a normal number.
 */
function compareIds(a: ChatMessage, b: ChatMessage): number {
  const left = BigInt(a.id);
  const right = BigInt(b.id);
  return left < right ? -1 : left > right ? 1 : 0;
}

/**
 * joins two lists of messages, oldest first, and keeps each id only once.
 */
function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  // a Map keeps one value per key, so a message that arrives twice is stored once.
  const byId = new Map<string, ChatMessage>();
  for (const message of [...current, ...incoming]) byId.set(message.id, message);
  return [...byId.values()].sort(compareIds);
}

/**
 * all the logic of one group's chat: history, live messages, sending, deleting, and reconnecting.
 * the chat panel only draws what this hook gives.
 */
export function useGroupChat(groupId: number, onLost: (reason: ChatLostReason) => void) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [olderError, setOlderError] = useState<string | null>(null);
  const [connection, setConnection] = useState<ChatConnection>("connecting");
  // turns true when the server says that the group is archived.
  const [isArchived, setIsArchived] = useState(false);

  // the current socket, so sendMessage() can reach it.
  const socketRef = useRef<Socket | null>(null);
  // the ids of deleted messages. a slow history reply must not bring a deleted message back.
  const deletedIdsRef = useRef(new Set<string>());
  // a copy of "messages" that event code can read at any time.
  const messagesRef = useRef<ChatMessage[]>([]);
  // the newest version of onLost, so the socket effect never has to restart for it.
  const onLostRef = useRef(onLost);
  // true after the first history page has arrived.
  const historyLoadedRef = useRef(false);
  // stops two loads of older messages from running together.
  const loadingOlderRef = useRef(false);

  useEffect(() => {
    onLostRef.current = onLost;
    messagesRef.current = messages;
  }, [onLost, messages]);

  // adds messages to the list, without the deleted ones.
  const addMessages = useCallback((incoming: ChatMessage[]) => {
    setMessages((current) =>
      mergeMessages(current, incoming.filter((message) => !deletedIdsRef.current.has(message.id))),
    );
  }, []);

  // takes one message off the list and remembers its id.
  const dropMessage = useCallback((id: string) => {
    deletedIdsRef.current.add(id);
    setMessages((current) => current.filter((message) => message.id !== id));
  }, []);

  /**
   * loads the newest page. it runs at the start and after every reconnect,
   * so messages sent while the connection was down are not missed.
   */
  const syncLatest = useCallback(async () => {
    try {
      const response = await api.get<MessagePage>(`/groups/${groupId}/messages`);
      const page = response.data.data.filter((message) => !deletedIdsRef.current.has(message.id));
      const cursor = response.data.meta.next_cursor;
      const known = messagesRef.current;
      // older pages that are already on screen are kept only when the new page touches them.
      // without an overlap there may be a gap, so the list starts again from the new page.
      const overlaps = page.some((message) => known.some((old) => old.id === message.id));
      const keepOlder = historyLoadedRef.current && overlaps && cursor !== null;
      historyLoadedRef.current = true;

      setMessages((current) => {
        const oldest = page[0];
        const newest = page[page.length - 1];
        const rest = current.filter(
          (message) =>
            // newer than the page: it arrived live while the page was loading.
            (newest !== undefined && compareIds(message, newest) > 0) ||
            // older than the page: kept only when there is no gap.
            (keepOlder && oldest !== undefined && compareIds(message, oldest) < 0),
        );
        return mergeMessages(rest, page);
      });
      // when older pages are kept, their cursor stays. else the cursor of the new page is used.
      setNextCursor((current) => (keepOlder ? current : cursor));
      setIsLoaded(true);
      setLoadError(null);
    } catch (error) {
      // safety: 404 means this person is not a member any more.
      if (getErrorStatus(error) === 404) {
        onLostRef.current("no-access");
        return;
      }
      setLoadError(getErrorMessage(error));
    }
  }, [groupId]);

  // opens the connection when the chat shows, and closes it when the chat goes away.
  useEffect(() => {
    const socket = createChatSocket();
    socketRef.current = socket;
    // turns true when the chat is closed, so late replies do nothing.
    let disposed = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    // the number of failed tries in a row. it makes each wait longer.
    let retries = 0;

    /**
     * connects again after the server closed or refused the connection.
     * the usual reason: the 15-minute access cookie ran out. GET /auth/me then answers 401,
     * the shared api client refreshes the login by itself, and the new cookie is used.
     */
    function scheduleReconnect() {
      if (disposed) return;
      clearTimeout(retryTimer);
      // 1, 2, 4, 8, then 15 seconds, so a server that is down is not flooded.
      const delay = Math.min(1000 * 2 ** retries, MAX_RETRY_MS);
      retries += 1;
      retryTimer = setTimeout(async () => {
        try {
          await api.get("/auth/me");
          if (!disposed) socket.connect();
        } catch (error) {
          // 401 means the session has ended. the AuthProvider moves the person to the login page.
          if (getErrorStatus(error) !== 401) scheduleReconnect();
        }
      }, delay);
    }

    socket.on("connect", async () => {
      try {
        // joins the live room of this group, and waits for the answer.
        const reply: ChatReply<unknown> = await socket
          .timeout(REPLY_TIMEOUT_MS)
          .emitWithAck("join_group", { group_id: groupId });
        if (disposed) return;
        if ("status_code" in reply) {
          if (reply.status_code === 404) {
            socket.disconnect();
            onLostRef.current("no-access");
          } else if (reply.status_code !== 401) {
            // a 401 closes the connection by itself. any other error: close and try again.
            socket.disconnect();
            scheduleReconnect();
          }
          return;
        }
        retries = 0;
        setConnection("online");
        // fetches what was sent while the connection was down.
        await syncLatest();
      } catch {
        // no answer in time.
        if (disposed) return;
        socket.disconnect();
        setConnection("reconnecting");
        scheduleReconnect();
      }
    });

    socket.on("disconnect", (reason) => {
      // "io client disconnect" means this code closed it on purpose.
      if (disposed || reason === "io client disconnect") return;
      setConnection("reconnecting");
      // after a close by the server, socket.io does not try again by itself.
      if (reason === "io server disconnect") scheduleReconnect();
    });

    socket.on("connect_error", () => {
      if (disposed) return;
      setConnection("reconnecting");
      // "active" is true while socket.io is still trying by itself (a network problem).
      // false means the server refused the connection, for example because of an old cookie.
      if (!socket.active) scheduleReconnect();
    });

    socket.on("new_message", (message: ChatMessage) => {
      if (message.group_id === groupId) addMessages([message]);
    });
    socket.on("message_deleted", (event: { id: string; group_id: number }) => {
      if (event.group_id === groupId) dropMessage(event.id);
    });
    socket.on("removed_from_group", (event: { group_id: number }) => {
      if (event.group_id !== groupId) return;
      // safety: a removed member is cut off at once.
      socket.disconnect();
      onLostRef.current("removed");
    });

    socket.connect();
    // the history also loads over http, so old messages show even when the live link is slow.
    // "void" says on purpose that nothing waits here.
    void Promise.resolve().then(() => {
      if (!disposed) void syncLatest();
    });

    return () => {
      disposed = true;
      clearTimeout(retryTimer);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [groupId, addMessages, dropMessage, syncLatest]);

  // the id of the newest message on screen, or null while there is none.
  const newestId = messages.length > 0 ? messages[messages.length - 1].id : null;

  // the newest message that was already marked. it stops a second mark of the same message,
  // so "mark as unread" stays in place while this chat is open.
  const markedRef = useRef<string | null>(null);

  // marks the chat as read. a hidden tab marks nothing, because nobody is looking.
  const markSeen = useCallback((id: string) => {
    if (document.visibilityState !== "visible" || markedRef.current === id) return;
    markedRef.current = id;
    // a failure only leaves the number in the header, so it needs no message.
    markGroupRead(groupId).catch(() => {
      // a failed mark may be tried again.
      markedRef.current = null;
    });
  }, [groupId]);

  // runs when the chat first shows its messages, and again for every newer one.
  useEffect(() => {
    if (newestId !== null) markSeen(newestId);
  }, [newestId, markSeen]);

  // messages that arrived in a hidden tab are marked when the person comes back.
  useRefreshOnReturn(() => {
    if (newestId !== null) markSeen(newestId);
  });

  /** loads the page before the oldest message on screen. */
  const loadOlder = useCallback(async () => {
    if (nextCursor === null || loadingOlderRef.current) return;
    loadingOlderRef.current = true;
    setIsLoadingOlder(true);
    setOlderError(null);
    try {
      const response = await api.get<MessagePage>(`/groups/${groupId}/messages`, {
        params: { before_id: nextCursor },
      });
      addMessages(response.data.data);
      setNextCursor(response.data.meta.next_cursor);
    } catch (error) {
      if (getErrorStatus(error) === 404) onLostRef.current("no-access");
      else setOlderError(getErrorMessage(error));
    } finally {
      loadingOlderRef.current = false;
      setIsLoadingOlder(false);
    }
  }, [groupId, nextCursor, addMessages]);

  /**
   * sends one message. it gives back null on success, or the words to show on failure.
   */
  const sendMessage = useCallback(
    async (body: string): Promise<string | null> => {
      const socket = socketRef.current;
      // socket.io would keep the message and send it later. that could surprise, so it is refused here.
      if (!socket?.connected) return "Not connected yet. Please try again in a moment.";

      let reply: ChatReply<ChatMessage>;
      try {
        reply = await socket.timeout(REPLY_TIMEOUT_MS).emitWithAck("send_message", { group_id: groupId, body });
      } catch {
        return "No reply from the server. Check the chat before sending again.";
      }

      if ("data" in reply) {
        addMessages([reply.data]);
        return null;
      }
      if (reply.status_code === 429) return "You are sending too fast. Wait a few seconds, then try again.";
      if (reply.status_code === 409) {
        setIsArchived(true);
        return "This group is archived, so it takes no new messages.";
      }
      if (reply.status_code === 404) {
        onLostRef.current("no-access");
        return null;
      }
      if (reply.status_code === 401) return "Your login is being renewed. Please send again in a moment.";
      return reply.message;
    },
    [groupId, addMessages],
  );

  /**
   * deletes one message. it gives back null on success, or the words to show on failure.
   * safety: the server checks that the person is the author or the leader.
   */
  const deleteMessage = useCallback(
    async (id: string): Promise<string | null> => {
      try {
        await api.delete(`/messages/${id}`);
        dropMessage(id);
        return null;
      } catch (error) {
        const status = getErrorStatus(error);
        // the message is already gone.
        if (status === 404) {
          dropMessage(id);
          return null;
        }
        if (status === 409) setIsArchived(true);
        return getErrorMessage(error);
      }
    },
    [dropMessage],
  );

  return {
    messages,
    hasOlder: nextCursor !== null,
    isLoaded,
    loadError,
    isLoadingOlder,
    olderError,
    connection,
    isArchived,
    retryLoad: syncLatest,
    loadOlder,
    sendMessage,
    deleteMessage,
  };
}
