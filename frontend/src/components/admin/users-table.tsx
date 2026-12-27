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
// borrows the shared admin helpers and label colors.
import {
  ADMIN_PAGE_SIZE,
  CHIP,
  CHIP_CYAN,
  CHIP_PLAIN,
  CHIP_RED,
  CHIP_VIOLET,
  USER_SEARCH_MAX,
  formatDay,
  readPage,
  useAdminData,
} from "@/lib/admin";
// borrows the shapes of a user row and of one page.
import type { AdminUser, Paged } from "@/types/admin";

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

/**
 * makes the letters of the name circle: the first letter of the first and of the last word.
 */
function initialsOf(name: string): string {
  // cuts the name into words at the spaces.
  const words = name.trim().split(/\s+/);
  // one word gives one letter.
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : "";
  return (words[0].charAt(0) + last).toUpperCase();
}

/**
 * the name circle, the name, and the email of one person.
 * safety: react shows text inside {} as plain text, so a name can never run as code.
 */
function Person({ user }: { user: AdminUser }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary-strong to-electric text-xs font-bold text-white">
        {initialsOf(user.name)}
      </span>
      <div className="min-w-0">
        <p className="font-semibold wrap-break-word">{user.name}</p>
        <p className="text-xs break-all text-muted">{user.email}</p>
      </div>
    </div>
  );
}

// the role label of one person.
function RoleChip({ role }: { role: AdminUser["role"] }) {
  return <span className={`${CHIP} ${role === "admin" ? CHIP_VIOLET : CHIP_PLAIN}`}>{role === "admin" ? "Admin" : "Student"}</span>;
}

// the status label of one person. the word is always shown, so color is not the only sign.
function StatusChip({ status }: { status: AdminUser["status"] }) {
  return <span className={`${CHIP} ${status === "active" ? CHIP_CYAN : CHIP_RED}`}>{status === "active" ? "Active" : "Suspended"}</span>;
}

// the words for the year of study.
function yearText(year: number | null): string {
  return year === null ? "Year not added" : `Year ${year}`;
}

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

      {error && <ErrorState title="Could not load the users" message={error} onRetry={reload} />}
      {!error && !data && <LoadingState />}

      {!error && data && (
        <>
          {/* role="status" makes a screen reader read the new count. */}
          <p role="status" className="text-sm text-muted">
            {data.meta.total} {data.meta.total === 1 ? "user" : "users"}
          </p>

          {data.meta.total === 0 && (
            <EmptyState
              title="No users found"
              message="Try another search or fewer filters."
              action={hasFilters ? { label: "Clear filters", onClick: clearFilters } : undefined}
            />
          )}

          {/* a page number that is too big, for example from an old link. */}
          {data.meta.total > 0 && data.data.length === 0 && (
            <EmptyState title="This page has no users" action={{ label: "Go to page 1", onClick: () => go({ page: 1 }) }} />
          )}

          {data.data.length > 0 && (
            // the older rows fade a little while newer ones load.
            <div aria-busy={isLoading} className={isLoading ? "opacity-60" : ""}>
              {/* below 1024px every row is a card. */}
              <ul className="flex flex-col gap-3 lg:hidden">
                {data.data.map((user) => (
                  <li key={user.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/70 p-4">
                    <Person user={user} />
                    <div className="flex flex-wrap gap-2">
                      <RoleChip role={user.role} />
                      <StatusChip status={user.status} />
                    </div>
                    <p className="text-sm">{user.department ?? "Department not added"}</p>
                    <p className="text-xs text-muted">
                      {yearText(user.academic_year)} · Joined {formatDay(user.created_at)}
                    </p>
                  </li>
                ))}
              </ul>

              {/* from 1024px it is a real table. */}
              <div className="hidden overflow-x-auto rounded-2xl border border-line bg-surface/70 lg:block">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Users, newest first</caption>
                  <thead className="text-xs uppercase tracking-wider text-muted">
                    <tr className="border-b border-line">
                      {["User", "Role", "Status", "Department and year", "Joined"].map((heading) => (
                        <th key={heading} scope="col" className="px-4 py-3 font-semibold">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.data.map((user) => (
                      <tr key={user.id}>
                        <td className="px-4 py-3">
                          <Person user={user} />
                        </td>
                        <td className="px-4 py-3">
                          <RoleChip role={user.role} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusChip status={user.status} />
                        </td>
                        <td className="px-4 py-3">
                          <p>{user.department ?? "Department not added"}</p>
                          <p className="text-xs text-muted">{yearText(user.academic_year)}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDay(user.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <Pagination page={page} totalPages={data.meta.total_pages} onChange={(next) => go({ page: next })} label="Users pages" />
        </>
      )}
    </div>
  );
}
