// "use client" must be the very first line. the buttons react to clicks, so this runs in the browser.
"use client";

// useState remembers a value between draws.
import { useState } from "react";
// borrows the shared button look with small corners.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the three small drawings of the buttons.
import { ArchiveIcon, LockIcon, UnlockIcon } from "@/components/ui/icons";
// borrows the one message box of the app, used to ask "are you sure?".
import { MessagePopup } from "@/components/ui/message-popup";
// borrows the helper that turns any error into one short, safe message.
import { getErrorMessage } from "@/lib/api-error";
// borrows the api call that changes the status, and the three possible changes.
import { changeGroupStatus, type GroupStatusAction } from "@/lib/group-status";
// borrows the shape of a group. "import type" loads no running code.
import type { GroupDetails } from "@/types/group";

// the words and looks of each change, written in one place.
const ACTIONS = {
  close: {
    label: "Close group",
    Icon: LockIcon,
    iconColor: "text-amber-400",
    title: "Close this group?",
    detail:
      "No new join requests. Waiting requests are rejected and upcoming sessions are cancelled. Members keep the chat, posts and files. You can reopen it later.",
    icon: "lock",
    tone: "primary",
    busyLabel: "Closing...",
  },
  archive: {
    label: "Archive",
    Icon: ArchiveIcon,
    iconColor: "text-danger",
    title: "Archive this group?",
    detail:
      "It becomes read-only history. Waiting requests are rejected and upcoming sessions are cancelled. This cannot be undone.",
    icon: "archive",
    // red, because there is no way back.
    tone: "danger",
    busyLabel: "Archiving...",
  },
  reopen: {
    label: "Reopen",
    Icon: UnlockIcon,
    iconColor: "text-primary",
    title: "Reopen this group?",
    detail: "Students can ask to join again. Cancelled sessions and rejected requests stay as they are.",
    icon: "unlock",
    tone: "primary",
    busyLabel: "Reopening...",
  },
} as const;

// which buttons each status gets. an archived group gets none.
const BUTTONS: Record<GroupDetails["status"], GroupStatusAction[]> = {
  active: ["close", "archive"],
  closed: ["reopen", "archive"],
  archived: [],
};

// what the buttons need: the group, what to do after a change, and what to do after a failure.
type GroupStatusButtonsProps = {
  group: GroupDetails;
  onChanged: (group: GroupDetails) => void;
  onFailed: () => void;
};

/**
 * the leader's buttons to close, archive, or reopen the group. each one asks first.
 * it solves a real problem: a finished group stops showing up for students who look for one.
 */
export function GroupStatusButtons({ group, onChanged, onFailed }: GroupStatusButtonsProps) {
  // the change being asked about, or null while no popup is open.
  const [asking, setAsking] = useState<GroupStatusAction | null>(null);
  // true while the server is working.
  const [isBusy, setIsBusy] = useState(false);
  // the words of a failure, or an empty text.
  const [error, setError] = useState("");

  // opens the popup with no old error in it.
  function ask(action: GroupStatusAction) {
    setError("");
    setAsking(action);
  }

  // runs after "yes" in the popup.
  async function confirm(action: GroupStatusAction) {
    setIsBusy(true);
    setError("");
    try {
      const changed = await changeGroupStatus(group.id, action);
      setAsking(null);
      onChanged(changed);
    } catch (caught) {
      // the popup stays open and shows why it failed.
      setError(getErrorMessage(caught));
      // the group may have changed somewhere else, so the page is loaded again.
      onFailed();
    } finally {
      // runs after success and after failure.
      setIsBusy(false);
    }
  }

  const open = asking ? ACTIONS[asking] : null;

  return (
    <>
      {BUTTONS[group.status].map((action) => {
        // a capital first letter lets react draw "Icon" as a component.
        const { label, Icon, iconColor } = ACTIONS[action];
        return (
          <button key={action} type="button" onClick={() => ask(action)} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            <Icon className={`h-4 w-4 ${iconColor}`} />
            {label}
          </button>
        );
      })}

      {asking && open && (
        <MessagePopup
          title={open.title}
          detail={open.detail}
          icon={open.icon}
          tone={open.tone}
          confirmLabel={open.label}
          busyLabel={open.busyLabel}
          isBusy={isBusy}
          onCancel={() => setAsking(null)}
          onConfirm={() => confirm(asking)}
        >
          {/* "role=alert" makes a screen reader say the failure at once. */}
          {error ? (
            <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-danger">
              {error}
            </p>
          ) : null}
        </MessagePopup>
      )}
    </>
  );
}
