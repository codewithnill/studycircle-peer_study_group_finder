// "use client" must be the very first line. the filters react to clicks, so this runs in the browser.
"use client";

// useRouter changes the address from code. useSearchParams reads the "?action=" parts of it.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the name of a person, which opens the profile and shows a card on hover.
import { PersonLink } from "@/components/admin/user-hover-card";
// borrows the shared states, page buttons, and dropdown.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
// borrows the page size, the page reader, and the data loader of the admin pages.
import { ADMIN_PAGE_SIZE, readPage, useAdminData } from "@/lib/admin";
// borrows the helpers that write days and times, and compare two days.
import { formatDay, formatTime, isSameDay } from "@/lib/chat-time";
// borrows the shapes of one row and of one page. "import type" loads no running code.
import type { AdminLogEntry, Paged } from "@/types/admin";
// borrows the small drawings of the buttons.
import { BackIcon } from "@/components/ui/icons";

// the colors, written as "red, green, blue", so each one can also be made see-through.
const RED = "248, 113, 113";
const AMBER = "251, 191, 36";
const GREEN = "52, 211, 153";
const CYAN = "34, 211, 238";
const GREY = "154, 163, 192";
const VIOLET = "167, 139, 250";

// the words and color of every action. the keys are the exact words of the server.
const ACTIONS: Record<string, { label: string; color: string }> = {
  suspended_user: { label: "Suspended user", color: RED },
  unsuspended_user: { label: "Unsuspended user", color: GREEN },
  deleted_user: { label: "Deleted user", color: RED },
  removed_group: { label: "Removed group", color: RED },
  restored_group: { label: "Restored group", color: GREEN },
  flagged_group: { label: "Flagged group", color: AMBER },
  unflagged_group: { label: "Removed a flag", color: GREY },
  resolved_report: { label: "Resolved report", color: CYAN },
  dismissed_report: { label: "Dismissed report", color: GREY },
  removed_message: { label: "Removed message", color: RED },
  removed_post: { label: "Removed post", color: RED },
  removed_file: { label: "Removed file", color: RED },
  created_subject: { label: "Created subject", color: VIOLET },
  updated_subject: { label: "Updated subject", color: VIOLET },
  deactivated_subject: { label: "Hid subject", color: AMBER },
  created_level: { label: "Created level", color: VIOLET },
  updated_level: { label: "Updated level", color: VIOLET },
  deactivated_level: { label: "Hid level", color: AMBER },
};

// the choices of the two filters.
const ACTION_OPTIONS = Object.entries(ACTIONS).map(([value, { label }]) => ({ value, label }));
const TARGET_OPTIONS = [
  { value: "user", label: "Users" },
  { value: "group", label: "Groups" },
  { value: "message", label: "Messages" },
  { value: "post", label: "Posts" },
  { value: "file", label: "Files" },
  { value: "report", label: "Reports" },
  { value: "subject", label: "Subjects" },
  { value: "level", label: "Levels" },
];

// the words for the result of a resolved report.
const RESULTS: Record<string, string> = {
  none: "closed with no change",
  remove_content: "removed the content",
  suspend_user: "suspended the user",
  remove_group: "removed the group",
};

// what the address holds.
type Filters = { action: string; type: string; page: number };

/** keeps a word from the address only when it is one of the choices. */
function pickKnown(value: string | null, options: { value: string }[]): string {
  return options.some((option) => option.value === value) ? (value ?? "") : "";
}

