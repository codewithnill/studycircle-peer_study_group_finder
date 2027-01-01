// "use client" must be the very first line. the table reads the address and reacts to clicks.
"use client";

// useState remembers which report is open, and the line that says what just happened.
import { useState } from "react";
// useRouter changes the address from code. useSearchParams reads the "?status=" parts of it.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the popup that shows one report.
import { ReportReviewDialog } from "@/components/admin/report-review-dialog";
// borrows the shared table looks, so this table matches the users table.
import { CARD, CARD_EDGE, CELL, HEAD, Pill, ROW, ROW_EDGE, TablePanel, type Tone } from "@/components/admin/table-parts";
// borrows the helper that writes a time of day.
import { formatTime } from "@/lib/chat-time";
// borrows the name of a person, which opens the profile and shows a card on hover.
import { PersonLink } from "@/components/admin/user-hover-card";
// borrows the shared button, states, page buttons, and dropdown.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { BackIcon, CheckIcon, EyeIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
// borrows the page size, the day writer, the page reader, and the data loader of the admin pages.
import { ADMIN_PAGE_SIZE, formatDay, readPage, useAdminData } from "@/lib/admin";
// borrows the five reasons with their words.
import { REPORT_REASONS } from "@/lib/reports";
// borrows the data shapes. "import type" loads no running code.
import type { AdminReport, Paged, ReportStatus } from "@/types/admin";
import type { ReportTargetType } from "@/types/report";

// the choices of the three filters and of the sort list. the values are the exact words of the server.
const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
  // shows open, resolved, and dismissed reports together.
  { value: "all", label: "All statuses" },
];
const TYPE_OPTIONS = [
  { value: "user", label: "User" },
  { value: "group", label: "Group" },
  { value: "message", label: "Message" },
  { value: "post", label: "Post" },
  { value: "file", label: "File" },
];
const REASON_OPTIONS = REPORT_REASONS.map((item) => ({ value: item.value as string, label: item.label }));

// the two orders of the list. "oldest" comes first, because it is the default.
const SORT_OPTIONS = [
  { value: "oldest", label: "Oldest first" },
  { value: "newest", label: "Newest first" },
];

// the word and color of each kind of reported thing.
const TYPES: Record<ReportTargetType, { label: string; tone: Tone }> = {
  user: { label: "User", tone: "violet" },
  group: { label: "Group", tone: "green" },
  message: { label: "Message", tone: "cyan" },
  post: { label: "Post", tone: "blue" },
  file: { label: "File", tone: "amber" },
};

// the word and color of each state.
const STATUSES: Record<ReportStatus, { label: string; tone: Tone }> = {
  open: { label: "Open", tone: "amber" },
  resolved: { label: "Resolved", tone: "green" },
  dismissed: { label: "Dismissed", tone: "gray" },
};

// what the address holds.
type Filters = { status: string; type: string; reason: string; sort: string; page: number };

/** keeps a word from the address only when it is one of the choices. */
function pickKnown(value: string | null, options: { value: string }[]): string {
  return options.some((option) => option.value === value) ? (value ?? "") : "";
}

