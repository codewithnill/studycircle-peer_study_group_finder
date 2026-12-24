// "use client" must be the very first line. this hook runs in the browser.
"use client";

// useEffect runs code after a draw. useRef keeps a value without drawing again. useState remembers a value.
import { useEffect, useRef, useState } from "react";
// borrows the error helpers.
import { getErrorMessage, getErrorStatus, getFieldErrors } from "@/lib/api-error";
// borrows the api calls of join requests.
import { findMyLatestRequest, sendJoinRequest } from "@/lib/join-requests";
// borrows the shape of one request. "import type" loads no running code.
import type { MyJoinRequest } from "@/types/join-request";

// a short message shown under the top card of the group page.
export type JoinNotice = { tone: "info" | "error"; text: string };

// what is known about the student's request. "groupId" says which group the answer belongs to.
type Lookup =
  | { groupId: number; status: "ready"; request: MyJoinRequest | null }
  | { groupId: number; status: "error"; message: string };

// everything typed and shown for one group. a change of group starts fresh.
type Form = {
  groupId: number | null;
  isOpen: boolean;
  message: string;
  errors: string[];
  notice: JoinNotice | null;
  isSending: boolean;
};

const EMPTY_FORM: Form = { groupId: null, isOpen: false, message: "", errors: [], notice: null, isSending: false };

/**
 * the join request logic of the group page.
 * "groupId" is null when nothing is needed (still loading, or already a member).
 * "onGroupChanged" asks the page to load the group again.
 */
export function useJoinRequest(groupId: number | null, onGroupChanged: () => void) {
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  // a number that grows on each refresh, so the effect below runs again.
  const [attempt, setAttempt] = useState(0);
  // grows on each change made here, so an older reply cannot overwrite a newer fact.
  const versionRef = useRef(0);

  // reads the student's newest request for this group.
  useEffect(() => {
    if (groupId === null) return;
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;
    const version = versionRef.current;

    findMyLatestRequest(groupId)
      .then((request) => {
        if (!ignore && version === versionRef.current) setLookup({ groupId, status: "ready", request });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        // a failed quiet refresh keeps the answer already on screen.
        setLookup((old) =>
          old?.groupId === groupId && old.status === "ready"
            ? old
            : { groupId, status: "error", message: getErrorMessage(error) },
        );
      });

    return () => {
      ignore = true;
    };
  }, [groupId, attempt]);

  // only an answer for the group on screen counts.
  const current = lookup && lookup.groupId === groupId ? lookup : null;
  // the form of another group is treated as empty.
  const view = form.groupId === groupId ? form : { ...EMPTY_FORM, groupId };

  // changes some parts of the form of this group.
  function patch(changes: Partial<Form>) {
    setForm((old) => ({ ...(old.groupId === groupId ? old : { ...EMPTY_FORM, groupId }), ...changes }));
  }

  // asks the server again.
  function refresh() {
    setAttempt((value) => value + 1);
  }

  // saves a request that the server just sent back (after a send or a cancel).
  function setRequest(request: MyJoinRequest, notice: JoinNotice) {
    if (groupId === null) return;
    versionRef.current += 1;
    setLookup({ groupId, status: "ready", request });
    patch({ isOpen: false, message: "", errors: [], notice, isSending: false });
  }

  // shows why an action failed because the page was out of date, then loads fresh facts.
  function handleOutOfDate(text: string) {
    versionRef.current += 1;
    patch({ isOpen: false, errors: [], notice: { tone: "error", text }, isSending: false });
    refresh();
    onGroupChanged();
  }

  // sends the request.
  async function send() {
    // a second click while sending does nothing.
    if (groupId === null || view.isSending) return;
    patch({ isSending: true, errors: [], notice: null });

    try {
      const request = await sendJoinRequest(groupId, view.message);
      setRequest(request, { tone: "info", text: "Request sent. The group leader will answer it." });
    } catch (error) {
      const status = getErrorStatus(error);
      // 409: already pending, already a member, or the group is full. the server's sentence says which.
      if (status === 409) {
        handleOutOfDate(getErrorMessage(error));
        return;
      }
      // 404: the group was closed or removed while the page was open.
      if (status === 404) {
        handleOutOfDate("This group does not take join requests any more.");
        return;
      }
      // 400: the message was refused, so the reason shows under the box.
      const fieldErrors = getFieldErrors(error).message;
      if (status === 400 && fieldErrors) {
        patch({ isSending: false, errors: fieldErrors });
        return;
      }
      // everything else keeps the typed words, so nothing has to be written twice.
      const text =
        status === 429
          ? "You are sending requests too fast. Please wait one minute, then try again."
          : getErrorMessage(error);
      patch({ isSending: false, notice: { tone: "error", text } });
    }
  }

  return {
    lookup: current,
    isOpen: view.isOpen,
    message: view.message,
    errors: view.errors,
    notice: view.notice,
    isSending: view.isSending,
    // opens or closes the message card.
    toggle: () => patch({ isOpen: !view.isOpen, notice: null }),
    close: () => patch({ isOpen: false }),
    setMessage: (message: string) => patch({ message, errors: [] }),
    // runs on "try again" after the lookup failed.
    retry: () => {
      setLookup(null);
      refresh();
    },
    refresh,
    send,
    setRequest,
    handleOutOfDate,
  };
}

// the type of everything the hook gives back, for the components that draw it.
export type JoinRequestControls = ReturnType<typeof useJoinRequest>;
