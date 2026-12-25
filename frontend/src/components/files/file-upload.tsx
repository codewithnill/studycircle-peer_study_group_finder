// "use client" must be the very first line. this part reacts to clicks and dropped files in the browser.
"use client";

// useId makes an id that is different on every page. useRef keeps a link to an element.
// useState remembers a value between draws.
import { type ChangeEvent, type DragEvent, useId, useRef, useState } from "react";
// borrows the type drawing of a file.
import { FileTypeIcon } from "@/components/files/file-type-icon";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the checks, the upload call, and the error words.
import {
  ACCEPTED_FILES,
  checkChosenFile,
  formatSize,
  uploadErrorMessage,
  uploadGroupFile,
} from "@/lib/group-files";
// borrows the helper that reads the status code of a failed request.
import { getErrorStatus } from "@/lib/api-error";

// the props: the group, and what to tell the parent.
type FileUploadProps = {
  groupId: number;
  // runs after a good upload, with the name of the file.
  onUploaded: (fileName: string) => void;
  // runs when the server says the person is not a member any more.
  onLost: () => void;
  // runs when the server says the group is archived.
  onArchived: (message: string) => void;
};

/**
 * the upload box. a file is dropped or chosen first, shown by name, and sent only after "Upload".
 */
export function FileUpload({ groupId, onUploaded, onLost, onArchived }: FileUploadProps) {
  // the file that waits for "Upload", or null.
  const [file, setFile] = useState<File | null>(null);
  // the message about a bad file or a failed upload, or null.
  const [error, setError] = useState<string | null>(null);
  // null means nothing is being sent. a number is the percent sent so far.
  const [percent, setPercent] = useState<number | null>(null);
  // true while a file is held over the box, so the box can light up.
  const [isDragging, setIsDragging] = useState(false);
  // a link to the hidden file box.
  const inputRef = useRef<HTMLInputElement>(null);
  // the ids that link the texts to the elements.
  const titleId = useId();
  const rulesId = useId();

  const isBusy = percent !== null;

  // keeps a good file, or shows why a file is refused.
  function chooseFiles(files: FileList | null) {
    // nothing changes while an upload runs, or when the file window was closed with no file.
    if (isBusy || !files || files.length === 0) return;
    // the server takes one file per upload.
    if (files.length > 1) {
      setFile(null);
      setError("Please choose one file at a time.");
      return;
    }
    const chosen = files[0];
    const problem = checkChosenFile(chosen);
    // a bad file is not kept.
    setFile(problem ? null : chosen);
    setError(problem);
  }

  // runs after a file is picked in the computer's file window.
  function handlePick(event: ChangeEvent<HTMLInputElement>) {
    chooseFiles(event.target.files);
    // empties the box, so picking the same file again is noticed.
    event.target.value = "";
  }

  // runs while a file is held over the box.
  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    // without this, the browser would open the file instead of handing it to the page.
    event.preventDefault();
    setIsDragging(true);
  }

  // runs when the file is let go over the box.
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    chooseFiles(event.dataTransfer.files);
  }

  // sends the waiting file.
  async function upload() {
    if (!file || isBusy) return;
    setError(null);
    setPercent(0);
    try {
      await uploadGroupFile(groupId, file, setPercent);
      setFile(null);
      onUploaded(file.name);
    } catch (uploadError) {
      const status = getErrorStatus(uploadError);
      // 404: the person was removed, or the group is gone.
      if (status === 404) {
        onLost();
        return;
      }
      // 409 with the word "archived": the parent shows it, because this box will disappear.
      const message = uploadErrorMessage(uploadError);
      if (status === 409 && message.includes("archived")) {
        onArchived(message);
        return;
      }
      // the file stays chosen, so "Upload" can be pressed again.
      setError(message);
    } finally {
      setPercent(null);
    }
  }

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-5 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id={titleId} className="font-display text-lg font-semibold">
          Share a file
        </h2>
        {/* the rules are shown before anything is chosen. */}
        <p id={rulesId} className="text-sm text-muted">
          PDF, PNG, JPEG, DOCX, PPTX, or TXT. Up to 10 MB. One file at a time.
        </p>
      </div>

      {/* the drop area. keyboard and phone users press the button inside it instead. */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${
          isDragging ? "border-accent bg-accent/10" : "border-line bg-background/60"
        }`}
      >
        <p className="hidden text-sm text-muted sm:block">Drag a file here, or</p>
        {/* the real file box is hidden, because its own look cannot be styled. */}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_FILES}
          onChange={handlePick}
          className="hidden"
        />
        <button
          type="button"
          // opens the computer's file window.
          onClick={() => inputRef.current?.click()}
          disabled={isBusy}
          aria-describedby={rulesId}
          className={buttonStyles({ variant: "outline" })}
        >
          Choose file
        </button>
      </div>

      {/* role="alert" makes a screen reader read the problem at once. */}
      {error && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      {/* the chosen file, waiting to be sent. */}
      {file && (
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-background/60 p-4">
          <div className="flex items-center gap-3">
            <FileTypeIcon fileName={file.name} />
            <div className="min-w-0">
              <p className="text-sm font-semibold break-all">{file.name}</p>
              <p className="text-xs text-muted">{formatSize(file.size)}</p>
            </div>
          </div>

          {/* the progress bar. at 100 percent the server is still checking the content. */}
          {percent !== null && (
            <div className="flex flex-col gap-1.5">
              <progress
                value={percent}
                max={100}
                aria-label="Upload progress"
                className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-accent"
              />
              <p role="status" className="text-xs text-muted">
                {percent < 100 ? `Uploading... ${percent}%` : "Checking the file..."}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={upload} disabled={isBusy} className={buttonStyles({ size: "sm" })}>
              {isBusy ? "Uploading..." : "Upload"}
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setError(null);
              }}
              disabled={isBusy}
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
