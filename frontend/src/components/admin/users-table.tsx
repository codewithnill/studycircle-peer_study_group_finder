// "use client" must be the very first line. the table reacts to typing and clicks in the browser.
"use client";

// borrows useEffect (run code after a draw) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows two next.js hooks: useRouter changes the address, and useSearchParams reads its "?a=1" part.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the shared empty, error, and loading states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the shared text box, dropdown, and page buttons.
import { FormField } from "@/components/ui/form-field";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
// borrows the name cell with its hover card, and the "view profile" button.
import { PersonWithCard, ViewProfileButton } from "@/components/admin/user-hover-card";
// borrows the arrow button with its short list of actions.
import { ActionMenu, type MenuItem } from "@/components/admin/action-menu";
// borrows the small pictures of the menu rows.
import { SuspendIcon, UnsuspendIcon } from "@/components/admin/menu-icons";
// borrows the "are you sure?" popup and the shape of its question.
import { ModerationDialog, type ModerationQuestion } from "@/components/admin/moderation-dialog";
// borrows the words and requests of the three account actions.
import { deleteUserQuestion, suspendQuestion, unsuspendQuestion } from "@/lib/moderation";
// borrows the shared table look.
import { CARD, CARD_EDGE, CELL, HEAD, Pill, ROW, ROW_EDGE, SmallIcon, TablePanel } from "@/components/admin/table-parts";
// borrows the shared admin helpers and label colors.
import {
  ADMIN_PAGE_SIZE,
  USER_SEARCH_MAX,
  formatDay,
  readPage,
  useAdminData,
} from "@/lib/admin";
// borrows the shapes of a user row and of one page.
import type { AdminUser, Paged } from "@/types/admin";
// borrows the small drawings of the buttons.
import { BackIcon, TrashIcon } from "@/components/ui/icons";

// how long typing must pause before the search runs, in milliseconds.
const TYPING_PAUSE_MS = 400;

// the choices of the two dropdowns.
const ROLE_OPTIONS = [
  { value: "student", label: "Student" },
  { value: "admin", label: "Admin" },
];
const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
];

// the filters as they are kept in the address. "" means "no filter".
type Filters = { q: string; role: string; status: string; page: number };

/**
 * keeps a value from the address only when it is one of the known choices.
 * safety: anyone can type anything in an address.
 */
function pickKnown(value: string | null, options: { value: string }[]): string {
  return options.some((option) => option.value === value) ? (value ?? "") : "";
}

/**
 * writes the filters as an address. empty values are left out, so the address stays short.
 */
