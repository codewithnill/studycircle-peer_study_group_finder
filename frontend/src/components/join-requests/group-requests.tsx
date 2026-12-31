// "use client" must be the very first line. this panel has buttons and changing messages.
"use client";

// useState remembers a value between draws. CSSProperties is only a type, for inline styles.
import { useState, type CSSProperties } from "react";
// borrows the name that opens a profile and shows a small card on hover.
import { StudentNameWithCard } from "@/components/admin/user-hover-card";
// borrows the line that changes the width of the list.
import { ResizeHandle, useListWidth } from "@/components/join-requests/resize-handle";
// borrows the panel of one request.
import { RequestCard } from "@/components/join-requests/request-card";
// borrows the round picture of a person.
import { PersonAvatar } from "@/components/profile/person-avatar";
// borrows the shared button look and the shared states.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the drawings on the buttons.
import { ChevronDownIcon, RetryIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows only the type of the list logic.
import type { GroupRequestsControls } from "@/hooks/use-group-requests";
// borrows how many requests one load brings.
import { PENDING_PER_PAGE } from "@/lib/join-requests";
// borrows the shape of a group.
import type { GroupDetails } from "@/types/group";

// one message above the list. "good" is cyan and "bad" is red.
type Notice = { tone: "good" | "bad"; text: string };

type GroupRequestsProps = {
  group: GroupDetails;
  controls: GroupRequestsControls;
  // loads the group again, so the member count is right.
  onGroupChanged: () => void;
};

/**
 * the content of the "requests" tab. only the leader gets it.
 * safety: hiding the tab is only for looks. the server checks the leader on every call.
 */
export function GroupRequests({ group, controls, onGroupChanged }: GroupRequestsProps) {
  // the message about the last answer.
  const [notice, setNotice] = useState<Notice | null>(null);
  // the request picked in the list. "null" means nothing was picked yet.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // true after a tap on a phone, where the list and the answers take turns.
  const [isOpenOnPhone, setIsOpenOnPhone] = useState(false);
  // the width of the list on a wide screen.
  const listWidth = useListWidth();
  const { requests, total, error, hasMore, isLoadingMore } = controls;

  // why nobody can be added, or null when approving works.
  let blockedText: string | null = null;
  if (group.status !== "active") {
    blockedText = `This group is ${group.status}, so no one can be added. You can still reject requests.`;
  } else if (group.seats_left <= 0) {
    blockedText = `The group is full (${group.member_count} of ${group.max_size}), so no one can be added. You can still reject requests.`;
  }

  // after a saved answer: show the message, drop the card, and update the count of members.
  function handleAnswered(requestId: number, text: string) {
    setNotice({ tone: "good", text });
    // a phone goes back to the list after an answer.
    setIsOpenOnPhone(false);
    controls.remove(requestId);
    onGroupChanged();
  }

  // the screen was old: say why, then load both again.
  function handleOutOfDate(text: string) {
    setNotice({ tone: "bad", text });
    setIsOpenOnPhone(false);
    controls.refresh();
    onGroupChanged();
  }

  // picks what goes under the messages.
  let content;
  if (requests === null) {
    // nothing has arrived yet: either still loading, or the first load failed.
    content = error ? (
      <ErrorState title="Could not load the requests" message={error} onRetry={controls.refresh} />
    ) : (
      <LoadingState label="Loading requests..." />
    );
  } else if (requests.length === 0 && !hasMore) {
    content = <EmptyState title="No requests waiting" message="New requests to join this group will show here." />;
  } else if (requests.length > 0) {
    // the picked request, or the first one when nothing is picked or the picked one is gone.
    const selected = requests.find((request) => request.id === selectedId) ?? requests[0];
    // how many are waiting on the server but not loaded yet.
    const hidden = total === null ? 0 : total - requests.length;

    content = (
      // one box in two parts: the list on the left, the answers on the right. a phone shows one part at a time.
      // "min" stops the list from taking more than half of the box on a small screen.
      <div style={{ "--list-width": `${listWidth.width}px` } as CSSProperties}
        className="overflow-hidden rounded-2xl border border-line bg-surface/70 md:grid md:grid-cols-[min(var(--list-width),50%)_minmax(0,1fr)]">
        <div className={`${isOpenOnPhone ? "hidden md:block" : ""} relative min-w-0 md:border-r md:border-line`}>
          <ResizeHandle controls={listWidth} />
          <p className="border-b border-line px-4 py-3 text-sm font-semibold">{total ?? requests.length} waiting</p>
          {/* a long list scrolls inside its own box, so the answers stay in view. */}
          <div className="md:max-h-[32rem] md:overflow-y-auto">
            {requests.map((request) => {
              const { student } = request;
              // joins the department and the year, and leaves out whichever is missing.
              const details = [student.department, student.academic_year ? `Year ${student.academic_year}` : null]
                .filter(Boolean)
                .join(" · ");
              const isPicked = request.id === selected?.id;
              return (
                // the row is picked by a clear button that covers it. the name lies above that button,
                // so a click on the name opens the profile, and a click anywhere else shows the answers.
                <div
                  key={request.id}
                  // the violet fill of the picked row shows on wide screens only, where both parts are visible.
                  className={`relative border-b border-line transition hover:bg-primary/10 ${isPicked ? "md:bg-primary/20" : ""}`}
                >
                  <button
                    type="button"
                    // the button holds no words, so this text names it for screen readers.
                    aria-label={`Show answers from ${student.name}`}
                    // tells a screen reader which row is picked.
                    aria-current={isPicked}
                    onClick={() => {
                      setSelectedId(request.id);
                      setIsOpenOnPhone(true);
                    }}
                    className="absolute inset-0"
                  />
                  {/* "pointer-events-none" lets clicks fall through to the button. the name turns them on again. */}
                  <div className="pointer-events-none relative flex items-center gap-3 px-4 py-3">
                    <PersonAvatar userId={student.id} name={student.name} className="h-9 w-9 text-xs" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      {/* a name is never underlined. */}
                      <span className="truncate font-display text-sm font-semibold">
                        <StudentNameWithCard id={student.id} name={student.name} className="hover:text-accent" onClick={() => {}} />
                      </span>
                      {details && <span className="truncate text-xs text-muted">{details}</span>}
                    </span>
                    <span aria-hidden="true" className="text-muted md:hidden">&rsaquo;</span>
                  </div>
                </div>
              );
            })}
          </div>
          {hasMore && (
            <button type="button" onClick={controls.showMore} disabled={isLoadingMore}
              className="w-full px-4 py-3 text-left text-xs font-semibold text-accent hover:bg-primary/10">
              {isLoadingMore ? "Loading..." : hidden > 0 ? `Show ${Math.min(hidden, PENDING_PER_PAGE)} more` : "Show more"}
            </button>
          )}
        </div>
        <ul className={`${isOpenOnPhone ? "flex" : "hidden md:flex"} min-w-0 flex-col *:flex-1`}>
          {requests.map((request) => (
            // "key" tells react which panel is which, so each one keeps its own typed reason.
            <RequestCard
              key={request.id}
              request={request}
              canApprove={blockedText === null}
              isSelected={request.id === selected?.id}
              isOpenOnPhone={isOpenOnPhone}
              onBack={() => setIsOpenOnPhone(false)}
              onAnswered={handleAnswered}
              onOutOfDate={handleOutOfDate}
            />
          ))}
        </ul>
      </div>
    );
  }

  return (
    // the panel takes the full width, so its edges line up with the top card and the tabs.
    <div className="flex flex-col gap-4">
      {notice && (
        <p
          role={notice.tone === "bad" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm wrap-break-word ${
            notice.tone === "bad" ? "border-danger/40 bg-danger/10" : "border-accent/40 bg-accent/10"
          }`}
        >
          {notice.text}
        </p>
      )}

      {/* shown only when there is someone waiting, because only then does it matter. */}
      {blockedText && total !== null && total > 0 && (
        <p className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm">{blockedText}</p>
      )}

      {/* a later load failed. the old list stays, with a way to try again. */}
      {error && requests !== null && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-danger">
          <p>Could not update the list. {error}</p>
          <button type="button" onClick={controls.refresh} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            <RetryIcon className="h-4 w-4 text-accent" />
            Try again
          </button>
        </div>
      )}

      {content}

      {/* every loaded request was answered, but more wait on the server. */}
      {requests !== null && requests.length === 0 && hasMore && (
        <button type="button" onClick={controls.showMore} disabled={isLoadingMore}
          className={`${flatButtonStyles({ variant: "outline" })} self-center`}>
          <ChevronDownIcon className="h-4 w-4 text-accent" />
          {isLoadingMore ? "Loading..." : "Show more"}
        </button>
      )}
    </div>
  );
}
