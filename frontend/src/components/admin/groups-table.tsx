// "use client" must be the very first line. the table reacts to clicks in the browser.
"use client";

// borrows useEffect (run code after a draw) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows two next.js hooks: useRouter changes the address, and useSearchParams reads its "?a=1" part.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared empty, error, and loading states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the shared page buttons and dropdown.
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
// borrows the shared admin helpers and label colors.
import {
  ADMIN_PAGE_SIZE,
  CHIP,
  CHIP_CYAN,
  CHIP_PLAIN,
  CHIP_RED,
  CHIP_VIOLET,
  fetchAllSubjects,
  formatDay,
  formatPlainDay,
  readPage,
  useAdminData,
} from "@/lib/admin";
// borrows the shapes used here.
import type { AdminGroup, AdminSubject, GroupStatus, Paged } from "@/types/admin";

// the choices of the status dropdown.
const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
  { value: "archived", label: "Archived" },
  { value: "removed", label: "Removed" },
];

// the word and color of each status.
const STATUS_LOOK: Record<GroupStatus, { label: string; color: string }> = {
  active: { label: "Active", color: CHIP_CYAN },
  closed: { label: "Closed", color: CHIP_PLAIN },
  archived: { label: "Archived", color: CHIP_PLAIN },
  removed: { label: "Removed", color: CHIP_RED },
};

// the filters as they are kept in the address. "" means "no filter".
type Filters = { status: string; subjectId: string; page: number };

/**
 * writes the filters as an address.
 */