/** builds the address of the page from the filters. default values are left out, to keep it short. */
function toAddress({ status, type, reason, sort, page }: Filters): string {
  const params = new URLSearchParams();
  if (status !== "open") params.set("status", status);
  if (type) params.set("type", type);
  if (reason) params.set("reason", reason);
  if (sort !== "oldest") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/reports?${query}` : "/admin/reports";
}

/** gives the words of a reason, for example "Harassment or bullying". */
function reasonLabel(value: string): string {
  return REASON_OPTIONS.find((item) => item.value === value)?.label ?? value;
}

/** the colored label of the kind, with the id of the thing next to it. */
function Target({ report }: { report: AdminReport }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Pill tone={TYPES[report.target_type].tone}>{TYPES[report.target_type].label}</Pill>
      {/* the number of the report, the same one the popup shows in its title. */}
      <span className="font-semibold whitespace-nowrap">Report #{report.id}</span>
    </span>
  );
}

/** the colored label of the state. */
function StatusPill({ status }: { status: ReportStatus }) {
  return (
    <Pill tone={STATUSES[status].tone} dot>
      {STATUSES[status].label}
    </Pill>
  );
}

/**
 * the reports queue: three filters, a sort list, a table (cards on a narrow screen), and the popup of one report.
 */
export function ReportsTable() {
  const router = useRouter();
  const params = useSearchParams();
  // the address is the one place that remembers the filters, so "back" and a reload keep them.
  const filters: Filters = {
    status: pickKnown(params.get("status"), STATUS_OPTIONS) || "open",
    type: pickKnown(params.get("type"), TYPE_OPTIONS),
    reason: pickKnown(params.get("reason"), REASON_OPTIONS),
    sort: pickKnown(params.get("sort"), SORT_OPTIONS) || "oldest",
    page: readPage(params.get("page")),
  };
  const { status, type, reason, sort, page } = filters;
  // the words of the chosen order, shown on top of the list.
  const orderLabel = sort === "newest" ? "Newest first" : "Oldest first";

  // the request to the server, with the same filters.
  const apiParams = new URLSearchParams({ status, sort, page: String(page), limit: String(ADMIN_PAGE_SIZE) });
  if (type) apiParams.set("target_type", type);
  if (reason) apiParams.set("reason", reason);
  const { data, error, isLoading, reload } = useAdminData<Paged<AdminReport>>(`/admin/reports?${apiParams.toString()}`);

  // the id of the report in the popup, or null while the popup is closed.
  const [openId, setOpenId] = useState<number | null>(null);
  // a short line after a decision, for example "Report #3 was resolved."
  const [notice, setNotice] = useState("");

  // changes some filters and keeps the rest.
  function go(changes: Partial<Filters>) {
    setNotice("");
    router.push(toAddress({ ...filters, ...changes }), { scroll: false });
  }

  // runs after the popup saved a decision, or found the report already closed.
  function handleDone(message: string) {
    setOpenId(null);
    setNotice(message);
    reload();
  }

  // the "review" button of one row.
  function reviewButton(report: AdminReport) {
    return (
      <button
        type="button"
        onClick={() => {
          setNotice("");
          setOpenId(report.id);
        }}
        aria-haspopup="dialog"
        // the longer name tells screen reader users which report the button opens.
        aria-label={`${report.status === "open" ? "Review" : "View"} report ${report.id}`}
        className={flatButtonStyles({ variant: "outline", size: "sm" })}
      >
        {report.status === "open" ? <CheckIcon className="h-4 w-4 text-emerald-400" /> : <EyeIcon className="h-4 w-4 text-accent" />}
        {report.status === "open" ? "Review" : "View"}
      </button>
    );
  }

  // the color of the left edge of a row follows the state.
  const edgeOf = (report: AdminReport) => STATUSES[report.status].tone;

  return (
    <div className="flex flex-col gap-4">
      {/* the three filters and the sort list. a new choice always starts at page 1. */}
      <div role="search" className="grid gap-4 rounded-2xl border border-line bg-surface/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Select id="report-status" label="Status" options={STATUS_OPTIONS} value={status} placeholder="Open" onChange={(value) => go({ status: value, page: 1 })} />
        <Select id="report-type" label="Type" options={TYPE_OPTIONS} value={type} placeholder="All types" emptyOptionLabel="All types" onChange={(value) => go({ type: value, page: 1 })} />
        <Select id="report-reason" label="Reason" options={REASON_OPTIONS} value={reason} placeholder="All reasons" emptyOptionLabel="All reasons" onChange={(value) => go({ reason: value, page: 1 })} />
        <Select id="report-sort" label="Sort" options={SORT_OPTIONS} value={sort} placeholder="Oldest first" onChange={(value) => go({ sort: value, page: 1 })} />
      </div>

      {/* this line stays on the page, so screen readers hear new words in it. */}
      <p role="status" className={notice ? "rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm" : "sr-only"}>
        {notice}
      </p>

      {error && <ErrorState title="Could not load the reports" message={error} onRetry={reload} />}
      {!error && !data && <LoadingState />}
      {!error && data && (
        <>
          {data.meta.total === 0 && (
            <EmptyState
              title={status === "open" && !type && !reason ? "No open reports" : "No reports found"}
              message={status === "open" && !type && !reason ? "All clear. New reports show up here." : "Try other filters."}
            />
          )}
          {data.meta.total > 0 && data.data.length === 0 && (
            <EmptyState title="This page has no reports" action={{ icon: <BackIcon className="h-4 w-4" />, label: "Go to page 1", onClick: () => go({ page: 1 }) }} />
          )}
          {data.data.length > 0 && (
            <TablePanel
              title="Reports"
              total={data.meta.total}
              order={orderLabel}
              page={page}
              shown={data.data.length}
              pageSize={ADMIN_PAGE_SIZE}
              pager={<Pagination page={page} totalPages={data.meta.total_pages} onChange={(next) => go({ page: next })} label="Reports pages" />}
            >
              <div aria-busy={isLoading} className={isLoading ? "opacity-60" : ""}>
                {/* cards, below 1024 pixels wide. */}
                <ul className="flex flex-col gap-3 p-3 lg:hidden">
                  {data.data.map((report) => (
                    <li key={report.id} className={`${CARD} ${CARD_EDGE[edgeOf(report)]} flex flex-col gap-3`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Target report={report} />
                        <StatusPill status={report.status} />
                      </div>
                      <p className="text-sm font-semibold">{reasonLabel(report.reason)}</p>
                      <p className="text-xs text-muted">
                        Sent by <PersonLink person={report.reporter} /> on {formatDay(report.created_at)}, {formatTime(report.created_at)}
                      </p>
                      {reviewButton(report)}
                    </li>
                  ))}
                </ul>
                {/* a table, from 1024 pixels wide. */}
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full border-separate border-spacing-x-0 border-spacing-y-2 px-3 text-left text-sm">
                    <caption className="sr-only">Reports, {orderLabel.toLowerCase()}</caption>
                    <thead>
                      <tr>
                        <th scope="col" className={HEAD}>Item</th>
                        <th scope="col" className={HEAD}>Reason</th>
                        <th scope="col" className={HEAD}>Sent by</th>
                        <th scope="col" className={HEAD}>Reported on</th>
                        <th scope="col" className={`${HEAD} text-center`}>Status</th>
                        <th scope="col" className={HEAD}>
                          <span className="sr-only">Open</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.data.map((report) => (
                        <tr key={report.id} className={`${ROW} ${ROW_EDGE[edgeOf(report)]}`}>
                          <td className={CELL}>
                            <Target report={report} />
                          </td>
                          <td className={CELL}>{reasonLabel(report.reason)}</td>
                          {/* safety: names are shown as plain text, so nothing in them runs as code. */}
                          <td className={CELL}>
                            <PersonLink person={report.reporter} />
                          </td>
                          <td className={`${CELL} whitespace-nowrap text-muted`}>
                            {formatDay(report.created_at)}
                            {/* the time goes on a second line, so the column stays narrow. */}
                            <span className="block text-xs">{formatTime(report.created_at)}</span>
                          </td>
                          <td className={`${CELL} text-center`}>
                            <StatusPill status={report.status} />
                          </td>
                          <td className={`${CELL} text-right`}>{reviewButton(report)}</td>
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
      {openId !== null && <ReportReviewDialog reportId={openId} onClose={() => setOpenId(null)} onDone={handleDone} />}
    </div>
  );
}
