// "use client" must be the very first line. the list reacts to clicks in the browser.
"use client";

// borrows useState (remember a value).
import { useState } from "react";
// borrows the form that adds or edits a subject.
import { SubjectForm } from "@/components/admin/subject-form";
// borrows the shared button look and the "are you sure?" box.
import { buttonStyles } from "@/components/ui/button-styles";
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the shared empty, error, and loading states, and the page buttons.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { Pagination } from "@/components/ui/pagination";
// borrows the error message helper.
import { getErrorMessage } from "@/lib/api-error";
// borrows the shared table look.
import { CARD, CARD_EDGE, Pill, TablePanel, Tile, toneFor } from "@/components/admin/table-parts";
// borrows the shared admin helpers.
import { ADMIN_PAGE_SIZE, updateLookup, useAdminData } from "@/lib/admin";
// borrows the shapes of a subject and of one page.
import type { AdminSubject, Paged } from "@/types/admin";

// the columns from 1024px wide. below that, each row is a small card.
const COLUMNS = "lg:grid lg:grid-cols-[2fr_11rem_7rem_8rem_17rem] lg:items-center lg:gap-4";

/**
 * the list of all subjects, hidden ones included, with add, edit, hide, and show again.
 * there is no delete, so groups that already use a subject keep it.
 */
export function SubjectList() {
  const [page, setPage] = useState(1);
  // what the form shows: nothing (null), a new row ("new"), or the row being edited.
  const [editing, setEditing] = useState<AdminSubject | "new" | null>(null);
  // the row that asks "hide it?", and the row whose request is running.
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  // the good news and the bad news of the last action.
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, error, isLoading, reload } = useAdminData<Paged<AdminSubject>>(
    `/admin/subjects?page=${page}&limit=${ADMIN_PAGE_SIZE}`,
  );

  // opens the form, and clears the old messages.
  function openForm(target: AdminSubject | "new") {
    setNotice(null);
    setActionError(null);
    setConfirmId(null);
    setEditing(target);
  }

  // runs after a good save: the form closes and the list is loaded again.
  function handleSaved(message: string) {
    setEditing(null);
    setNotice(message);
    reload();
  }

  // hides a row, or shows it again.
  async function setActive(item: AdminSubject, isActive: boolean) {
    setBusyId(item.id);
    setNotice(null);
    setActionError(null);
    try {
      await updateLookup("subjects", item.id, { is_active: isActive });
      setNotice(isActive ? `"${item.name}" is shown again.` : `"${item.name}" is now hidden.`);
      setConfirmId(null);
      reload();
    } catch (failure) {
      setActionError(getErrorMessage(failure));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => openForm("new")} className={`${buttonStyles()} w-full sm:w-auto`}>
          + Add subject
        </button>
      </div>

      {editing !== null && (
        // "key" makes react start a fresh form when another row is chosen.
        <SubjectForm
          key={editing === "new" ? "new" : editing.id}
          subject={editing === "new" ? null : editing}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      {/* role="status" and role="alert" make screen readers read the messages. */}
      {notice && (
        <p role="status" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm wrap-break-word">
          {notice}
        </p>
      )}
      {actionError && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {actionError}
        </p>
      )}

      {error && <ErrorState title="Could not load the subjects" message={error} onRetry={reload} />}
      {!error && !data && <LoadingState />}

      {!error && data && data.meta.total === 0 && <EmptyState title="No subjects yet" message="Add the first one." />}
      {!error && data && data.meta.total > 0 && data.data.length === 0 && (
        <EmptyState title="This page is empty" action={{ label: "Go to page 1", onClick: () => setPage(1) }} />
      )}

      {!error && data && data.data.length > 0 && (
        <TablePanel
          title="Subjects"
          total={data.meta.total}
          order="A to Z"
          page={page}
          shown={data.data.length}
          pageSize={ADMIN_PAGE_SIZE}
          pager={<Pagination page={page} totalPages={data.meta.total_pages} onChange={setPage} label="Subject pages" />}
        >
          <div aria-busy={isLoading} className={`p-3 ${isLoading ? "opacity-60" : ""}`}>
            {/* the column names, only where the columns exist. */}
            <div aria-hidden="true" className={`hidden border-l-4 border-transparent px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-violet-300 ${COLUMNS}`}>
            <span>Name</span>
            <span className="text-center">Category</span>
            <span>Course code</span>
            <span className="text-center">Shown to students</span>
              <span />
            </div>
            <ul className="flex flex-col gap-2">
              {data.data.map((item) => (
                <li key={item.id} className={`${CARD} ${CARD_EDGE[item.is_active ? "green" : "gray"]} flex flex-col gap-3`}>
                  <div className={`flex flex-col items-start gap-2 ${COLUMNS}`}>
                    <div className="flex min-w-0 items-center gap-3">
                      <Tile name={item.name} seed={item.id} faded={!item.is_active} />
                      <p className={`font-semibold wrap-break-word ${item.is_active ? "" : "text-muted"}`}>{item.name}</p>
                    </div>
                    <div className="lg:text-center">
                      {item.category ? (
                        <Pill tone={toneFor(item.category)} wide>
                          {item.category}
                        </Pill>
                      ) : (
                        <span className="text-sm text-muted">No category</span>
                      )}
                    </div>
                    <p className="text-sm">
                      {item.course_code ? (
                        <span className="rounded-lg border border-line bg-background px-2 py-1 font-mono text-xs font-semibold tracking-wider text-sky-300">{item.course_code}</span>
                      ) : (
                        <span className="text-muted">No code</span>
                      )}
                    </p>
                    <div className="lg:text-center">
                      <Pill tone={item.is_active ? "green" : "gray"} dot>
                        {item.is_active ? "Visible" : "Hidden"}
                      </Pill>
                    </div>
                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      <button type="button" onClick={() => openForm(item)} aria-label={`Edit ${item.name}`} className={`${buttonStyles({ variant: "outline", size: "sm" })} w-32 whitespace-nowrap`}>
                        Edit
                      </button>
                      {item.is_active ? (
                        <button type="button" onClick={() => setConfirmId(item.id)} aria-label={`Hide ${item.name}`} className={`${buttonStyles({ variant: "ghost", size: "sm" })} w-32 whitespace-nowrap`}>
                          Hide
                        </button>
                      ) : (
                        <button type="button" disabled={busyId === item.id} onClick={() => void setActive(item, true)} aria-label={`Show ${item.name} again`} className={`${buttonStyles({ variant: "outline", size: "sm" })} w-32 whitespace-nowrap`}>
                          Show again
                        </button>
                      )}
                    </div>
                  </div>
                  {confirmId === item.id && (
                    <ConfirmBox
                      question={`Hide "${item.name}"?`}
                      detail="New groups cannot pick it. Old groups keep it."
                      cancelLabel="Keep it"
                      confirmLabel="Yes, hide"
                      busyLabel="Hiding..."
                      isBusy={busyId === item.id}
                      onCancel={() => setConfirmId(null)}
                      onConfirm={() => void setActive(item, false)}
                      tone="danger"
                    />
                  )}
                </li>
              ))}
            </ul>
          </div>
        </TablePanel>
      )}
    </div>
  );
}
