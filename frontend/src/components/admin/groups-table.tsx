// "use client" must be the very first line. the table reacts to clicks in the browser.
"use client";

// borrows useEffect (run code after a draw) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows two next.js hooks: useRouter changes the address, and useSearchParams reads its "?a=1" part.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the shared button look.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the shared empty, error, and loading states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the shared page buttons and dropdown.
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
// borrows the name of a person, which opens the profile and shows a card on hover.
import { PersonLink } from "@/components/admin/user-hover-card";
// borrows the arrow button with its short list of actions.
import { ActionMenu, type MenuItem } from "@/components/admin/action-menu";
// borrows the small pictures of the menu rows.
import { QuestionsIcon, RestoreIcon, UnflagIcon } from "@/components/admin/menu-icons";
// borrows the "are you sure?" popup and the shape of its question.
import { ModerationDialog, type ModerationQuestion } from "@/components/admin/moderation-dialog";
// borrows the popup that lists the join questions of a group.
import { JoinQuestionsDialog } from "@/components/admin/join-questions-dialog";
// borrows the words and requests of the four group actions.
import { flagGroupQuestion, removeGroupQuestion, restoreGroupQuestion, unflagGroupQuestion } from "@/lib/moderation";
// borrows the shared table look.
import { CARD, CARD_EDGE, CELL, HEAD, Meter, Pill, ROW, ROW_EDGE, SmallIcon, TablePanel, Tile, type Tone } from "@/components/admin/table-parts";
// borrows the shared admin helpers and label colors.
import {
  ADMIN_PAGE_SIZE,
  GROUP_SEARCH_MAX,
  fetchAllSubjects,
  formatDay,
  formatPlainDay,
  readPage,
  useAdminData,
} from "@/lib/admin";
// borrows the shared text box with a label.
import { FormField } from "@/components/ui/form-field";
// borrows the shapes used here.
import type { AdminGroup, AdminSubject, GroupStatus, Paged } from "@/types/admin";
// borrows the small drawings of the buttons.
import { BackIcon, RetryIcon, FlagIcon, TrashIcon } from "@/components/ui/icons";

// how long typing must pause before the search runs, in milliseconds.
const TYPING_PAUSE_MS = 400;

// the choices of the status dropdown.
const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
  { value: "archived", label: "Archived" },
  { value: "removed", label: "Removed" },
];

// the one choice of the flag dropdown. the empty choice shows every group.
const FLAG_OPTIONS = [{ value: "true", label: "Flagged only" }];

// the word and color of each status.
const STATUS_LOOK: Record<GroupStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "green" },
  closed: { label: "Closed", tone: "amber" },
  archived: { label: "Archived", tone: "gray" },
  removed: { label: "Removed", tone: "red" },
};

// the filters as they are kept in the address. "" means "no filter".
type Filters = { q: string; status: string; subjectId: string; flagged: string; page: number };

/**
 * writes the filters as an address.
 */
function toAddress({ q, status, subjectId, flagged, page }: Filters): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (subjectId) params.set("subject_id", subjectId);
  if (flagged) params.set("flagged", flagged);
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

