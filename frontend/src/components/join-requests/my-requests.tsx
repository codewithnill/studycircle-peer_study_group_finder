// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// Link moves between pages without a full reload.
import Link from "next/link";
// useRouter changes the address from code. useSearchParams reads the "?page=2" part of it.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the colored letter tile and the colored pill.
import { Pill, Tile, type Tone } from "@/components/admin/table-parts";
// borrows the card look and the icons of the study hub.
import { COLOR_CARD, HubIcon, type HubIconName, STAT_COLORS, tint, TopStrip } from "@/components/dashboard/hub-look";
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
// borrows the small drawings of the buttons.
import { BackIcon, SearchIcon } from "@/components/ui/icons";

// the word, colors and icon of each status. the word is always written, so color is never the only sign.
const STATUS_LOOKS: Record<JoinRequestStatus, { label: string; tone: Tone; color: string; icon: HubIconName; dot: string; text: string }> = {
  pending: { label: "Pending", tone: "cyan", color: STAT_COLORS.cyan, icon: "clock", dot: "bg-cyan-400 text-background", text: "text-cyan-300" },
  approved: { label: "Approved", tone: "green", color: STAT_COLORS.green, icon: "check", dot: "bg-emerald-400 text-background", text: "text-emerald-300" },
  rejected: { label: "Rejected", tone: "red", color: "248, 113, 113", icon: "flag", dot: "bg-danger text-background", text: "text-danger" },
  cancelled: { label: "Cancelled", tone: "gray", color: "148, 163, 184", icon: "trash", dot: "bg-slate-400 text-background", text: "text-muted" },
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
 * one step of the progress line: a round mark, its name, and its date.
 */
function Step({ icon, dot, name, date, nameClass = "" }: { icon?: HubIconName; dot: string; name: string; date: string; nameClass?: string }) {
  return (
    // "relative z-10" keeps the mark above the joining line.
    <li className="relative z-10 flex w-1/3 flex-col items-center gap-1 text-center">
      <span className={`flex h-8 w-8 items-center justify-center rounded-full ${dot}`}>
        {icon && <HubIcon name={icon} className="h-4 w-4" />}
      </span>
      <span className={`text-xs font-semibold ${nameClass}`}>{name}</span>
      <span className="text-xs text-muted">{date}</span>
    </li>
  );
}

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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {/* the second word gets the violet to cyan color. */}
          Join <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">requests</span>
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
          action={{ icon: <SearchIcon className="h-4 w-4" />, label: "Find groups", href: "/groups" }}
        />
      )}

      {/* a page number that is too big, for example from an old link. */}
      {reply && reply.meta.total > 0 && reply.data.length === 0 && (
        <EmptyState
          title="This page has no requests"
          message="The page number is too big."
          action={{ icon: <BackIcon className="h-4 w-4" />, label: "Go to page 1", onClick: () => goToPage(1) }}
        />
      )}

      {/* one card for each request, one card in each row. */}
      {reply && reply.data.length > 0 && (
        <ul className="flex flex-col gap-5">
          {reply.data.map((request) => {
            const look = STATUS_LOOKS[request.status];
            const isWaiting = request.status === "pending";
            // a cancelled request was taken back by the student, so the leader never answered it.
            const isCancelled = request.status === "cancelled";
            const answered = request.reviewed_at ? DATE_FORMAT.format(new Date(request.reviewed_at)) : "";
            return (
              <li key={request.id} style={tint(look.color)} className={`${COLOR_CARD} flex flex-col gap-4 p-5`}>
                <TopStrip />

                <div className="flex items-start gap-3">
                  <Tile name={request.group_title} seed={request.group_id} />
                  <h2 className="min-w-0 flex-1 self-center font-display text-lg font-semibold wrap-break-word">
                    <Link href={`/groups/${request.group_id}`} className="rounded hover:text-accent">
                      {request.group_title}
                    </Link>
                  </h2>
                  <Pill tone={look.tone} dot>{look.label}</Pill>
                </div>

                {/* the progress line: sent, then the leader reads it, then the answer. */}
                <ol aria-label="Progress of the request" className="relative flex rounded-xl border border-line bg-background/50 py-3">
                  {/* the joining line. it is colored as far as the request has gone. */}
                  <span aria-hidden="true" className="absolute top-7 right-1/6 left-1/6 h-0.5 bg-line">
                    <span className={`block h-full bg-linear-to-r from-primary to-[rgb(var(--c))] ${isWaiting ? "w-1/2" : "w-full"}`} />
                  </span>
                  <Step icon="check" dot="bg-primary text-white" name="Sent" date={DATE_FORMAT.format(new Date(request.created_at))} />
                  <Step
                    icon={isWaiting ? "clock" : isCancelled ? undefined : "check"}
                    dot={isWaiting ? "bg-cyan-400 text-background ring-4 ring-cyan-400/25" : isCancelled ? "border-2 border-line bg-surface" : "bg-primary text-white"}
                    name="With the leader"
                    date={isWaiting ? "Waiting now" : isCancelled ? "No answer" : "Checked"}
                    nameClass={isWaiting ? "text-cyan-300" : isCancelled ? "text-muted" : ""}
                  />
                  <Step
                    icon={isWaiting ? undefined : look.icon}
                    dot={isWaiting ? "border-2 border-line bg-surface" : look.dot}
                    name={isWaiting ? "Answer" : look.label}
                    date={isWaiting ? "Not yet" : isCancelled ? "By you" : answered}
                    nameClass={isWaiting ? "text-muted" : look.text}
                  />
                </ol>

                {/* safety: both texts were typed by people. react shows them as plain text. */}
                {request.message && (
                  <p className="rounded-xl border border-line bg-background/50 px-3 py-2 text-sm wrap-break-word whitespace-pre-line">
                    <span className="font-semibold text-primary">Your message: </span>
                    {request.message}
                  </p>
                )}
                {request.status === "rejected" && request.review_note && (
                  <p className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm wrap-break-word whitespace-pre-line">
                    <span className="font-semibold text-danger">Reply from the leader: </span>
                    {request.review_note}
                  </p>
                )}

                {/* one row for the buttons. the open answers take a full line under them. */}
                {(request.answers.length > 0 || isWaiting) && (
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
                    {isWaiting && (
                      <div className="ml-auto">
                        <CancelRequestButton
                          isFlat
                          requestId={request.id}
                          groupTitle={request.group_title}
                          onCancelled={replaceRequest}
                          onOutOfDate={(text) => {
                            setNotice({ page, text });
                            setAttempt((value) => value + 1);
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* the page buttons. they draw nothing when there is only one page. */}
      {reply && (
        <Pagination page={page} totalPages={reply.meta.total_pages} onChange={goToPage} label="Join request pages" />
      )}
    </div>
  );
}
