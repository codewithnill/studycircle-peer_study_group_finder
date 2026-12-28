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
// borrows the circle of a person. the tables show letters only, with no photo.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the shared table look.
import { CARD, CARD_EDGE, CELL, HEAD, Meter, Pill, ROW, ROW_EDGE, SmallIcon, TablePanel, Tile, type Tone } from "@/components/admin/table-parts";
// borrows the shared admin helpers and label colors.
import {
  ADMIN_PAGE_SIZE,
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
const STATUS_LOOK: Record<GroupStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "green" },
  closed: { label: "Closed", tone: "amber" },
  archived: { label: "Archived", tone: "gray" },
  removed: { label: "Removed", tone: "red" },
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
  return (
    <Pill tone={mode === "online" ? "cyan" : "violet"} icon={<SmallIcon name={mode === "online" ? "online" : "place"} />}>
      {mode === "online" ? "Online" : "In person"}
    </Pill>
  );
}

// the status label.
function StatusChip({ status }: { status: GroupStatus }) {
  return (
    <Pill tone={STATUS_LOOK[status].tone} dot>
      {STATUS_LOOK[status].label}
    </Pill>
  );
}

// the subject tile, the title, the subject and level, and the day the group was made.
function GroupName({ group }: { group: AdminGroup }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Tile name={group.subject.name} seed={group.subject.id} />
      <div className="min-w-0">
        <p className="font-semibold wrap-break-word">
          {group.title}
          {/* shown only when an admin marked the group. */}
          {group.is_flagged && <span className="ml-2 rounded-full border border-danger/45 bg-danger/15 px-2 py-0.5 text-xs text-danger">Flagged</span>}
        </p>
        <p className="text-xs text-muted">
          {group.subject.name} · {group.level?.name ?? "No level"}
        </p>
        <p className="text-xs text-muted">Created {formatDay(group.created_at)}</p>
      </div>
    </div>
  );
}

// the leader's letters and name.
function Leader({ group }: { group: AdminGroup }) {
  return (
    <div className="flex items-center gap-2">
      <UserAvatar userId={group.leader.id} name={group.leader.name} src={null} className="h-8 w-8 text-xs" />
      <span className="wrap-break-word">{group.leader.name}</span>
    </div>
  );
}

// the exam day, or words for a group without one.
function Exam({ day }: { day: string | null }) {
  if (!day) return <span className="text-muted">Not set</span>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <SmallIcon name="calendar" />
      {formatPlainDay(day)}
    </span>
  );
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
  // true while a second try is on the way. the button shows "loading..." then.
  const [subjectsRetrying, setSubjectsRetrying] = useState(false);

  // starts one more try at loading the subject list.
  function retrySubjects() {
    setSubjectsRetrying(true);
    setSubjectsAttempt((value) => value + 1);
  }

  // loads the subject list.
  useEffect(() => {
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;
    // a second try waits at least 600 milliseconds (a bit over half a second).
    // without the wait, a quick failure changes nothing on screen, and the button looks broken.
    const shortWait = new Promise((done) => setTimeout(done, subjectsAttempt > 0 ? 600 : 0));
    // allSettled() waits for both to finish, even when the request fails.
    Promise.allSettled([fetchAllSubjects(), shortWait]).then(([result]) => {
      if (ignore) return;
      // "fulfilled" means the request worked.
      if (result.status === "fulfilled") setSubjects(result.value);
      setSubjectsFailed(result.status === "rejected");
      setSubjectsRetrying(false);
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

      {/* hidden while the big card shows or the groups load, so there is only one error at a time. */}
      {subjectsFailed && !error && !isLoading && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm">
          <p className="text-danger">The subject list did not load.</p>
          <button type="button" onClick={retrySubjects} disabled={subjectsRetrying} className={buttonStyles({ variant: "outline", size: "sm" })}>
            {subjectsRetrying ? "Loading..." : "Load the list again"}
          </button>
        </div>
      )}

      {error && (
        <ErrorState
          title="Could not load the groups"
          message={error}
          onRetry={() => {
            // loads the groups again, and the subject list too when it also failed.
            reload();
            if (subjectsFailed) retrySubjects();
          }}
        />
      )}
      {!error && !data && <LoadingState />}

      {!error && data && (
        <>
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
            <TablePanel
              title="Groups"
              total={data.meta.total}
              order="Newest first"
              page={page}
              shown={data.data.length}
              pageSize={ADMIN_PAGE_SIZE}
              pager={<Pagination page={page} totalPages={data.meta.total_pages} onChange={(next) => go({ page: next })} label="Groups pages" />}
            >
              <div aria-busy={isLoading} className={isLoading ? "opacity-60" : ""}>
                {/* cards below 1024px. */}
                <ul className="flex flex-col gap-3 p-3 lg:hidden">
                  {data.data.map((group) => (
                    <li key={group.id} className={`${CARD} ${CARD_EDGE[STATUS_LOOK[group.status].tone]} flex flex-col gap-3 text-sm`}>
                      <GroupName group={group} />
                      <div className="flex flex-wrap gap-2">
                        <ModeChip mode={group.mode} />
                        <StatusChip status={group.status} />
                      </div>
                      <Leader group={group} />
                      <Meter used={group.member_count} max={group.max_size} />
                      <p className="text-xs">
                        Exam <Exam day={group.exam_date} />
                      </p>
                    </li>
                  ))}
                </ul>

                {/* a table from 1024px. */}
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full border-separate border-spacing-x-0 border-spacing-y-2 px-3 text-left text-sm">
                    <caption className="sr-only">Groups, newest first</caption>
                    <thead>
                      <tr>
                        <th scope="col" className={HEAD}>Group</th>
                        <th scope="col" className={HEAD}>Leader</th>
                        <th scope="col" className={`${HEAD} text-center`}>Mode</th>
                        <th scope="col" className={HEAD}>Members</th>
                        <th scope="col" className={HEAD}>Exam</th>
                        <th scope="col" className={`${HEAD} text-center`}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.data.map((group) => (
                        <tr key={group.id} className={`${ROW} ${ROW_EDGE[STATUS_LOOK[group.status].tone]}`}>
                          <td className={CELL}>
                            <GroupName group={group} />
                          </td>
                          <td className={CELL}>
                            <Leader group={group} />
                          </td>
                          <td className={`${CELL} text-center`}>
                            <ModeChip mode={group.mode} />
                          </td>
                          <td className={CELL}>
                            <Meter used={group.member_count} max={group.max_size} />
                          </td>
                          <td className={CELL}>
                            <Exam day={group.exam_date} />
                          </td>
                          <td className={`${CELL} text-center`}>
                            <StatusChip status={group.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </TablePanel>
          )}
        </>
      )}
    </div>
  );
}
