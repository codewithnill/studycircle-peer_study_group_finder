// "use client" must be the very first line. this part reacts to clicks and dropped files in the browser.
"use client";

// useId makes an id that is different on every page. useRef keeps a link to an element.
// useState remembers a value between draws.
import { type ChangeEvent, type DragEvent, useId, useRef, useState } from "react";
// borrows the type drawing of a file.
import { FileTypeIcon } from "@/components/files/file-type-icon";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the drawings of the buttons.
import { CloseIcon, FolderPlusIcon, UploadIcon } from "@/components/ui/icons";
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

// how many files can wait in the box at the same time.
// it matches the server, which accepts 10 uploads in one minute.
const MAX_FILES_AT_ONCE = 10;

// the server's text for an archived group. it must stay the same as the backend message.
const ARCHIVED_MESSAGE = "Files cannot be changed in an archived group";

// one chosen file that waits in the box.
type Item = {
  // a text that tells two files apart: the name, the size, and the last change time.
  key: string;
  file: File;
  // why this file cannot be sent (wrong type, too big, empty, already shared), or null.
  problem: string | null;
  // why the last try to send it failed, or null.
  failure: string | null;
  // null while it waits. a number is the percent sent so far.
  percent: number | null;
};

// the props: the group, and what to tell the parent.
type FileUploadProps = {
  groupId: number;
  // runs after one or more good uploads, with a short message about them.
  onUploaded: (message: string) => void;
  // runs when the server says the person is not a member any more.
  onLost: () => void;
  // runs when the server says the group is archived.
  onArchived: (message: string) => void;
};

/**
 * the upload box. up to 10 files are dropped or chosen first, shown by name, and sent after "Upload".
 * the server takes one file per request, so the files are sent one after another.
 */
