// "use client" must be the very first line. this part handles a form in the browser.
"use client";

// FormEvent is the type of a form send. "import type" loads no running code.
import type { FormEvent } from "react";
// borrows the shared button look and the shared long text box.
import { buttonStyles } from "@/components/ui/button-styles";
import { TextAreaField } from "@/components/ui/form-field";
// borrows the type of the join logic.
import type { JoinRequestControls } from "@/hooks/use-join-request";
// borrows the message limit.
import { JOIN_MESSAGE_MAX_LENGTH } from "@/lib/join-requests";
// borrows the shape of a group.
import type { GroupDetails } from "@/types/group";

type JoinCardProps = {
  group: GroupDetails;
  join: JoinRequestControls;
};

/**
 * the area under the top card: a short notice, the reason of a rejection, and the message box.
 */
export function JoinCard({ group, join }: JoinCardProps) {
  const request = join.lookup?.status === "ready" ? join.lookup.request : null;
  // the box shows only while asking is still possible.
  const canAsk = group.status === "active" && group.seats_left > 0 && request?.status !== "pending";

  // runs when the form is sent.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from loading the page again.
    event.preventDefault();
    join.send();
  }

  return (
    <>
      {join.notice && (
        <p
          // "alert" is read at once by screen readers, "status" waits for a quiet moment.
          role={join.notice.tone === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            join.notice.tone === "error" ? "border-danger/40 bg-danger/5 text-danger" : "border-accent/40 bg-accent/10"
          }`}
        >
          {join.notice.text}
        </p>
      )}

      {request?.status === "rejected" && (
        <div className="rounded-2xl border border-line bg-surface/70 p-6">
          <h2 className="font-display text-base font-semibold">Your last request was not accepted</h2>
          {/* safety: the reason was typed by a person. react shows it as plain text. */}
          {request.review_note && (
            <p className="mt-1 text-sm wrap-break-word whitespace-pre-line text-muted">Reply from the leader: {request.review_note}</p>
          )}
        </div>
      )}

      {join.isOpen && canAsk && (
        <form
          onSubmit={handleSubmit}
          aria-labelledby="join-title"
          className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-surface p-6 shadow-glow"
        >
          <h2 id="join-title" className="font-display text-lg font-semibold">
            Ask to join this group
          </h2>
          <TextAreaField
            id="join-message"
            label="Message to the leader"
            optional
            rows={3}
            // the cursor starts in the box when the card opens.
            autoFocus
            placeholder="Say hello, and what you want to study."
            value={join.message}
            maxLength={JOIN_MESSAGE_MAX_LENGTH}
            errors={join.errors}
            onChange={(event) => join.setMessage(event.target.value)}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={join.close} className={buttonStyles({ variant: "outline" })}>
              Not now
            </button>
            <button type="submit" disabled={join.isSending} className={buttonStyles()}>
              {join.isSending ? "Sending..." : "Send request"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