function toAddress({ status, subjectId, page }: Filters): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (subjectId) params.set("subject_id", subjectId);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/groups?${query}` : "/admin/groups";
}

// the mode label: cyan for online, violet for in person.
function ModeChip({ mode }: { mode: AdminGroup["mode"] }) {
  return <span className={`${CHIP} ${mode === "online" ? CHIP_CYAN : CHIP_VIOLET}`}>{mode === "online" ? "Online" : "In person"}</span>;
}

// the status label, with a red "flagged" label beside it when an admin marked the group.
function StatusChips({ group }: { group: AdminGroup }) {
  const look = STATUS_LOOK[group.status];
  return (
    <span className="flex flex-wrap gap-2">
      <span className={`${CHIP} ${look.color}`}>{look.label}</span>
      {group.is_flagged && <span className={`${CHIP} ${CHIP_RED}`}>Flagged</span>}
    </span>
  );
}

// the exam day, or words for a group without one.
function examText(day: string | null): string {
  return day ? formatPlainDay(day) : "Not set";
}

/**
 * the groups table with a status filter, a subject filter, and pages.
 * there is no search box, because the backend offers none for groups.
 */
export function GroupsTable() {
  const router = useRouter();
  const params = useSearchParams();

  // reads the filters. safety: only known words and plain digits are passed on to the api.
  const rawStatus = params.get("status") ?? "";
  const rawSubject = params.get("subject_id") ?? "";
  const filters: Filters = {
    status: STATUS_OPTIONS.some((option) => option.value === rawStatus) ? rawStatus : "",
    subjectId: /^[1-9]\d{0,8}$/.test(rawSubject) ? rawSubject : "",
    page: readPage(params.get("page")),
  };
  const { status, subjectId, page } = filters;

  // every subject, for the dropdown.
  const [subjects, setSubjects] = useState<AdminSubject[]>([]);
  const [subjectsFailed, setSubjectsFailed] = useState(false);
  // grows on "load the list again".
  const [subjectsAttempt, setSubjectsAttempt] = useState(0);

  // loads the subject list.
  useEffect(() => {
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;
    fetchAllSubjects()
      .then((list) => {
        if (ignore) return;
        setSubjects(list);
        setSubjectsFailed(false);
      })
      .catch(() => {
        if (!ignore) setSubjectsFailed(true);
      });
    return () => {
      ignore = true;
    };
  }, [subjectsAttempt]);

  // asks the api for one page of groups.
  const apiParams = new URLSearchParams({ page: String(page), limit: String(ADMIN_PAGE_SIZE) });
  if (status) apiParams.set("status", status);
  if (subjectId) apiParams.set("subject_id", subjectId);
  const { data, error, isLoading, reload } = useAdminData<Paged<AdminGroup>>(`/admin/groups?${apiParams.toString()}`);

  // puts new filters into the address.
  function go(changes: Partial<Filters>) {
    router.push(toAddress({ ...filters, ...changes }), { scroll: false });
  }

  // a hidden subject stays in the filter, because old groups still use it.
  const subjectOptions = subjects.map((subject) => ({
    value: String(subject.id),
    label: subject.is_active ? subject.name : `${subject.name} (hidden)`,
  }));

  return (
    <div className="flex flex-col gap-4">
      {/* the two filters: stacked on phones, side by side from 768px. */}
      <div className="grid gap-4 rounded-2xl border border-line bg-surface/70 p-4 md:grid-cols-2">
        <Select id="group-status" label="Status" options={STATUS_OPTIONS} value={status} placeholder="All statuses" emptyOptionLabel="All statuses" onChange={(value) => go({ status: value, page: 1 })} />
        <Select id="group-subject" label="Subject" options={subjectOptions} value={subjectId} placeholder="All subjects" emptyOptionLabel="All subjects" onChange={(value) => go({ subjectId: value, page: 1 })} />
      </div>

      {subjectsFailed && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm">
          <p className="text-danger">The subject list did not load.</p>
          <button type="button" onClick={() => setSubjectsAttempt((value) => value + 1)} className={buttonStyles({ variant: "outline", size: "sm" })}>
            Load the list again
          </button>
        </div>
      )}

      {error && <ErrorState title="Could not load the groups" message={error} onRetry={reload} />}
      {!error && !data && <LoadingState />}

      {!error && data && (
        <>
          <p role="status" className="text-sm text-muted">
            {data.meta.total} {data.meta.total === 1 ? "group" : "groups"}
          </p>

          {data.meta.total === 0 && (
            <EmptyState
              title="No groups found"
              message="Try fewer filters."
              action={status || subjectId ? { label: "Clear filters", onClick: () => go({ status: "", subjectId: "", page: 1 }) } : undefined}
            />
          )}

          {data.meta.total > 0 && data.data.length === 0 && (
            <EmptyState title="This page has no groups" action={{ label: "Go to page 1", onClick: () => go({ page: 1 }) }} />
          )}

          {data.data.length > 0 && (
            <div aria-busy={isLoading} className={isLoading ? "opacity-60" : ""}>
              {/* cards below 1024px. */}
              <ul className="flex flex-col gap-3 lg:hidden">
                {data.data.map((group) => (
                  <li key={group.id} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface/70 p-4">
                    <p className="font-semibold wrap-break-word">{group.title}</p>
                    <p className="text-xs text-muted">
                      {group.subject.name} · {group.level.name}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <ModeChip mode={group.mode} />
                      <StatusChips group={group} />
                    </div>
                    <p className="text-sm">Led by {group.leader.name}</p>
                    <p className="text-xs text-muted">
                      {group.member_count} of {group.max_size} members · Exam {examText(group.exam_date)} · Created {formatDay(group.created_at)}
                    </p>
                  </li>
                ))}
              </ul>

              {/* a table from 1024px. */}
              <div className="hidden overflow-x-auto rounded-2xl border border-line bg-surface/70 lg:block">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Groups, newest first</caption>
                  <thead className="text-xs uppercase tracking-wider text-muted">
                    <tr className="border-b border-line">
                      {["Group", "Leader", "Mode", "Members", "Exam", "Status", "Created"].map((heading) => (
                        <th key={heading} scope="col" className="px-4 py-3 font-semibold">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.data.map((group) => (
                      <tr key={group.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold wrap-break-word">{group.title}</p>
                          <p className="text-xs text-muted">
                            {group.subject.name} · {group.level.name}
                          </p>
                        </td>
                        <td className="px-4 py-3">{group.leader.name}</td>
                        <td className="px-4 py-3">
                          <ModeChip mode={group.mode} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {group.member_count} of {group.max_size}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">{examText(group.exam_date)}</td>
                        <td className="px-4 py-3">
                          <StatusChips group={group} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDay(group.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <Pagination page={page} totalPages={data.meta.total_pages} onChange={(next) => go({ page: next })} label="Groups pages" />
        </>
      )}
    </div>
  );
}
