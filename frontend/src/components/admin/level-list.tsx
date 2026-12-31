// "use client" must be the very first line. the list reacts to clicks in the browser.
"use client";

// borrows useState (remember a value).
import { useState } from "react";
// borrows the form that adds or edits a level.
import { LevelForm } from "@/components/admin/level-form";
// borrows the shared button look and the "are you sure?" box.
import { buttonStyles, flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { BackIcon, EyeIcon, EyeOffIcon, PencilIcon, PlusSignIcon } from "@/components/ui/icons";
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the shared empty, error, and loading states, and the page buttons.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { Pagination } from "@/components/ui/pagination";
// borrows the error message helper.
import { getErrorMessage } from "@/lib/api-error";
// borrows the shared table look.
import { CARD, CARD_EDGE, Pill, TablePanel, Tile } from "@/components/admin/table-parts";
// borrows the shared admin helpers.
import { ADMIN_PAGE_SIZE, updateLookup, useAdminData } from "@/lib/admin";
// borrows the shapes of a level and of one page.
import type { AdminLevel, Paged } from "@/types/admin";

// the columns from 1024px wide. below that, each row is a small card.
const COLUMNS = "lg:grid lg:grid-cols-[1fr_2fr_4rem_8rem_17rem] lg:items-center lg:gap-4";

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
      // closes the question, so the failure line on the page can be seen.
      setConfirmId(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => openForm("new")} className={`${buttonStyles()} w-full sm:w-auto`}>
          <PlusSignIcon className="h-4.5 w-4.5" />
          Add level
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
        <EmptyState title="This page is empty" action={{ icon: <BackIcon className="h-4 w-4" />, label: "Go to page 1", onClick: () => setPage(1) }} />
      )}

      {!error && data && data.data.length > 0 && (
        <TablePanel
          title="Levels"
          total={data.meta.total}
          order="Menu order"
          page={page}
          shown={data.data.length}
          pageSize={ADMIN_PAGE_SIZE}
          pager={<Pagination page={page} totalPages={data.meta.total_pages} onChange={setPage} label="Level pages" />}
        >
          <div aria-busy={isLoading} className={`p-3 ${isLoading ? "opacity-60" : ""}`}>
            {/* the column names, only where the columns exist. */}
            <div aria-hidden="true" className={`hidden border-l-4 border-transparent px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-violet-300 ${COLUMNS}`}>
            <span>Name</span>
            <span>Description</span>
            <span className="text-center">Order</span>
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
                    <p className="text-sm wrap-break-word text-muted lg:text-foreground">{item.description}</p>
                    <p className="text-sm lg:text-center">
                      <span className="lg:sr-only">Order </span>
                      {item.sort_order}
                    </p>
                    <div className="lg:text-center">
                      <Pill tone={item.is_active ? "green" : "gray"} dot>
                        {item.is_active ? "Visible" : "Hidden"}
                      </Pill>
                    </div>
                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      <button type="button" onClick={() => openForm(item)} aria-label={`Edit ${item.name}`} className={`${flatButtonStyles({ variant: "outline", size: "sm" })} w-32 whitespace-nowrap`}>
                        <PencilIcon className="h-4 w-4 text-accent" />
                        Edit
                      </button>
                      {item.is_active ? (
                        <button type="button" onClick={() => setConfirmId(item.id)} aria-label={`Hide ${item.name}`} className={`${flatButtonStyles({ variant: "outline", size: "sm" })} w-32 whitespace-nowrap`}>
                          <EyeOffIcon className="h-4 w-4 text-amber-400" />
                          Hide
                        </button>
                      ) : (
                        <button type="button" disabled={busyId === item.id} onClick={() => void setActive(item, true)} aria-label={`Show ${item.name} again`} className={`${flatButtonStyles({ variant: "outline", size: "sm" })} w-32 whitespace-nowrap`}>
                          <EyeIcon className="h-4 w-4 text-emerald-400" />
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
