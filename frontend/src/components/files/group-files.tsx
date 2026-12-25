// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
// useEffectEvent keeps a function fresh for an effect without making the effect run again.
import { useEffect, useEffectEvent, useState } from "react";
// borrows one row of the list, the "select all" line, and the upload box.
import { FileRow } from "@/components/files/file-row";
import { FileSelectionBar, type BulkDeleteResult } from "@/components/files/file-selection-bar";
import { FileUpload } from "@/components/files/file-upload";
// borrows the shared states and page buttons.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { Pagination } from "@/components/ui/pagination";
// borrows the hook that notices a return to this tab.
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the error helpers and the list call.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
import { listGroupFiles } from "@/lib/group-files";
// borrows the shape of the reply. "import type" loads no running code.
import type { GroupFilesReply } from "@/types/group-file";

// the answer of the last load, with the page it belongs to.
type Result =
  | { page: number; status: "ready"; reply: GroupFilesReply }
  | { page: number; status: "error"; message: string };

// one short message above the list, good news or bad news.
type Notice = { tone: "good" | "bad"; text: string };

// the props: the group, and what to tell the group page.
type GroupFilesProps = {
  groupId: number;
  // an archived group is kept for history, so it takes no new files.
  isArchived: boolean;
  // runs when the person has lost access.
  onLost: () => void;
  // runs when the group itself may have changed.
  onGroupChanged: () => void;
};

/**
 * the whole "Files" tab: the upload box, the list of files, and the page buttons.
 */