export function FileUpload({ groupId, onUploaded, onLost, onArchived }: FileUploadProps) {
  // the files that wait in the box.
  const [items, setItems] = useState<Item[]>([]);
  // a message about the whole box, for example too many files.
  const [error, setError] = useState<string | null>(null);
  // true while files are being sent.
  const [isBusy, setIsBusy] = useState(false);
  // true while a file is held over the box, so the box can light up.
  const [isDragging, setIsDragging] = useState(false);
  // a link to the hidden file box.
  const inputRef = useRef<HTMLInputElement>(null);
  // the ids that link the texts to the elements.
  const titleId = useId();
  const rulesId = useId();

  // the files that passed the checks, so they can be sent.
  const sendable = items.filter((item) => item.problem === null);

  // changes some fields of one waiting file.
  function updateItem(key: string, change: Partial<Item>) {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }

  // takes one file out of the box.
  function removeItem(key: string) {
    setError(null);
    setItems((current) => current.filter((item) => item.key !== key));
  }

  // adds the newly chosen files to the ones already waiting.
  function chooseFiles(files: FileList | null) {
    // nothing changes while an upload runs, or when the file window was closed with no file.
    if (isBusy || !files || files.length === 0) return;

    const next = [...items];
    let leftOut = 0;
    for (const file of Array.from(files)) {
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      // the same file chosen twice is kept once.
      if (next.some((item) => item.key === key)) continue;
      // the box is full, so the rest is only counted.
      if (next.length >= MAX_FILES_AT_ONCE) {
        leftOut += 1;
        continue;
      }
      next.push({ key, file, problem: checkChosenFile(file), failure: null, percent: null });
    }

    setItems(next);
    setError(
      leftOut > 0
        ? `You can upload ${MAX_FILES_AT_ONCE} files at once. ${leftOut} ${leftOut === 1 ? "file was" : "files were"} not added.`
        : null,
    );
  }

  // runs after files are picked in the computer's file window.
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

  // runs when the files are let go over the box.
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    chooseFiles(event.dataTransfer.files);
  }

  // sends the waiting files, one after another.
  async function upload() {
    if (isBusy || sendable.length === 0) return;
    setIsBusy(true);
    setError(null);
    // the names of the files that arrived.
    const sent: string[] = [];

    for (const item of sendable) {
      updateItem(item.key, { percent: 0, failure: null });
      try {
        await uploadGroupFile(groupId, item.file, (percent) => updateItem(item.key, { percent }));
        sent.push(item.file.name);
        // a sent file leaves the box. it now shows in the list below.
        removeItem(item.key);
      } catch (uploadError) {
        const status = getErrorStatus(uploadError);
        // 404: the person was removed, or the group is gone. nothing else can be sent.
        if (status === 404) {
          onLost();
          return;
        }
        const message = uploadErrorMessage(uploadError);
        // 409 for an archived group: the parent shows it, because this box will disappear.
        // the whole text is compared, because a file name can also hold the word "archived".
        if (status === 409 && message === ARCHIVED_MESSAGE) {
          onArchived(message);
          return;
        }
        // any other 409 means the file is already shared. sending it again cannot work.
        if (status === 409) {
          updateItem(item.key, { percent: null, problem: message });
          continue;
        }
        // the file stays in the box, so it can be sent again.
        updateItem(item.key, { percent: null, failure: message });
        // 429: the server refuses more for now, so the rest waits in the box.
        if (status === 429) {
          setError(message);
          break;
        }
      }
    }

    setIsBusy(false);
    // the parent loads the list again, only when something arrived.
    if (sent.length === 1) onUploaded(`"${sent[0]}" was uploaded.`);
    else if (sent.length > 1) onUploaded(`${sent.length} files were uploaded.`);
  }

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-5 sm:p-6"
    >
      <div className="flex flex-col gap-2">
        <h2 id={titleId} className="font-display text-lg font-semibold">
          Share files
        </h2>
        {/* the rules are shown before anything is chosen. */}
        <div id={rulesId} className="flex flex-col gap-2">
          <p className="self-start rounded-xl border border-accent/40 bg-accent/10 px-3 py-1.5 text-sm font-semibold text-accent">
            You can upload up to {MAX_FILES_AT_ONCE} files at once.
          </p>
          <p className="text-sm text-muted">PDF, PNG, JPEG, DOCX, PPTX, TXT, or ZIP. Up to 10 MB each.</p>
          <p className="text-sm text-muted">
            A ZIP cannot have a password, another ZIP, or programs inside. A file already shared here is not added again.
          </p>
        </div>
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
        <p className="hidden text-sm text-muted sm:block">Drag files here, or</p>
        {/* the real file box is hidden, because its own look cannot be styled. */}
        <input
          ref={inputRef}
          type="file"
          // "multiple" lets the file window select more than one file.
          multiple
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
          // only the icon has a color, so the button stays calm. the "!" makes a class win over the shared button classes.
          className={`${buttonStyles({ variant: "outline" })} rounded-md!`}
        >
          <FolderPlusIcon className="h-4 w-4 text-primary" />
          Choose files
        </button>
      </div>

      {/* role="alert" makes a screen reader read the problem at once. */}
      {error && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      {/* the chosen files, waiting to be sent. */}
      {items.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold">
            {items.length} of {MAX_FILES_AT_ONCE} files chosen
          </p>

          <ul aria-label="Chosen files" className="flex flex-col gap-2">
            {items.map((item) => (
              <li key={item.key} className="flex flex-col gap-2 rounded-xl border border-line bg-background/60 p-3">
                <div className="flex items-center gap-3">
                  <FileTypeIcon fileName={item.file.name} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold break-all">{item.file.name}</p>
                    <p className="text-xs text-muted">{formatSize(item.file.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    disabled={isBusy}
                    aria-label={`Remove ${item.file.name}`}
                    className={`${buttonStyles({ variant: "outline", size: "sm" })} rounded-md!`}
                  >
                    <CloseIcon className="h-4 w-4 text-danger" />
                    Remove
                  </button>
                </div>

                {/* a file that is refused, or whose upload failed, says why. */}
                {(item.problem ?? item.failure) && (
                  <p role="alert" className="text-sm text-danger">
                    {item.problem ?? item.failure}
                  </p>
                )}

                {/* the progress bar. at 100 percent the server is still checking the content. */}
                {item.percent !== null && (
                  <div className="flex flex-col gap-1.5">
                    <progress
                      value={item.percent}
                      max={100}
                      aria-label={`Upload progress of ${item.file.name}`}
                      className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-accent"
                    />
                    <p role="status" className="text-xs text-muted">
                      {item.percent < 100 ? `Uploading... ${item.percent}%` : "Checking the file..."}
                    </p>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={upload}
              disabled={isBusy || sendable.length === 0}
              // the main action of this box keeps the filled look.
              className={`${buttonStyles({ size: "sm" })} rounded-md!`}
            >
              <UploadIcon className="h-4 w-4" />
              {isBusy ? "Uploading..." : sendable.length === 1 ? "Upload 1 file" : `Upload ${sendable.length} files`}
            </button>
            <button
              type="button"
              onClick={() => {
                setItems([]);
                setError(null);
              }}
              disabled={isBusy}
              className={`${buttonStyles({ variant: "outline", size: "sm" })} rounded-md!`}
            >
              <CloseIcon className="h-4 w-4 text-danger" />
              Clear all
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
