// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// Link moves between pages without a full reload.
import Link from "next/link";
// useRouter changes the address from code. useSearchParams reads the "?page=2" part of it.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the cancel button with its question.
import { CancelRequestButton } from "@/components/join-requests/cancel-request-button";
// borrows the part that shows and edits the answers of one request.
import { MyAnswers } from "@/components/join-requests/my-answers";
// borrows the shared states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the shared page buttons.
import { Pagination } from "@/components/ui/pagination";
// borrows the hook that notices a return to this tab.
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the error helper.
import { getErrorMessage } from "@/lib/api-error";
// borrows the api call of the list.
import {
  listMyRequests,
  REQUESTS_PER_PAGE,
  type MyRequestsReply,
} from "@/lib/join-requests";
// borrows the shapes of a request. "import type" loads no running code.
import type { JoinRequestStatus, MyJoinRequest } from "@/types/join-request";

// the word and the look of each status. the word is always written, so color is never the only sign.
const STATUS_CHIPS: Record<
  JoinRequestStatus,
  { label: string; classes: string }
> = {
  pending: {
    label: "Pending",
    classes: "border-accent/40 bg-accent/10 text-accent",
  },
  approved: {
    label: "Approved",
    classes: "border-primary/40 bg-primary/10 text-foreground",
  },
  rejected: {
    label: "Rejected",
    classes: "border-danger/40 bg-danger/5 text-danger",
  },
  cancelled: {
    label: "Cancelled",
    classes: "border-line bg-background/60 text-muted",
  },
};

// writes a day in bangladesh time, for example "24 December 2026".
const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "long",
  year: "numeric",
});

// a page number is a whole number with no leading zero.
const PAGE_PATTERN = /^[1-9][0-9]{0,5}$/;

// the answer of the last load, with the page it belongs to.
type Result =
  | { page: number; status: "ready"; reply: MyRequestsReply }
  | { page: number; status: "error"; message: string };

/**
 * the whole "my requests" page: the student's own requests, newest first.
 */
export function MyRequests() {
  const router = useRouter();
  // safety: the address can hold any text. anything that is not a plain number means page 1.
  const pageText = useSearchParams().get("page") ?? "";
  const page = PAGE_PATTERN.test(pageText) ? Number(pageText) : 1;

  const [result, setResult] = useState<Result | null>(null);
  // grows on each reload, so the effect below runs again.
  const [attempt, setAttempt] = useState(0);
  // why a cancel did not work, with the page it happened on.
  const [notice, setNotice] = useState<{ page: number; text: string } | null>(
    null,
  );

  // loads one page of requests.
  useEffect(() => {
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;

    listMyRequests(page, REQUESTS_PER_PAGE)
      .then((reply) => {
        if (!ignore) setResult({ page, status: "ready", reply });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        // a failed quiet refresh keeps the list already on screen.
        setResult((old) =>
          old?.page === page && old.status === "ready"
            ? old
            : { page, status: "error", message: getErrorMessage(error) },
        );
      });

    return () => {
      ignore = true;
    };
  }, [page, attempt]);

  // checks again when the student comes back to this tab, so an answer from the leader shows.
  useRefreshOnReturn(() => setAttempt((value) => value + 1));

  // only an answer for the page in the address counts.
  const current = result?.page === page ? result : null;

  // moves to another page.
  function goToPage(next: number) {
    router.push(next === 1 ? "/requests" : `/requests?page=${next}`);
  }

  // puts the cancelled request into the list, without loading the page again.
  function replaceRequest(changed: MyJoinRequest) {
    setNotice(null);
    setResult((old) =>
      old?.status === "ready"
        ? {
            ...old,
            reply: {
              ...old.reply,
              data: old.reply.data.map((item) =>
                item.id === changed.id ? changed : item,
              ),
            },
          }
        : old,
    );
    // a fresh load follows, so an older reply on the way cannot bring "pending" back.
    setAttempt((value) => value + 1);
  }

  const reply = current?.status === "ready" ? current.reply : null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Join requests
        </h1>
        <p className="text-muted">
          The groups you asked to join, and the answers.
        </p>
      </header>

      {notice && notice.page === page && (
        <p
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          {notice.text}
        </p>
      )}

      {!current && <LoadingState label="Loading your requests..." />}

      {current?.status === "error" && (
        <ErrorState
          title="Could not load your requests"
          message={current.message}
          onRetry={() => {
            // shows the spinner again, then asks once more.
            setResult(null);
            setAttempt((value) => value + 1);
          }}
        />
      )}

      {reply && reply.meta.total === 0 && (
        <EmptyState
          title="No requests yet"
          message="Find a group that fits, then ask to join it."
          action={{ label: "Find groups", href: "/groups" }}
        />
      )}

      {/* a page number that is too big, for example from an old link. */}
      {reply && reply.meta.total > 0 && reply.data.length === 0 && (
        <EmptyState
          title="This page has no requests"
          message="The page number is too big."
          action={{ label: "Go to page 1", onClick: () => goToPage(1) }}
        />
      )}

      {reply && reply.data.length > 0 && (
        <ul className="flex flex-col gap-4">
          {reply.data.map((request) => (
            <li
              key={request.id}
              className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/70 p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="min-w-0 font-display text-lg font-semibold wrap-break-word">
                  <Link
                    href={`/groups/${request.group_id}`}
                    className="rounded hover:text-accent"
                  >
                    {request.group_title}
                  </Link>
                </h2>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_CHIPS[request.status].classes}`}
                >
                  {STATUS_CHIPS[request.status].label}
                </span>
              </div>

              <p className="text-xs text-muted">
                Sent {DATE_FORMAT.format(new Date(request.created_at))}
                {request.reviewed_at &&
                  ` · Answered ${DATE_FORMAT.format(new Date(request.reviewed_at))}`}
              </p>

              {/* safety: both texts were typed by people. react shows them as plain text. */}
              {request.message && (
                <p className="text-sm wrap-break-word whitespace-pre-line text-muted">
                  Your message: {request.message}
                </p>
              )}
              {request.status === "rejected" && request.review_note && (
                <p className="rounded-xl border border-line bg-background/60 p-3 text-sm wrap-break-word whitespace-pre-line">
                  Reply from the leader : {request.review_note}
                </p>
              )}

              {/* one row for the buttons. the open answers take a full line under them. */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                {/* a request without answers gets no button. */}
                {request.answers.length > 0 && (
                  <MyAnswers
                    request={request}
                    onSaved={replaceRequest}
                    onOutOfDate={(text) => {
                      setNotice({ page, text });
                      setAttempt((value) => value + 1);
                    }}
                  />
                )}
                {request.status === "pending" && (
                  <CancelRequestButton
                    requestId={request.id}
                    groupTitle={request.group_title}
                    onCancelled={replaceRequest}
                    onOutOfDate={(text) => {
                      setNotice({ page, text });
                      setAttempt((value) => value + 1);
                    }}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* the page buttons. they draw nothing when there is only one page. */}
      {reply && (
        <Pagination
          page={page}
          totalPages={reply.meta.total_pages}
          onChange={goToPage}
          label="Join request pages"
        />
      )}
    </div>
  );
}
