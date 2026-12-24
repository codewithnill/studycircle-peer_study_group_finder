// "use client" must be the very first line. this hook listens to the browser window.
"use client";

// useEffect runs code after a draw. useEffectEvent makes a function that always sees the newest values.
import { useEffect, useEffectEvent } from "react";

// two "came back" signals often arrive together. signals closer than this are counted once.
const MIN_GAP_MS = 1000;

/**
 * runs "onReturn" each time the person comes back to this tab or window.
 * until the notification bell exists, this is how a page notices an approval.
 */
export function useRefreshOnReturn(onReturn: () => void) {
  // the newest "onReturn" is used, without adding the listeners again on every draw.
  const handleReturn = useEffectEvent(onReturn);

  // adds the listeners after the first draw.
  useEffect(() => {
    // the time of the last run.
    let lastRun = 0;

    // runs when the window gets the focus, or the tab becomes visible.
    function check() {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastRun < MIN_GAP_MS) return;
      lastRun = now;
      handleReturn();
    }

    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    // removes the listeners when the page is left.
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
}
