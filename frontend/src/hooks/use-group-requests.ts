// "use client" must be the very first line. this hook runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// borrows the helper that turns any error into one short, safe message.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the api call that gives one page of waiting requests.
import { listPendingRequests } from "@/lib/join-requests";
// borrows the shape of one request. "import type" loads no running code.
import type { LeaderJoinRequest } from "@/types/join-request";

// what the last successful load gave. "pages" is how many pages are inside "requests".
type Loaded = {
  groupId: number;
  pages: number;
  requests: LeaderJoinRequest[];
  total: number;
};

/**
 * holds the waiting requests of one group for its leader.
 * it lives above the tabs, so the count shows on the tab before the tab is opened.
 * "groupId" is null for everyone else, and then nothing is asked from the server.
 * "onNotAllowed" runs when the server says this person may not see the list.
 */
export function useGroupRequests(groupId: number | null, onNotAllowed: () => void) {
  // the last good list, or null before the first one arrives.
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  // the message of the last failed load, or null.
  const [error, setError] = useState<string | null>(null);
  // how many pages the leader wants to see. "show more" adds one.
  const [pages, setPages] = useState(1);
  // a number that grows on each reload, so the effect below runs again.
  const [attempt, setAttempt] = useState(0);

  // loads the list after the first draw, and again after each change below.
  useEffect(() => {
    // nothing to do for a person who is not the leader.
    if (groupId === null) return;
    // the number is kept in its own name, so the function below knows it is not null.
    const id = groupId;
    // turns true when a newer load starts, so an old late reply is ignored.
    let ignore = false;

    // loads every wanted page, one after another, and joins them.
    async function load() {
      // a "map" keeps one entry per id, so a request never shows twice when the list moves between pages.
      const found = new Map<number, LeaderJoinRequest>();
      let total = 0;
      for (let page = 1; page <= pages; page += 1) {
        const reply = await listPendingRequests(id, page);
        total = reply.meta.total;
        for (const request of reply.data) found.set(request.id, request);
        // stops early when there are no more pages.
        if (page >= reply.meta.total_pages) break;
      }
      if (ignore) return;
      setLoaded({ groupId: id, pages, requests: [...found.values()], total });
      setError(null);
    }

    load().catch((caught: unknown) => {
      if (ignore) return;
      setError(getErrorMessage(caught));
      // safety: 403 or 404 means this person is not the leader any more, so the group is loaded again.
      const status = getErrorStatus(caught);
      if (status === 403 || status === 404) onNotAllowed();
    });

    return () => {
      ignore = true;
    };
    // "onNotAllowed" is left out on purpose. it is a new function on every draw,
    // and listing it would load the list again and again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId, pages, attempt]);

  // safety: a list of another group is never shown.
  const current = loaded !== null && loaded.groupId === groupId ? loaded : null;

  // asks for the list again. the old list stays on screen while this runs.
  function refresh() {
    setError(null);
    setAttempt((value) => value + 1);
  }

  return {
    requests: current?.requests ?? null,
    total: current?.total ?? null,
    error,
    // true while the server holds more requests than the screen shows.
    hasMore: current !== null && current.requests.length < current.total,
    // true while an extra page is on the way.
    isLoadingMore: current !== null && pages > current.pages && error === null,
    refresh,
    showMore() {
      if (current === null) return;
      setPages(current.pages + 1);
      refresh();
    },
    // takes an answered request off the screen at once, then checks with the server.
    remove(requestId: number) {
      setLoaded((old) =>
        old === null
          ? old
          : {
              ...old,
              requests: old.requests.filter((request) => request.id !== requestId),
              total: Math.max(0, old.total - 1),
            },
      );
      refresh();
    },
  };
}

// the type of everything this hook gives back, taken from the function itself.
export type GroupRequestsControls = ReturnType<typeof useGroupRequests>;
