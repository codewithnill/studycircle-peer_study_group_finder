// "use client" must be the very first line. this hook uses timers and browser events.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// borrows the hook that notices a return to this tab.
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the api call of the count and the name of the "something was read" event.
import { getUnreadNotificationCount, NOTIFICATIONS_CHANGED_EVENT } from "@/lib/notifications";

// the bell asks the server again after this time.
const POLL_MS = 60_000;

/**
 * gives the number of unread notifications of one person.
 * "userId" is null when nothing should be asked (logged out, or an admin).
 * "pathname" is the current address. a new page also asks again.
 */
export function useUnreadNotifications(userId: number | null, pathname: string): number {
  // the count is kept with its owner, so the number of one person never shows for the next one.
  const [result, setResult] = useState<{ userId: number; count: number } | null>(null);
  // grows each time a new count is wanted, so the effect below runs again.
  const [attempt, setAttempt] = useState(0);

  // asks for the count.
  useEffect(() => {
    if (userId === null) return;
    // turns true when a newer request starts, so a late old reply is ignored.
    let ignore = false;

    getUnreadNotificationCount()
      .then((count) => {
        if (!ignore) setResult({ userId, count });
      })
      // a failed count keeps the old number. the bell is not important enough for an error box.
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, [userId, pathname, attempt]);

  // asks again every minute, and right after something was read.
  useEffect(() => {
    if (userId === null) return;
    const again = () => setAttempt((value) => value + 1);
    const timer = window.setInterval(() => {
      // a hidden tab does not ask, to save requests.
      if (document.visibilityState === "visible") again();
    }, POLL_MS);
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, again);
    // stops the timer and the listener when the header goes away.
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, again);
    };
  }, [userId]);

  // asks again when the person comes back to this tab.
  useRefreshOnReturn(() => setAttempt((value) => value + 1));

  return result !== null && result.userId === userId ? result.count : 0;
}
