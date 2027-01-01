// "use client" must be the very first line. this part reacts to clicks in the browser.
"use client";

// useState remembers a value between draws.
import { useState } from "react";
// borrows the shared button look.
import { buttonStyles, flatButtonStyles } from "@/components/ui/button-styles";
// borrows the drawings on the buttons.
import { CloseIcon } from "@/components/ui/icons";
// borrows the one message box of the app.
import { MessagePopup } from "@/components/ui/message-popup";
// borrows the error helpers.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the api call that takes a request back.
import { cancelJoinRequest } from "@/lib/join-requests";
// borrows the shape of one request. "import type" loads no running code.
import type { MyJoinRequest } from "@/types/join-request";

type CancelRequestButtonProps = {
  requestId: number;
  // read by screen readers, so each button in a list has its own name.
  groupTitle: string;
  // runs after a good cancel, with the changed request.
  onCancelled: (request: MyJoinRequest) => void;
  // runs when the request was already answered or is gone, so the page can load fresh facts.
  onOutOfDate: (message: string) => void;
  // small corners. the group header card leaves this out, so its button stays round.
  isFlat?: boolean;
};

/**
 * the "cancel request" button. it asks "are you sure?" in the same place before it cancels.
 */
export function CancelRequestButton({ requestId, groupTitle, onCancelled, onOutOfDate, isFlat = false }: CancelRequestButtonProps) {
  // true while the question is on screen.
  const [isAsking, setIsAsking] = useState(false);
  // true while the server is working.
  const [isBusy, setIsBusy] = useState(false);
  // the reason of a failed try, or null.
  const [error, setError] = useState<string | null>(null);

  // sends the cancel.
  async function cancel() {
    setIsBusy(true);
    setError(null);
    try {
      onCancelled(await cancelJoinRequest(requestId));
    } catch (caught) {
      const status = getErrorStatus(caught);
      // 409 (already answered) and 404 (gone) mean the screen is old.
      if (status === 409 || status === 404) {
        onOutOfDate(getErrorMessage(caught));
      } else {
        setError(status === 429 ? "Too many tries. Please wait one minute." : getErrorMessage(caught));
      }
    } finally {
      // runs after success and after failure.
      setIsBusy(false);
      setIsAsking(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setIsAsking(true)}
        aria-label={`Cancel request for ${groupTitle}`}
        className={`${(isFlat ? flatButtonStyles : buttonStyles)({ variant: "outline", size: "sm" })} self-start`}
      >
        <CloseIcon className="h-4 w-4 text-danger" />
        Cancel request
      </button>
      {isAsking && (
        <MessagePopup
          title="Cancel this request?"
          detail={`The leader of ${groupTitle} will not see it any more.`}
          cancelLabel="Keep it"
          confirmLabel="Yes, cancel"
          busyLabel="Cancelling..."
          isBusy={isBusy}
          onCancel={() => setIsAsking(false)}
          onConfirm={cancel}
        />
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