/** builds the address of the page from the filters. default values are left out, to keep it short. */
function toAddress({ action, type, page }: Filters): string {
  const params = new URLSearchParams();
  if (action) params.set("action", action);
  if (type) params.set("type", type);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/activity?${query}` : "/admin/activity";
}

/**
 * the second line of one entry: the reason, the result, or what changed.
 * safety: the reason was typed by a person. it is shown as plain text, never as html.
 */
function noteOf({ details }: AdminLogEntry): string {
  if (!details) return "";
  if (typeof details.reason === "string") return details.reason;
  if (typeof details.resolution === "string") return `Result: ${RESULTS[details.resolution] ?? details.resolution}`;
  // an edited subject or level saves the changed fields. only their names are shown, for example "name, is active".
  const changed = Object.keys(details).filter((key) => key !== "name" && key !== "previous_status");
  return changed.length > 0 ? `Changed: ${changed.map((key) => key.replaceAll("_", " ")).join(", ")}` : "";
}

/** the person or thing the action was done to. */
function Target({ entry }: { entry: AdminLogEntry }) {
  // a report has no name, only its number.
  if (entry.target_type === "report") return <span className="font-semibold">Report #{entry.target_id}</span>;
  // the name or title is gone when the row no longer exists.
  if (!entry.target_name) return <span className="font-semibold capitalize">{entry.target_type} #{entry.target_id}</span>;
  // a user opens the profile.
  if (entry.target_type === "user") return <PersonLink person={{ id: Number(entry.target_id), name: entry.target_name }} />;
  return <span className="font-semibold wrap-anywhere">{entry.target_name}</span>;
}

/** one card of the timeline, with a glowing dot on the line. */
function Entry({ entry }: { entry: AdminLogEntry }) {
  // an unknown word from a newer server is still shown, in grey.
  const { label, color } = ACTIONS[entry.action] ?? { label: entry.action, color: GREY };
  const note = noteOf(entry);

  return (
    <li className="relative">
      {/* the dot sits on the line at the left. it is decoration only. */}
      <span aria-hidden="true" className="absolute top-1/2 -left-8 h-5 w-5 -translate-y-1/2 rounded-full border-2 bg-background sm:-left-10"
        style={{ borderColor: `rgb(${color})`, boxShadow: `0 0 12px rgb(${color})` }} />
      {/* the color changes from card to card, so it is set with "style" and not with a class. */}
      <article className="flex flex-col gap-2 rounded-2xl border bg-surface px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
        style={{
          borderColor: `rgba(${color}, 0.35)`,
          backgroundImage: `radial-gradient(90% 140% at 100% 0%, rgba(${color}, 0.18), transparent 60%)`,
          boxShadow: `0 10px 24px -18px rgba(${color}, 0.8)`,
        }}>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold" style={{ color: `rgb(${color})` }}>{label}</span>
            <span aria-hidden="true" className="text-muted">·</span>
            <Target entry={entry} />
          </p>
          {note && <p className="text-xs text-muted wrap-anywhere">{note}</p>}
        </div>
        <p className="flex shrink-0 flex-wrap items-center gap-2 text-xs text-muted">
          <PersonLink person={entry.admin} />
          {/* "time" also gives computers the exact moment. */}
          <time dateTime={entry.created_at}>{formatTime(entry.created_at)}</time>
        </p>
      </article>
    </li>
  );
}

/** puts entries of the same day together. the server already sends the newest first. */
function byDay(entries: AdminLogEntry[]): AdminLogEntry[][] {
  const days: AdminLogEntry[][] = [];
  for (const entry of entries) {
    const day = days[days.length - 1];
    if (day && isSameDay(day[0].created_at, entry.created_at)) day.push(entry);
    else days.push([entry]);
  }
  return days;
}

/**
 * the activity log: two filters, a timeline grouped by day, and pages.
 */
export function ActivityLog() {
  const router = useRouter();
  const params = useSearchParams();
  // the address is the one place that remembers the filters, so "back" and a reload keep them.
  const filters: Filters = {
    action: pickKnown(params.get("action"), ACTION_OPTIONS),
    type: pickKnown(params.get("type"), TARGET_OPTIONS),
    page: readPage(params.get("page")),
  };
  const { action, type, page } = filters;

  // the request to the server, with the same filters.
  const apiParams = new URLSearchParams({ page: String(page), limit: String(ADMIN_PAGE_SIZE) });
  if (action) apiParams.set("action", action);
  if (type) apiParams.set("target_type", type);
  const { data, error, isLoading, reload } = useAdminData<Paged<AdminLogEntry>>(`/admin/actions?${apiParams.toString()}`);

  // changes some filters and keeps the rest.
  function go(changes: Partial<Filters>) {
    router.push(toAddress({ ...filters, ...changes }), { scroll: false });
  }

  const hasFilters = Boolean(action || type);

  return (
    <div className="flex flex-col gap-4">
      {/* a new filter always starts at page 1. */}
      <div role="search" className="grid gap-4 rounded-2xl border border-line bg-surface/70 p-4 md:grid-cols-2">
        <Select id="log-action" label="Action" options={ACTION_OPTIONS} value={action} placeholder="All actions" emptyOptionLabel="All actions" onChange={(value) => go({ action: value, page: 1 })} />
        <Select id="log-type" label="On" options={TARGET_OPTIONS} value={type} placeholder="Everything" emptyOptionLabel="Everything" onChange={(value) => go({ type: value, page: 1 })} />
      </div>

      {error && <ErrorState title="Could not load the activity" message={error} onRetry={reload} />}
      {!error && !data && <LoadingState />}
      {!error && data && (
        <>
          {data.meta.total === 0 && (
            <EmptyState
              title={hasFilters ? "Nothing found" : "No activity yet"}
              message={hasFilters ? "Try other filters." : "Admin actions show up here."}
              action={hasFilters ? { label: "Clear filters", isClear: true, onClick: () => go({ action: "", type: "", page: 1 }) } : undefined}
            />
          )}
          {data.meta.total > 0 && data.data.length === 0 && (
            <EmptyState title="This page is empty" action={{ icon: <BackIcon className="h-4 w-4" />, label: "Go to page 1", onClick: () => go({ page: 1 }) }} />
          )}
          {data.data.length > 0 && (
            <div aria-busy={isLoading} className={`flex flex-col gap-5 ${isLoading ? "opacity-60" : ""}`}>
              {byDay(data.data).map((day) => (
                <section key={day[0].id} className="flex flex-col gap-3">
                  <h2 className="pl-8 font-display text-xs font-semibold uppercase tracking-wider text-violet-300 sm:pl-10">
                    {formatDay(day[0].created_at)}
                  </h2>
                  {/* the left border is the line of the timeline. */}
                  <ol className="ml-2.5 flex flex-col gap-3 border-l-2 border-line pl-5.5 sm:pl-7.5">
                    {day.map((entry) => (
                      <Entry key={entry.id} entry={entry} />
                    ))}
                  </ol>
                </section>
              ))}
              <Pagination page={page} totalPages={data.meta.total_pages} onChange={(next) => go({ page: next })} label="Activity pages" />
            </div>
          )}
        </>
      )}
    </div>
  );
}