function toAddress({ q, role, status, page }: Filters): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (role) params.set("role", role);
  if (status) params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/users?${query}` : "/admin/users";
}

// the role label of one person.
function RoleChip({ role }: { role: AdminUser["role"] }) {
  return (
    <Pill tone={role === "admin" ? "violet" : "blue"} dot>
      {role === "admin" ? "Admin" : "Student"}
    </Pill>
  );
}

// the status label of one person.
function StatusChip({ status }: { status: AdminUser["status"] }) {
  return (
    <Pill tone={status === "active" ? "green" : "red"} dot>
      {status === "active" ? "Active" : "Suspended"}
    </Pill>
  );
}

// the department of one person, or a short note when it is empty.
function Department({ user }: { user: AdminUser }) {
  return <span className={user.department ? "" : "text-muted"}>{user.department ?? "Not added"}</span>;
}

// the year of study of one person. "null" means the person has not added it.
function Year({ user }: { user: AdminUser }) {
  if (user.academic_year === null) return <span className="text-muted">Not added</span>;
  return <span className="whitespace-nowrap">Year {user.academic_year}</span>;
}

// the day the account was made.
function Joined({ day }: { day: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <SmallIcon name="calendar" />
      {formatDay(day)}
    </span>
  );
}

// the color of a row's left edge follows the account status.
const edgeOf = (user: AdminUser) => (user.status === "active" ? "green" : "red");

/**
 * the users table with its search, two filters, and pages.
 * the address holds the filters, so a refresh or the back button keeps them.
 */
export function UsersTable() {
  const router = useRouter();
  const params = useSearchParams();

  // reads the filters from the address.
  const filters: Filters = {
    q: (params.get("q") ?? "").trim().slice(0, USER_SEARCH_MAX),
    role: pickKnown(params.get("role"), ROLE_OPTIONS),
    status: pickKnown(params.get("status"), STATUS_OPTIONS),
    page: readPage(params.get("page")),
  };
  const { q, role, status, page } = filters;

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
      router.replace(toAddress({ q: next, role, status, page: 1 }), { scroll: false });
    }, TYPING_PAUSE_MS);
    // a new letter cancels the earlier timer.
    return () => window.clearTimeout(timer);
  }, [text, q, role, status, router]);

  // asks the api for one page. it takes the same names as the address.
  const apiParams = new URLSearchParams({ page: String(page), limit: String(ADMIN_PAGE_SIZE) });
  if (q) apiParams.set("q", q);
  if (role) apiParams.set("role", role);
  if (status) apiParams.set("status", status);
  const { data, error, isLoading, reload } = useAdminData<Paged<AdminUser>>(`/admin/users?${apiParams.toString()}`);

  // the question in the popup, or null while the popup is closed.
  const [question, setQuestion] = useState<ModerationQuestion | null>(null);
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

  // the "view profile" button, plus the actions for a student.
  function rowActions(user: AdminUser) {
    const items: MenuItem[] = [
      user.status === "suspended"
        ? { label: "Unsuspend", Icon: UnsuspendIcon, onSelect: () => ask(unsuspendQuestion(user)) }
        : { label: "Suspend", Icon: SuspendIcon, onSelect: () => ask(suspendQuestion(user)) },
      { label: "Delete account", Icon: TrashIcon, isDanger: true, onSelect: () => ask(deleteUserQuestion(user)) },
    ];
    return (
      <div className="flex items-center justify-end gap-2">
        <ViewProfileButton user={user} />
        {/* safety: the server never suspends or deletes an admin, so admins get no menu.
            the empty box keeps the buttons of all rows in one line. */}
        {user.role === "admin" ? <span aria-hidden="true" className="w-10.5" /> : <ActionMenu label={`Actions for ${user.name}`} items={items} />}
      </div>
    );
  }

  // puts new filters into the address.
  function go(changes: Partial<Filters>) {
    router.push(toAddress({ ...filters, q: text.trim(), ...changes }), { scroll: false });
  }

  // empties the search box and both filters.
  function clearFilters() {
    setText("");
    setSent("");
    router.push("/admin/users", { scroll: false });
  }

  const hasFilters = Boolean(q || role || status);

  return (
    <div className="flex flex-col gap-4">
      {/* the search and filter card: one column on phones, three from 768px. */}
      <div role="search" className="grid gap-4 rounded-2xl border border-line bg-surface/70 p-4 md:grid-cols-[2fr_1fr_1fr]">
        <FormField
          id="user-search"
          label="Search"
          type="search"
          placeholder="Name or email"
          maxLength={USER_SEARCH_MAX}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Select id="user-role" label="Role" options={ROLE_OPTIONS} value={role} placeholder="All roles" emptyOptionLabel="All roles" onChange={(value) => go({ role: value, page: 1 })} />
        <Select id="user-status" label="Status" options={STATUS_OPTIONS} value={status} placeholder="All statuses" emptyOptionLabel="All statuses" onChange={(value) => go({ status: value, page: 1 })} />
      </div>

      {/* this line stays on the page, so screen readers hear new words in it. */}
      <p role="status" className={notice ? "rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm" : "sr-only"}>
        {notice}
      </p>

      {error && <ErrorState title="Could not load the users" message={error} onRetry={reload} />}
      {!error && !data && <LoadingState />}

      {!error && data && (
        <>
          {data.meta.total === 0 && (
            <EmptyState
              title="No users found"
              message="Try another search or fewer filters."
              action={hasFilters ? { label: "Clear filters", isClear: true, onClick: clearFilters } : undefined}
            />
          )}

          {/* a page number that is too big, for example from an old link. */}
          {data.meta.total > 0 && data.data.length === 0 && (
            <EmptyState title="This page has no users" action={{ icon: <BackIcon className="h-4 w-4" />, label: "Go to page 1", onClick: () => go({ page: 1 }) }} />
          )}

          {data.data.length > 0 && (
            <TablePanel
              title="Accounts"
              total={data.meta.total}
              order="Newest first"
              page={page}
              shown={data.data.length}
              pageSize={ADMIN_PAGE_SIZE}
              pager={<Pagination page={page} totalPages={data.meta.total_pages} onChange={(next) => go({ page: next })} label="Users pages" />}
            >
              {/* the older rows fade a little while newer ones load. */}
              <div aria-busy={isLoading} className={isLoading ? "opacity-60" : ""}>
                {/* below 1024px every row is a card. */}
                <ul className="flex flex-col gap-3 p-3 lg:hidden">
                  {data.data.map((user) => (
                    <li key={user.id} className={`${CARD} ${CARD_EDGE[edgeOf(user)]} flex flex-col gap-3`}>
                      <PersonWithCard user={user} />
                      <div className="flex flex-wrap gap-2">
                        <RoleChip role={user.role} />
                        <StatusChip status={user.status} />
                      </div>
                      {/* two short lines, each with its own label. */}
                      <div className="text-sm">
                        <p>
                          <span className="text-muted">Department: </span>
                          <Department user={user} />
                        </p>
                        <p>
                          <span className="text-muted">Year: </span>
                          <Year user={user} />
                        </p>
                      </div>
                      <p className="text-xs text-muted">
                        Joined <Joined day={user.created_at} />
                      </p>
                      {rowActions(user)}
                    </li>
                  ))}
                </ul>

                {/* from 1024px it is a real table. */}
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full border-separate border-spacing-x-0 border-spacing-y-2 px-3 text-left text-sm">
                    <caption className="sr-only">Users, newest first</caption>
                    <thead>
                      <tr>
                        <th scope="col" className={HEAD}>User</th>
                        <th scope="col" className={`${HEAD} text-center`}>Role</th>
                        <th scope="col" className={`${HEAD} text-center`}>Status</th>
                        <th scope="col" className={HEAD}>Department</th>
                        <th scope="col" className={HEAD}>Year</th>
                        <th scope="col" className={HEAD}>Joined</th>
                        <th scope="col" className={HEAD}>
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.data.map((user) => (
                        <tr key={user.id} className={`${ROW} ${ROW_EDGE[edgeOf(user)]}`}>
                          <td className={CELL}>
                            <PersonWithCard user={user} />
                          </td>
                          <td className={`${CELL} text-center`}>
                            <RoleChip role={user.role} />
                          </td>
                          <td className={`${CELL} text-center`}>
                            <StatusChip status={user.status} />
                          </td>
                          <td className={CELL}>
                            <Department user={user} />
                          </td>
                          <td className={CELL}>
                            <Year user={user} />
                          </td>
                          <td className={CELL}>
                            <Joined day={user.created_at} />
                          </td>
                          <td className={CELL}>{rowActions(user)}</td>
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
      {question && <ModerationDialog question={question} onClose={() => setQuestion(null)} onDone={handleDone} />}
    </div>
  );
}
