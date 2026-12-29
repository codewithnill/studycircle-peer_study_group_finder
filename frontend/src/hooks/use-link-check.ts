// "use client" must be the very first line. this hook runs in the browser.
"use client";

// borrows useState (remembers values) and useEffect (runs code after a draw).
import { useEffect, useState } from "react";
// borrows the one shared api client. every api call goes through it.
import { api } from "@/lib/api";
// borrows the readers of the status number and the sentence of a failed request.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";

// still asking, the link can be used, the link is dead, or the question could not be asked.
export type LinkState = "checking" | "ok" | "bad" | "failed";

/**
 * asks the server whether an emailed link still works, as soon as the page opens. asking does not use up the link.
 * it solves a small problem: a student with an old link learns it at once, not after filling in the form.
 */
export function useLinkCheck(path: string, token: string) {
  // a link with no token can never work, so there is nothing to ask.
  const [state, setState] = useState<LinkState>(token === "" ? "bad" : "checking");
  // the server's sentence when the question failed.
  const [message, setMessage] = useState<string | null>(null);
  // counts the tries. a new number makes the question run again.
  const [attempt, setAttempt] = useState(0);

  // useEffect runs after the first draw, and again after "try again".
  useEffect(() => {
    if (token === "") return;
    // becomes true when the page is left, so a late answer is ignored.
    let isGone = false;

    api
      .post(path, { token })
      .then(() => {
        if (!isGone) setState("ok");
      })
      .catch((error: unknown) => {
        if (isGone) return;
        // a 400 means "dead link".
        if (getErrorStatus(error) === 400) {
          setState("bad");
          return;
        }
        // no server or too many tries: nothing is known about the link, so the form is not shown.
        setMessage(getErrorMessage(error));
        setState("failed");
      });

    return () => {
      isGone = true;
    };
  }, [path, token, attempt]);

  // asks again.
  function retry() {
    setMessage(null);
    setState("checking");
    setAttempt((number) => number + 1);
  }

  return { state, message, retry };
}
