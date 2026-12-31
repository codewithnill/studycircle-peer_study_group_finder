// "use client" must be the very first line. this popup runs in the browser.
"use client";

// useEffect runs code after a draw, useId makes a unique name, useLayoutEffect runs code before the screen is painted,
// useRef keeps a link to a box on screen, and useState remembers a value.
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
// borrows the shared button look and the shared error and loading states.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared top part of every popup.
import { PopupTop } from "@/components/ui/message-popup";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the one shared api client, and the error message helper.
import { api } from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
// borrows the shapes used here. "import type" loads no running code.
import type { AdminGroup } from "@/types/admin";
import type { JoinQuestion } from "@/types/join-request";
// borrows the small drawings of the buttons.
import { CloseIcon } from "@/components/ui/icons";
// borrows the shared close button, so every popup closes the same way.
import { CloseButton } from "@/components/ui/close-button";

type JoinQuestionsDialogProps = {
  group: AdminGroup;
  onClose: () => void;
};

// the three situations of the popup.
type Result =
  | { status: "loading" }
  | { status: "ready"; questions: JoinQuestion[] }
  | { status: "error"; message: string };

/**
 * the popup where an admin reads the join questions of one group. nothing can be changed here.
 * safety: the server checks the admin role on the request.
 */
export function JoinQuestionsDialog({ group, onClose }: JoinQuestionsDialogProps) {
  // points at the <dialog> box, to open and close it.
  const dialogRef = useRef<HTMLDialogElement>(null);
  // a unique start for the ids.
  const id = useId();
  const [result, setResult] = useState<Result>({ status: "loading" });
  // grows on "try again", so the effect below runs again.
  const [attempt, setAttempt] = useState(0);

  // opens the popup when it appears. "showModal" darkens the page and keeps the "tab" key inside.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // asks for the questions.
  useEffect(() => {
    // turns true when the popup closes, so a late reply is ignored.
    let ignore = false;

    api
      .get<{ data: JoinQuestion[] }>(`/admin/groups/${group.id}/join-questions`)
      .then((reply) => {
        if (!ignore) setResult({ status: "ready", questions: reply.data.data });
      })
      .catch((error: unknown) => {
        if (!ignore) setResult({ status: "error", message: getErrorMessage(error) });
      });

    return () => {
      ignore = true;
    };
  }, [group.id, attempt]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      // "cancel" happens on the "escape" key. the popup is closed by the parent.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // covers a browser that closes the popup by itself.
      onClose={() => {
        if (!dialogRef.current?.open) onClose();
      }}
      // the box is a column: the scrolling part and the fixed bottom part. "open:flex" keeps it hidden while closed.
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-lg flex-col overflow-hidden open:flex rounded-2xl border border-primary/60 bg-surface p-0 text-sm text-foreground shadow-glow backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      {/* the colored line at the top, and the close button. */}
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-primary" />
      <CloseButton onClick={onClose} className="absolute top-3 right-3" />

      {/* only this part scrolls, so the cross above and the button below stay in view.
          "min-h-0" lets it become smaller than its content, and "mt-12" keeps it under the cross. */}
      <div className="mt-12 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-4 sm:px-6">
        {/* the picture, the title, and which group this is. */}
        <div className="flex flex-col items-center gap-3">
          <PopupTop titleId={`${id}-title`} title="Join questions" icon="question"
            detail={`${group.title} · ${group.subject.name} · Led by ${group.leader.name}`} />
        </div>

        {result.status === "loading" && <LoadingState label="Loading questions..." />}

        {result.status === "error" && (
          <ErrorState
            title="Could not load the questions"
            message={result.message}
            onRetry={() => {
              setResult({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          />
        )}

        {result.status === "ready" && result.questions.length === 0 && (
          <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-muted">
            This group has no join questions.
          </p>
        )}

        {/* one box for each question, with its number in a circle.
            safety: the leader typed the words, and react shows them as plain text. */}
        {result.status === "ready" && result.questions.length > 0 && (
          <ol className="flex flex-col gap-2.5">
            {result.questions.map((item, index) => (
              <li key={item.id} className="flex items-start gap-3 rounded-xl border border-line bg-background/60 p-3.5">
                {/* the list already tells a screen reader the number, so the circle is only for the eyes. */}
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 font-display text-xs font-semibold text-foreground"
                >
                  {index + 1}
                </span>
                <span className="min-w-0 leading-6 wrap-anywhere">{item.question}</span>
              </li>
            ))}
          </ol>
        )}

      </div>

      {/* the fixed bottom part. "shrink-0" stops it from being squeezed. */}
      <div className="flex shrink-0 border-t border-line px-5 py-4 sm:px-6">
        {/* "autoFocus" puts the keyboard on this button. */}
        <button type="button" autoFocus onClick={onClose} className={`${buttonStyles({ variant: "outline" })} flex-1`}>
          <CloseIcon className="h-4 w-4 text-danger" />
          Close
        </button>
      </div>
    </dialog>
  );
}
