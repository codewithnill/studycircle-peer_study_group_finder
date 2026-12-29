// "use client" must be the very first line. this hook uses a live connection and browser events.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// borrows the shared api client and the error helpers.
import { api } from "@/lib/api";
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the helper that builds the chat socket.
import { createChatSocket } from "@/lib/chat-socket";
// borrows the requests of the chat list.
import { getUnreadMessageCount, INBOX_CHANGED_EVENT, listInbox } from "@/lib/inbox";
// borrows the hook that notices a return to this tab.
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the shape of one row.
import type { InboxItem } from "@/types/inbox";

// several live events often arrive together. they are answered once, after this short wait.
const SETTLE_MS = 300;
// the longest wait between two tries to connect again.
const MAX_RETRY_MS = 15_000;

// what is kept of the last load. the owner is kept too, so one person never sees the list of another.
type Loaded = { userId: number; search: string; items: InboxItem[]; pages: number; totalPages: number };
// the search waits this long after the last key, so each letter does not send a request.
const SEARCH_WAIT_MS = 300;

/**
 * the unread number and the chat list of one person, kept up to date by live events.
 * "userId" is null when nothing should be asked (logged out, or an admin).
 * "isOpen" is true while the list is on screen, so the list is only loaded when it is seen.
 */
export function useInbox(userId: number | null, isOpen: boolean) {
  // grows each time something changed, so the loads below run again.
  const [version, setVersion] = useState(0);
  const [count, setCount] = useState<{ userId: number; value: number } | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  // how many pages the person has scrolled to.
  const [pagesWanted, setPagesWanted] = useState(1);
  // the words in the search bar, and the words that were really asked for.
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");

  // moves the typed words into "search" after a short pause. a new search starts at page 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(typed.trim());
      setPagesWanted(1);
    }, SEARCH_WAIT_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  // the live connection. it lives as long as the person is logged in.
  useEffect(() => {
    if (userId === null) return;
    const socket = createChatSocket();
    let disposed = false;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let retries = 0;

    // asks for fresh numbers, once for a burst of events.
    function changed() {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => setVersion((value) => value + 1), SETTLE_MS);
    }

    // connects again after the server closed the line, usually because the login cookie ran out.
    function scheduleReconnect() {
      if (disposed) return;
      clearTimeout(retryTimer);
      const delay = Math.min(1000 * 2 ** retries, MAX_RETRY_MS);
      retries += 1;
      retryTimer = setTimeout(async () => {
        try {
          // this request renews the cookie when it is needed.
          await api.get("/auth/me");
          if (!disposed) socket.connect();
        } catch (failure) {
          // 401 means the login has ended, so there is nothing to connect to.
          if (getErrorStatus(failure) !== 401) scheduleReconnect();
        }
      }, delay);
    }

    socket.on("connect", () => {
      retries = 0;
      // something may have arrived while the line was down.
      changed();
    });
    socket.on("disconnect", (reason) => {
      if (!disposed && reason === "io server disconnect") scheduleReconnect();
    });
    socket.on("connect_error", () => {
      if (!disposed && !socket.active) scheduleReconnect();
    });
    // a new message in any group, a read or deleted message, or a lost membership.
    socket.on("inbox_message", changed);
    socket.on("inbox_changed", changed);
    socket.on("removed_from_group", changed);
    socket.connect();

    window.addEventListener(INBOX_CHANGED_EVENT, changed);
    return () => {
      disposed = true;
      clearTimeout(settleTimer);
      clearTimeout(retryTimer);
      window.removeEventListener(INBOX_CHANGED_EVENT, changed);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [userId]);

  // asks again when the person comes back to this tab.
  useRefreshOnReturn(() => setVersion((value) => value + 1));

  // the number in the header.
  useEffect(() => {
    if (userId === null) return;
    let ignore = false;
    getUnreadMessageCount()
      .then((value) => {
        if (!ignore) setCount({ userId, value });
      })
      // a failed count keeps the old number.
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [userId, version]);

  // the list, only while it is on screen. every wanted page is loaded again, so the order stays right.
  useEffect(() => {
    if (userId === null || !isOpen) return;
    let ignore = false;
    Promise.all(Array.from({ length: pagesWanted }, (_, index) => listInbox(index + 1, search)))
      .then((replies) => {
        if (ignore) return;
        // a "Map" keeps one row per group, in case a group moved between two pages.
        const byGroup = new Map(replies.flatMap((reply) => reply.data).map((item) => [item.group_id, item]));
        setLoaded({ userId, search, items: [...byGroup.values()], pages: pagesWanted, totalPages: replies[0].meta.total_pages });
        setError(null);
      })
      .catch((failure: unknown) => {
        if (!ignore) setError(getErrorMessage(failure));
      });
    return () => {
      ignore = true;
    };
  }, [userId, isOpen, pagesWanted, version, search]);

  const mine = loaded !== null && loaded.userId === userId ? loaded : null;
  const hasMore = mine !== null && mine.pages < mine.totalPages;

  return {
    unread: count !== null && count.userId === userId ? count.value : 0,
    // null means the first load has not finished.
    items: mine?.items ?? null,
    error,
    hasMore,
    typed,
    setTyped,
    // the words that the shown list belongs to.
    shownSearch: mine?.search ?? "",
    isLoadingMore: mine !== null && mine.pages < pagesWanted,
    loadMore() {
      // only one more page at a time.
      if (hasMore && mine !== null) setPagesWanted(mine.pages + 1);
    },
    retry() {
      setError(null);
      setVersion((value) => value + 1);
    },
  };
}
