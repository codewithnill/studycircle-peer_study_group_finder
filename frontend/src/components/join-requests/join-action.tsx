// "use client" must be the very first line. this part reacts to clicks in the browser.
"use client";

// borrows the cancel button with its question.
import { CancelRequestButton } from "@/components/join-requests/cancel-request-button";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the drawings on the buttons.
import { RetryIcon, SendIcon } from "@/components/ui/icons";
// borrows the type of the join logic. "import type" loads no running code.
import type { JoinRequestControls } from "@/hooks/use-join-request";
// borrows the shape of a group.
import type { GroupDetails } from "@/types/group";

type JoinActionProps = {
  group: GroupDetails;
  join: JoinRequestControls;
};

/**
 * the bottom right corner of the top card, for a person who is not a member.
 * it shows "ask to join", "request pending", "group is full", or nothing for a closed group.
 * safety: this only chooses what to show. the server checks every rule again.
 */
export function JoinAction({ group, join }: JoinActionProps) {
  const { lookup } = join;

  // still asking the server.
  if (!lookup) {
    return (
      <p role="status" className="text-sm text-muted">
        Checking your request...
      </p>
    );
  }

  if (lookup.status === "error") {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-danger">{lookup.message}</p>
        <button type="button" onClick={join.retry} className={buttonStyles({ variant: "outline", size: "sm" })}>
          <RetryIcon className="h-4 w-4 text-accent" />
          Try again
        </button>
      </div>
    );
  }

  const { request } = lookup;

  // a pending request wins over "full" and "closed", so it can still be cancelled.
  if (request?.status === "pending") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
          Request pending
        </span>
        <CancelRequestButton
          requestId={request.id}
          groupTitle={group.title}
          onCancelled={(changed) => join.setRequest(changed, { tone: "info", text: "Your request was cancelled." })}
          onOutOfDate={join.handleOutOfDate}
        />
      </div>
    );
  }

  // a closed or archived group takes no requests. the card already says so.
  if (group.status !== "active") return null;

  if (group.seats_left <= 0) {
    return (
      <div className="flex flex-col gap-2 sm:items-end">
        {/* a red look of its own, because the faded disabled style was too hard to see. */}
        <button
          type="button"
          disabled
          className="inline-flex h-11 cursor-not-allowed items-center justify-center rounded-xl border border-danger/60 bg-danger/10 px-5 font-display text-sm font-semibold text-danger"
        >
          Group is full
        </button>
        <p className="text-sm text-muted">No seat is free right now. Please check again later.</p>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={join.toggle}
      aria-expanded={join.isOpen}
      // only one gradient button at a time: while the card is open, "send request" is the main one.
      className={buttonStyles({ variant: join.isOpen ? "outline" : "primary" })}
    >
      <SendIcon className={`h-4 w-4 ${join.isOpen ? "text-primary" : ""}`} />
      {request?.status === "rejected" ? "Ask again" : "Ask to join"}
    </button>
  );
}
