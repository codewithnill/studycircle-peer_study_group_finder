// "use client" must be the very first line. this part loads data in the browser.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// borrows the shared chat values, to know when the chat list is open.
import { useChatDock } from "@/components/messages/chat-dock-context";
// borrows the chat window.
import { ChatDrawer } from "@/components/groups/chat-drawer";
// borrows the shared states.
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the shared api client and the error helpers.
import { api } from "@/lib/api";
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the shape of a group.
import type { GroupDetails } from "@/types/group";
// borrows the shared button look.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the red cross of the close button.
import { CloseIcon } from "@/components/ui/icons";

type DockState =
  | { status: "loading" }
  | { status: "ready"; group: GroupDetails }
  | { status: "lost" }
  | { status: "error"; message: string };

/**
 * the chat window of a group picked from the chat list. it loads the group, then shows the chat.
 */
export function ChatDock({ groupId, onClose }: { groupId: number; onClose: () => void }) {
  const { isListOpen } = useChatDock();
  const [state, setState] = useState<DockState>({ status: "loading" });
  // grows on "try again", so the effect runs once more.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    api
      .get<{ data: GroupDetails }>(`/groups/${groupId}`)
      .then((response) => {
        if (ignore) return;
        const group = response.data.data;
        // safety: a person who is not a member gets no chat window.
        setState(group.my_role === null ? { status: "lost" } : { status: "ready", group });
      })
      .catch((failure: unknown) => {
        if (ignore) return;
        setState(
          getErrorStatus(failure) === 404 ? { status: "lost" } : { status: "error", message: getErrorMessage(failure) },
        );
      });
    return () => {
      ignore = true;
    };
  }, [groupId, attempt]);

  if (state.status === "ready") {
    return <ChatDrawer group={state.group} onClose={onClose} onLost={() => setState({ status: "lost" })} />;
  }

  // a small box at the same place while there is no chat to show.
  return (
    <aside
      aria-label="Group chat"
      className={`fixed inset-x-2 bottom-2 z-50 rounded-2xl border border-primary/70 bg-surface p-4 shadow-glow sm:inset-x-auto sm:bottom-5 sm:w-96 ${
        isListOpen ? "sm:right-17" : "sm:right-5"
      }`}
    >
      {state.status === "loading" && <LoadingState label="Opening the chat..." />}
      {state.status === "error" && (
        <ErrorState
          title="Could not open the chat"
          message={state.message}
          onRetry={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}
        />
      )}
      {state.status === "lost" && (
        <p role="status" className="text-center text-sm text-muted">
          This chat is closed for you.
        </p>
      )}
      <button
        type="button"
        onClick={onClose}
        className={`${flatButtonStyles({ variant: "outline", size: "sm" })} mt-3 w-full`}
      >
        <CloseIcon className="h-4 w-4 text-danger" />
        Close
      </button>
    </aside>
  );
}
