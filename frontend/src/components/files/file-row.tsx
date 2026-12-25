// "use client" must be the very first line. the buttons of a row react to clicks in the browser.
"use client";

// useState remembers a value between draws.
import { useState } from "react";
// borrows the type drawing and the type word of a file.
import { FileTypeIcon, fileTypeLabel } from "@/components/files/file-type-icon";
// borrows the shared button look and the "are you sure?" box.
import { buttonStyles } from "@/components/ui/button-styles";
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the helper that reads the status code of a failed request.
import { getErrorStatus } from "@/lib/api-error";
// borrows the file calls and the error words.
import {
  deleteErrorMessage,
  deleteGroupFile,
  downloadErrorMessage,
  downloadGroupFile,
  formatSize,
} from "@/lib/group-files";
// borrows the shape of a file. "import type" loads no running code.
import type { GroupFile } from "@/types/group-file";

// writes a day and time in bangladesh time, for example "25 December 2026 at 11:15 am".
const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

// the props: the file, and what to tell the parent.
type FileRowProps = {
  file: GroupFile;
  // runs after a good delete.
  onDeleted: (fileName: string) => void;
  // runs when the screen is old (the file is gone, or the rights changed), with a message to show.
  onOutOfDate: (message: string) => void;
};

/**
 * one file of the list, with "Download" and, for the people who may, "Delete".
 */
export function FileRow({ file, onDeleted, onOutOfDate }: FileRowProps) {
  // true while the "are you sure?" box is open.
  const [isAsking, setIsAsking] = useState(false);
  // which request is running now, so a button cannot be pressed twice.
  const [busy, setBusy] = useState<"download" | "delete" | null>(null);
  // the message of a failed action on this row.
  const [error, setError] = useState<string | null>(null);

  // saves the file to the computer.
  async function download() {
    setBusy("download");
    setError(null);
    try {
      await downloadGroupFile(file);
    } catch (downloadError) {
      const message = downloadErrorMessage(downloadError);
      // 404: the list is old, so the parent loads it again.
      if (getErrorStatus(downloadError) === 404) onOutOfDate(message);
      else setError(message);
    } finally {
      setBusy(null);
    }
  }

  // deletes the file after the "yes" answer.
  async function remove() {
    setBusy("delete");
    setError(null);
    try {
      await deleteGroupFile(file.id);
      onDeleted(file.original_name);
    } catch (deleteError) {
      const message = deleteErrorMessage(deleteError);
      const status = getErrorStatus(deleteError);
      // these three mean the screen is old.
      if (status === 403 || status === 404 || status === 409) onOutOfDate(message);
      else setError(message);
      setIsAsking(false);
    } finally {
      setBusy(null);
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/70 p-4 sm:p-5">
      {/* stacked on a phone, and in one line from 640px. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <FileTypeIcon fileName={file.original_name} />
          <div className="min-w-0">
            {/* safety: the name was typed by a person. react shows it as plain text. */}
            <h3 className="text-sm font-semibold break-all">{file.original_name}</h3>
            <p className="text-xs text-muted">
              {fileTypeLabel(file.original_name)} · {formatSize(file.size_bytes)}
            </p>
            <p className="text-xs wrap-break-word text-muted">
              Uploaded by {file.uploader.name} on {DATE_FORMAT.format(new Date(file.created_at))}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={download}
            disabled={busy !== null}
            // the label names the file, so a screen reader can tell the rows apart.
            aria-label={`Download ${file.original_name}`}
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            {busy === "download" ? "Downloading..." : "Download"}
          </button>
          {/* safety: this only chooses what to show. the server checks the right again. */}
          {file.can_delete && (
            <button
              type="button"
              onClick={() => setIsAsking(true)}
              disabled={busy !== null}
              aria-expanded={isAsking}
              aria-label={`Delete ${file.original_name}`}
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {isAsking && (
        <ConfirmBox
          question={`Delete "${file.original_name}"?`}
          detail="Members of the group will not be able to download it any more."
          cancelLabel="Keep file"
          confirmLabel="Yes, delete"
          busyLabel="Deleting..."
          isBusy={busy === "delete"}
          onCancel={() => setIsAsking(false)}
          onConfirm={remove}
        />
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </li>
  );
}
