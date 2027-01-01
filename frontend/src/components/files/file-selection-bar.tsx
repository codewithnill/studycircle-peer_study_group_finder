// "use client" must be the very first line. this part reacts to clicks in the browser.
"use client";

// useEffect runs code after a draw. useId makes a unique id. useRef keeps a link to an element.
// useState remembers a value between draws.
import { useEffect, useId, useRef, useState } from "react";
// borrows the checkbox.
import { SelectBox } from "@/components/files/select-box";
// borrows the shared button look and the "are you sure?" box.
import { buttonStyles } from "@/components/ui/button-styles";
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the drawings of the buttons.
import { CloseIcon, SelectManyIcon, TrashIcon } from "@/components/ui/icons";
// borrows the helper that reads the status code of a failed request.
import { getErrorStatus } from "@/lib/api-error";
// borrows the delete call and its error words.
import { deleteErrorMessage, deleteGroupFile } from "@/lib/group-files";

// what happened after the "delete selected" run.
export type BulkDeleteResult = {
  // how many files were deleted.
  deleted: number;
  // why the run stopped early, or null when nothing went wrong.
  problem: string | null;
};

// the props of the bar.
type FileSelectionBarProps = {
  // the ids on this page that the person may delete.
  deletableIds: number[];
  // the ids that are ticked now.
  selectedIds: number[];
  // true while the files are being deleted.
  isDeleting: boolean;
  // true after "Delete multiple" is pressed. only then the checkboxes show.
  isSelecting: boolean;
  // turns the checkboxes on or off.
  onSelectingChange: (isOn: boolean) => void;
  // ticks or clears every box on this page.
  onSelectAll: (isOn: boolean) => void;
  // runs when the delete run starts.
  onStart: () => void;
  // runs after each file that is gone, so its tick is removed.
  onGone: (fileId: number) => void;
  // runs when the run is over.
  onFinish: (result: BulkDeleteResult) => void;
};

/**
 * the line above the file list. at first it is only a "Delete multiple" button.
 * after a press it shows "Select all", how many are ticked, "Delete selected", and "Cancel".
 */
export function FileSelectionBar({
  deletableIds,
  selectedIds,
  isDeleting,
  isSelecting,
  onSelectingChange,
  onSelectAll,
  onStart,
  onGone,
  onFinish,
}: FileSelectionBarProps) {
  // true while the "are you sure?" box is open.
  const [isAsking, setIsAsking] = useState(false);
  // how many files the run has handled, for the progress words.
  const [done, setDone] = useState(0);
  // how many files the run started with, so the question does not shrink while it runs.
  const [total, setTotal] = useState(0);
  // a link to the "select all" box.
  const allRef = useRef<HTMLInputElement>(null);
  // links the words to the box.
  const allId = useId();

  const count = selectedIds.length;
  const isAll = count > 0 && count === deletableIds.length;

  // when every tick is taken away, the open question is closed.
  if (isAsking && count === 0 && !isDeleting) setIsAsking(false);

  // "indeterminate" (the half-ticked look) can only be set from code, not from html.
  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = count > 0 && !isAll;
  }, [count, isAll, isSelecting]);

  // deletes the ticked files one after another. the server checks the right for every single one.
  async function deleteSelected() {
    // a copy is kept, because the ticks change while the run goes on.
    const ids = [...selectedIds];
    let deleted = 0;
    let problem: string | null = null;
    setDone(0);
    setTotal(ids.length);
    onStart();

    for (const id of ids) {
      try {
        await deleteGroupFile(id);
        deleted += 1;
        onGone(id);
      } catch (error) {
        // 404: someone else deleted this file first, so the run goes on.
        if (getErrorStatus(error) === 404) {
          onGone(id);
        } else {
          // any other failure (too many deletes, no right, no server) stops the run.
          // the files that are left stay ticked, so they can be tried again.
          problem = deleteErrorMessage(error);
          break;
        }
      }
      setDone((value) => value + 1);
    }

    setIsAsking(false);
    onFinish({ deleted, problem });
  }

  // the words for one file or many files.
  const shown = isDeleting ? total : count;
  const filesWord = shown === 1 ? "1 file" : `${shown} files`;

  // before the press, only the one button shows, on the right side.
  if (!isSelecting) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onSelectingChange(true)}
          // only the icon has a color, so the button stays calm. the "!" makes a class win over the shared button classes.
          className={`${buttonStyles({ variant: "outline", size: "sm" })} rounded-md!`}
        >
          <SelectManyIcon className="h-4 w-4 text-danger" />
          Delete multiple
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/70 p-4 sm:px-5">
      {/* "flex-wrap" lets the button drop to a new line on a narrow phone. */}
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <SelectBox
            id={allId}
            ref={allRef}
            checked={isAll}
            onChange={(event) => onSelectAll(event.target.checked)}
            disabled={isDeleting || deletableIds.length === 0}
          />
          <label htmlFor={allId} className="cursor-pointer text-sm font-semibold">
            Select all on this page
          </label>
          {/* "status" lets a screen reader hear the new number. */}
          <span role="status" className="text-sm text-muted">
            {count > 0 ? `${count} selected` : ""}
          </span>
        </div>

        {/* the two buttons hide while the question is open, so there is only one thing to answer. */}
        {!(isAsking && count > 0) && !isDeleting && (
          <div className="flex flex-wrap gap-2">
            {count > 0 && (
              <button
                type="button"
                onClick={() => setIsAsking(true)}
                className={`${buttonStyles({ variant: "outline", size: "sm" })} rounded-md!`}
              >
                <TrashIcon className="h-4 w-4 text-danger" />
                Delete selected
              </button>
            )}
            {/* leaves the choosing without deleting anything. */}
            <button
              type="button"
              onClick={() => onSelectingChange(false)}
              className={`${buttonStyles({ variant: "outline", size: "sm" })} rounded-md!`}
            >
              <CloseIcon className="h-4 w-4 text-danger" />
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* safety: a delete cannot be undone by members, so it is asked first. */}
      {((isAsking && count > 0) || isDeleting) && (
        <ConfirmBox
          question={`Delete ${filesWord}?`}
          icon="trash"
          detail="Members of the group will not be able to download them any more."
          cancelLabel="Keep files"
          confirmLabel="Yes, delete"
          busyLabel={`Deleting... ${done} of ${total}`}
          isBusy={isDeleting}
          onCancel={() => setIsAsking(false)}
          onConfirm={deleteSelected}
        />
      )}
    </div>
  );
}