export function GroupFiles({ groupId, isArchived, onLost, onGroupChanged }: GroupFilesProps) {
  // the page on screen. it starts at 1 after a reload.
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  // grows on each reload, so the effect below runs again.
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);

  // true after "Delete multiple" is pressed, so the checkboxes show.
  const [isSelecting, setIsSelecting] = useState(false);
  // the ids of the ticked files.
  const [selected, setSelected] = useState<number[]>([]);
  // true while the ticked files are being deleted.
  const [isDeleting, setIsDeleting] = useState(false);

  // safety: a 404 for the list means this person may not see the files any more.
  const reportLost = useEffectEvent(() => onLost());

  // loads one page of files.
  useEffect(() => {
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;

    listGroupFiles(groupId, page)
      .then((reply) => {
        if (ignore) return;
        // the last file of a later page was deleted, so the page before it is shown.
        if (reply.data.length === 0 && page > 1) {
          setPage(Math.max(1, reply.meta.total_pages));
          return;
        }
        setResult({ page, status: "ready", reply });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        if (getErrorStatus(error) === 404) {
          reportLost();
          return;
        }
        // a failed quiet refresh keeps the list already on screen.
        setResult((old) =>
          old?.page === page && old.status === "ready"
            ? old
            : { page, status: "error", message: getErrorMessage(error) },
        );
      });

    return () => {
      ignore = true;
    };
  }, [groupId, page, attempt]);

  // loads the list again without the spinner.
  function refresh() {
    setAttempt((value) => value + 1);
  }

  // checks again when the person comes back to this tab, so new files show.
  useRefreshOnReturn(refresh);

  // only an answer for the page on screen counts.
  const current = result?.page === page ? result : null;
  const reply = current?.status === "ready" ? current.reply : null;

  // the files of this page that the person may delete.
  const deletableIds = reply ? reply.data.filter((file) => file.can_delete).map((file) => file.id) : [];
  // only ticks of files that are still on screen count, so a hidden file is never deleted.
  const selectedIds = deletableIds.filter((id) => selected.includes(id));

  // ticks or clears one file.
  function selectFile(fileId: number, isOn: boolean) {
    setSelected((current) => (isOn ? [...current, fileId] : current.filter((id) => id !== fileId)));
  }

  // shows or hides the checkboxes. old ticks are always cleared.
  function changeSelecting(isOn: boolean) {
    setSelected([]);
    setIsSelecting(isOn);
  }

  // shows how the "delete selected" run ended, and loads the list again.
  function finishBulkDelete({ deleted, problem }: BulkDeleteResult) {
    setIsDeleting(false);
    const summary = deleted === 1 ? "1 file was deleted." : `${deleted} files were deleted.`;
    if (problem) {
      setNotice({ tone: "bad", text: deleted > 0 ? `${summary} ${problem}` : problem });
      // the group may have changed, for example it was archived.
      onGroupChanged();
    } else {
      // all went well, so the checkboxes are put away.
      changeSelecting(false);
      setNotice({ tone: "good", text: summary });
    }
    refresh();
  }

  // moves to another page and clears the old message and ticks.
  function goToPage(next: number) {
    // the page stays while files are being deleted.
    if (isDeleting) return;
    setSelected([]);
    setNotice(null);
    setPage(next);
  }

  return (
    <div className="flex flex-col gap-5">
      {isArchived ? (
        <p className="rounded-2xl border border-line bg-surface/70 px-4 py-3 text-sm text-muted">
          This group is archived. Files can be downloaded, but not added or deleted.
        </p>
      ) : (
        <FileUpload
          groupId={groupId}
          onUploaded={(message) => {
            setNotice({ tone: "good", text: message });
            // the newest file is on the first page.
            setPage(1);
            refresh();
          }}
          onLost={onLost}
          onArchived={(message) => {
            setNotice({ tone: "bad", text: message });
            // the group page learns that the group is archived, and this tab follows.
            onGroupChanged();
            refresh();
          }}
        />
      )}

      {/* "status" is read calmly, and "alert" is read at once. */}
      {notice && (
        <p
          role={notice.tone === "good" ? "status" : "alert"}
          className={`rounded-xl border px-4 py-3 text-sm wrap-break-word ${
            notice.tone === "good"
              ? "border-accent/40 bg-accent/10 text-accent"
              : "border-danger/40 bg-danger/5 text-danger"
          }`}
        >
          {notice.text}
        </p>
      )}

      {!current && <LoadingState label="Loading the files..." />}

      {current?.status === "error" && (
        <ErrorState
          title="Could not load the files"
          message={current.message}
          onRetry={() => {
            // shows the spinner again, then asks once more.
            setResult(null);
            refresh();
          }}
        />
      )}

      {reply && reply.meta.total === 0 && (
        <EmptyState
          title="No files yet"
          message={isArchived ? "No file was shared in this group." : "Share the first study file with your group."}
        />
      )}

      {/* this shows only when there is something to delete, or while choosing. */}
      {(deletableIds.length > 0 || isSelecting) && (
        <FileSelectionBar
          deletableIds={deletableIds}
          selectedIds={selectedIds}
          isDeleting={isDeleting}
          isSelecting={isSelecting}
          onSelectingChange={changeSelecting}
          onSelectAll={(isOn) => setSelected(isOn ? deletableIds : [])}
          onStart={() => {
            setNotice(null);
            setIsDeleting(true);
          }}
          onGone={(fileId) => selectFile(fileId, false)}
          onFinish={finishBulkDelete}
        />
      )}

      {reply && reply.data.length > 0 && (
        <ul aria-label="Group files" className="flex flex-col gap-3">
          {reply.data.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              isSelected={selectedIds.includes(file.id)}
              hasSelectColumn={isSelecting && deletableIds.length > 0}
              isLocked={isDeleting}
              onSelect={(isOn) => selectFile(file.id, isOn)}
              onDeleted={(fileName) => {
                setNotice({ tone: "good", text: `"${fileName}" was deleted.` });
                refresh();
              }}
              onOutOfDate={(message) => {
                setNotice({ tone: "bad", text: message });
                onGroupChanged();
                refresh();
              }}
            />
          ))}
        </ul>
      )}

      {/* the page buttons. they draw nothing when there is only one page. */}
      {reply && (
        <Pagination page={page} totalPages={reply.meta.total_pages} onChange={goToPage} label="Group file pages" />
      )}
    </div>
  );
}
