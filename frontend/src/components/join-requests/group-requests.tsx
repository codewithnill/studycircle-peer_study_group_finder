// "use client" must be the very first line. this panel has buttons and changing messages.
"use client";

// useState remembers a value between draws.
import { useState } from "react";
// borrows one request card.
import { RequestCard } from "@/components/join-requests/request-card";
// borrows the shared button look and the shared states.
import { buttonStyles } from "@/components/ui/button-styles";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows only the type of the list logic.
import type { GroupRequestsControls } from "@/hooks/use-group-requests";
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
    controls.remove(requestId);
    onGroupChanged();
  }

  // the screen was old: say why, then load both again.
  function handleOutOfDate(text: string) {
    setNotice({ tone: "bad", text });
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
  } else {
    content = (
      <ul className="flex flex-col gap-4">
        {requests.map((request) => (
          // "key" tells react which card is which, so each card keeps its own typed reason.
          <RequestCard
            key={request.id}
            request={request}
            canApprove={blockedText === null}
            onAnswered={handleAnswered}
            onOutOfDate={handleOutOfDate}
          />
        ))}
      </ul>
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
          <button type="button" onClick={controls.refresh} className={buttonStyles({ variant: "outline", size: "sm" })}>
            Try again
          </button>
        </div>
      )}

      {content}

      {hasMore && (
        <button
          type="button"
          onClick={controls.showMore}
          disabled={isLoadingMore}
          className={`${buttonStyles({ variant: "outline" })} self-center`}
        >
          {isLoadingMore ? "Loading..." : "Show more"}
        </button>
      )}
    </div>
  );
}
