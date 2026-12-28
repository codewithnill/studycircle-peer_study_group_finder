// "use client" must be the very first line. this popup runs in the browser.
"use client";

// useEffect runs code after a draw, useId makes a unique name, useLayoutEffect runs code before the screen is painted,
// useRef keeps a link to a box on screen, and useState remembers a value.
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
// borrows the shared button look and the shared error and loading states.
import { buttonStyles } from "@/components/ui/button-styles";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the subject tile of the groups table, so the popup shows the same colored square as the row.
import { Tile } from "@/components/admin/table-parts";
// borrows the one shared api client, and the error message helper.
import { api } from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
// borrows the shapes used here. "import type" loads no running code.
import type { AdminGroup } from "@/types/admin";
import type { JoinQuestion } from "@/types/join-request";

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
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-2xl border border-primary/50 bg-surface p-0 text-sm text-foreground shadow-glow backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      {/* the top band: the title of the popup, and a count once the questions arrive. */}
      <div className="flex items-center justify-between gap-3 border-b border-line bg-linear-to-r from-primary-strong/25 to-electric/10 px-5 py-4 sm:px-6">
        <h2 id={`${id}-title`} className="font-display text-lg font-semibold">
          Join questions
        </h2>
        {result.status === "ready" && result.questions.length > 0 && (
          <span className="shrink-0 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            {result.questions.length} {result.questions.length === 1 ? "question" : "questions"}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-4 px-5 py-5 sm:px-6">
        {/* which group this is, with the same tile and words as its row. */}
        <div className="flex items-center gap-3">
          <Tile name={group.subject.name} seed={group.subject.id} />
          <div className="min-w-0 wrap-anywhere">
            <p className="font-semibold">{group.title}</p>
            <p className="text-xs text-muted">
              {group.subject.name} · Led by {group.leader.name}
            </p>
          </div>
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

        <div className="flex justify-end">
          {/* "autoFocus" puts the keyboard on this button. */}
          <button type="button" autoFocus onClick={onClose} className={buttonStyles({ variant: "outline", size: "sm" })}>
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
