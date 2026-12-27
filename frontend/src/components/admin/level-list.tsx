// "use client" must be the very first line. the list reacts to clicks in the browser.
"use client";

// borrows useState (remember a value).
import { useState } from "react";
// borrows the form that adds or edits a level.
import { LevelForm } from "@/components/admin/level-form";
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
// borrows the shared admin helpers.
import { ADMIN_PAGE_SIZE, CHIP, CHIP_PLAIN, updateLookup, useAdminData } from "@/lib/admin";
// borrows the shapes of a level and of one page.
import type { AdminLevel, Paged } from "@/types/admin";

// the columns from 768px wide. below that, each row is a small card.
const COLUMNS = "md:grid md:grid-cols-[1fr_3fr_5rem_14rem] md:items-center md:gap-4";

/**
 * the list of all levels, hidden ones included, with add, edit, hide, and show again.
 * there is no delete, so groups that already use a level keep it.
 */
export function LevelList() {
  const [page, setPage] = useState(1);
  // what the form shows: nothing (null), a new row ("new"), or the row being edited.
  const [editing, setEditing] = useState<AdminLevel | "new" | null>(null);
  // the row that asks "hide it?", and the row whose request is running.
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  // the good news and the bad news of the last action.
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, error, isLoading, reload } = useAdminData<Paged<AdminLevel>>(
    `/admin/levels?page=${page}&limit=${ADMIN_PAGE_SIZE}`,
  );

  // opens the form, and clears the old messages.
  function openForm(target: AdminLevel | "new") {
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
  async function setActive(item: AdminLevel, isActive: boolean) {
    setBusyId(item.id);
    setNotice(null);
    setActionError(null);
    try {
      await updateLookup("levels", item.id, { is_active: isActive });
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
          + Add level
        </button>
      </div>

      {editing !== null && (
        // "key" makes react start a fresh form when another row is chosen.
        <LevelForm
          key={editing === "new" ? "new" : editing.id}
          level={editing === "new" ? null : editing}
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

      {error && <ErrorState title="Could not load the levels" message={error} onRetry={reload} />}
      {!error && !data && <LoadingState />}

      {!error && data && data.meta.total === 0 && <EmptyState title="No levels yet" message="Add the first one." />}
      {!error && data && data.meta.total > 0 && data.data.length === 0 && (
        <EmptyState title="This page is empty" action={{ label: "Go to page 1", onClick: () => setPage(1) }} />
      )}

      {!error && data && data.data.length > 0 && (
        <div aria-busy={isLoading} className={`overflow-hidden rounded-2xl border border-line bg-surface/70 ${isLoading ? "opacity-60" : ""}`}>
          {/* the column names, only where the columns exist. */}
          <div aria-hidden="true" className={`hidden border-b border-line px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted ${COLUMNS}`}>
            <span>Name</span>
            <span>Description</span>
            <span>Order</span>
            <span />
          </div>
          <ul className="divide-y divide-line">
            {data.data.map((item) => (
              <li key={item.id} className="flex flex-col gap-3 p-4">
                <div className={`flex flex-col gap-2 ${COLUMNS}`}>
                  {/* a hidden row is faded and also says "hidden", so fading is not the only sign. */}
                  <p className="font-semibold wrap-break-word">
                    <span className={item.is_active ? "" : "text-muted"}>{item.name}</span>
                    {!item.is_active && <span className={`${CHIP} ${CHIP_PLAIN} ml-2`}>Hidden</span>}
                  </p>
                  <p className="text-sm wrap-break-word text-muted md:text-foreground">{item.description}</p>
                  <p className="text-sm text-muted md:text-foreground">
                    <span className="md:sr-only">Order </span>
                    {item.sort_order}
                  </p>
                  <div className="flex flex-wrap gap-2 md:justify-end">
                    <button type="button" onClick={() => openForm(item)} aria-label={`Edit ${item.name}`} className={buttonStyles({ variant: "outline", size: "sm" })}>
                      Edit
                    </button>
                    {item.is_active ? (
                      <button type="button" onClick={() => setConfirmId(item.id)} aria-label={`Hide ${item.name}`} className={buttonStyles({ variant: "ghost", size: "sm" })}>
                        Hide
                      </button>
                    ) : (
                      <button type="button" disabled={busyId === item.id} onClick={() => void setActive(item, true)} aria-label={`Show ${item.name} again`} className={buttonStyles({ variant: "outline", size: "sm" })}>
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
      )}

      {data && <Pagination page={page} totalPages={data.meta.total_pages} onChange={setPage} label="Level pages" />}
    </div>
  );
}