// the leader's letters and name, linked to the profile.
function Leader({ group }: { group: AdminGroup }) {
  return (
    <div>
      <PersonLink person={group.leader} />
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
 * the groups table with a search box, a status filter, a subject filter, a flag filter, and pages.
 * the address holds them all, so a refresh or the back button keeps them.
 */
export function GroupsTable() {
  const router = useRouter();
  const params = useSearchParams();

  // reads the filters. safety: only known words and plain digits are passed on to the api.
  const rawStatus = params.get("status") ?? "";
  const rawSubject = params.get("subject_id") ?? "";
  const filters: Filters = {
    q: (params.get("q") ?? "").trim().slice(0, GROUP_SEARCH_MAX),
    status: STATUS_OPTIONS.some((option) => option.value === rawStatus) ? rawStatus : "",
    subjectId: /^[1-9]\d{0,8}$/.test(rawSubject) ? rawSubject : "",
    flagged: params.get("flagged") === "true" ? "true" : "",
    page: readPage(params.get("page")),
  };
  const { q, status, subjectId, flagged, page } = filters;

  // the words in the search box.
  const [text, setText] = useState(q);
  // the search word that this box put into the address last.
  const [sent, setSent] = useState(q);
  // the search word seen on the last draw.
  const [seen, setSeen] = useState(q);

  // when the address changes from outside (for example the back button), the box follows it.
  if (seen !== q) {
    setSeen(q);
    if (q !== sent) {
      setText(q);
      setSent(q);
    }
  }

  // runs the search after a short pause in typing.
  useEffect(() => {
    const next = text.trim();
    if (next === q) return;
    const timer = window.setTimeout(() => {
      setSent(next);
      // replace() does not add a history step, so "back" does not walk through every letter.
      router.replace(toAddress({ q: next, status, subjectId, flagged, page: 1 }), { scroll: false });
    }, TYPING_PAUSE_MS);
    // a new letter cancels the earlier timer.
    return () => window.clearTimeout(timer);
  }, [text, q, status, subjectId, flagged, router]);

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
  if (q) apiParams.set("q", q);
  if (status) apiParams.set("status", status);
  if (subjectId) apiParams.set("subject_id", subjectId);
  if (flagged) apiParams.set("flagged", flagged);
  const { data, error, isLoading, reload } = useAdminData<Paged<AdminGroup>>(`/admin/groups?${apiParams.toString()}`);

  // the question in the popup, or null while the popup is closed.
  const [question, setQuestion] = useState<ModerationQuestion | null>(null);
  // the group whose questions are on screen, or null while that popup is closed.
  const [questionsGroup, setQuestionsGroup] = useState<AdminGroup | null>(null);
  // a short line after an action, for example "Rafi was suspended."
  const [notice, setNotice] = useState("");

  // opens the popup and clears the old line.
  function ask(next: ModerationQuestion) {
    setNotice("");
    setQuestion(next);
  }

  // runs after the server answered: closes the popup, says what happened, and loads the list again.
  function handleDone(message: string) {
    setQuestion(null);
    setNotice(message);
    reload();
  }

  // every row gets the arrow menu. a removed group can only be restored or read.
  function rowActions(group: AdminGroup) {
    const view: MenuItem = { label: "View group questions", Icon: QuestionsIcon, onSelect: () => setQuestionsGroup(group) };
    const items: MenuItem[] =
      group.status === "removed"
        ? [view, { label: "Restore", Icon: RestoreIcon, onSelect: () => ask(restoreGroupQuestion(group)) }]
        : [
            view,
            group.is_flagged
              ? { label: "Remove flag", Icon: UnflagIcon, onSelect: () => ask(unflagGroupQuestion(group)) }
              : { label: "Flag for later", Icon: FlagIcon, onSelect: () => ask(flagGroupQuestion(group)) },
            { label: "Remove group", Icon: TrashIcon, isDanger: true, onSelect: () => ask(removeGroupQuestion(group)) },
          ];
    return <ActionMenu label={`Actions for ${group.title}`} items={items} />;
  }

  // puts new filters into the address.
  function go(changes: Partial<Filters>) {
    router.push(toAddress({ ...filters, q: text.trim(), ...changes }), { scroll: false });
  }

  // empties the search box and all filters.
  function clearFilters() {
    setText("");
    setSent("");
    router.push("/admin/groups", { scroll: false });
  }

  // a hidden subject stays in the filter, because old groups still use it.
  const subjectOptions = subjects.map((subject) => ({
    value: String(subject.id),
    label: subject.is_active ? subject.name : `${subject.name} (hidden)`,
  }));

  return (
    <div className="flex flex-col gap-4">
      {/* the search and filter card: one column on phones, four from 768px. */}
      <div role="search" className="grid gap-4 rounded-2xl border border-line bg-surface/70 p-4 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <FormField
          id="group-search"
          label="Search"
          type="search"
          placeholder="Group, topic or leader name"
          maxLength={GROUP_SEARCH_MAX}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Select id="group-status" label="Status" options={STATUS_OPTIONS} value={status} placeholder="All statuses" emptyOptionLabel="All statuses" onChange={(value) => go({ status: value, page: 1 })} />
        <Select id="group-subject" label="Subject" options={subjectOptions} value={subjectId} placeholder="All subjects" emptyOptionLabel="All subjects" onChange={(value) => go({ subjectId: value, page: 1 })} />
        <Select id="group-flag" label="Flag" options={FLAG_OPTIONS} value={flagged} placeholder="All groups" emptyOptionLabel="All groups" onChange={(value) => go({ flagged: value, page: 1 })} />
      </div>

      {/* hidden while the big card shows or the groups load, so there is only one error at a time. */}
      {subjectsFailed && !error && !isLoading && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm">
          <p className="text-danger">The subject list did not load.</p>
          <button type="button" onClick={retrySubjects} disabled={subjectsRetrying} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            <RetryIcon className="h-4 w-4 text-accent" />
            {subjectsRetrying ? "Loading..." : "Load the list again"}
          </button>
        </div>
      )}

      {/* this line stays on the page, so screen readers hear new words in it. */}
      <p role="status" className={notice ? "rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm" : "sr-only"}>
        {notice}
      </p>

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
              message="Try another search or fewer filters."
              action={q || status || subjectId || flagged ? { label: "Clear filters", isClear: true, onClick: clearFilters } : undefined}
            />
          )}

          {data.meta.total > 0 && data.data.length === 0 && (
            <EmptyState title="This page has no groups" action={{ icon: <BackIcon className="h-4 w-4" />, label: "Go to page 1", onClick: () => go({ page: 1 }) }} />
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
                      <div className="flex justify-end">{rowActions(group)}</div>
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
                        <th scope="col" className={HEAD}>
                          <span className="sr-only">Actions</span>
                        </th>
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
                          <td className={`${CELL} text-right`}>{rowActions(group)}</td>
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

      {/* the popup exists only while open, so every opening starts fresh. */}
      {questionsGroup && <JoinQuestionsDialog group={questionsGroup} onClose={() => setQuestionsGroup(null)} />}
      {question && <ModerationDialog question={question} onClose={() => setQuestion(null)} onDone={handleDone} />}
    </div>
  );
}
