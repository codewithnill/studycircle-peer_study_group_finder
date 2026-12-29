// "use client" must be the very first line. this part runs in the browser and listens to the keyboard.
"use client";

// borrows the small label of the project.
import { Tooltip } from "@/components/ui/tooltip";
// useEffect runs code after a draw. useRef holds the close button. useState remembers the mute state.
import { useEffect, useRef, useState } from "react";
// borrows the move to another page.
import { useRouter } from "next/navigation";
// borrows the small menu and its drawings.
import { RowMenu, type RowMenuItem } from "@/components/ui/row-menu";
import { BellIcon, BellOffIcon, ChevronDownIcon, FlagIcon, GroupsIcon, LogoutIcon } from "@/components/ui/icons";
// borrows the words of a failure, and the mute requests.
import { getErrorMessage } from "@/lib/api-error";
import { getGroupMuted, INBOX_CHANGED_EVENT, setGroupMuted } from "@/lib/inbox";
// "Link" moves to another page without loading the whole site again.
import Link from "next/link";
// borrows the shared chat values, to know when the chat list is open.
import { useChatDock } from "@/components/messages/chat-dock-context";
// borrows the chat itself.
import { ChatPanel } from "@/components/groups/chat-panel";
// borrows the color of a round picture, so a group has the same color here and in the chat list.
import { avatarColor } from "@/lib/avatar";
// borrows the helper that makes two letters from a name.
import { getInitials } from "@/lib/initials";
// borrows the type that says why the chat closed.
import type { ChatLostReason } from "@/hooks/use-group-chat";
// borrows the shape of a group.
import type { GroupDetails } from "@/types/group";

// what the window needs: the group, and what to do on close or on lost access.
type ChatDrawerProps = {
  group: GroupDetails;
  onClose: () => void;
  onLost: (reason: ChatLostReason) => void;
};

/**
 * the chat window at the bottom right of the screen. on a phone it covers the whole screen.
 * on a computer the page stays usable behind it.
 */
export function ChatDrawer({ group, onClose, onLost }: ChatDrawerProps) {
  const { isListOpen, askReport, askLeave } = useChatDock();
  const router = useRouter();
  // whether this chat is muted, and the words of a failed mute.
  const [isMuted, setIsMuted] = useState(false);
  const [muteError, setMuteError] = useState("");
  // holds the close button, so the focus can be moved to it.
  const closeRef = useRef<HTMLButtonElement>(null);

  // moves the keyboard focus into the window when it opens, so keyboard users start inside it.
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  // asks for the mute state, and asks again when the chat list changes it.
  useEffect(() => {
    let ignore = false;
    function load() {
      getGroupMuted(group.id)
        .then((value) => {
          if (!ignore) setIsMuted(value);
        })
        // a failed check keeps the old state.
        .catch(() => {});
    }
    load();
    window.addEventListener(INBOX_CHANGED_EVENT, load);
    return () => {
      ignore = true;
      window.removeEventListener(INBOX_CHANGED_EVENT, load);
    };
  }, [group.id]);

  // on a phone the window covers the whole screen, so it is closed to show a page.
  function closeOnPhone() {
    if (window.matchMedia("(max-width: 639px)").matches) onClose();
  }

  // the choices of the arrow menu.
  const target = { group_id: group.id, title: group.title, my_role: group.my_role === "leader" ? ("leader" as const) : ("member" as const) };
  const choices: RowMenuItem[] = [
    {
      label: "View group",
      Icon: GroupsIcon,
      onSelect: () => {
        closeOnPhone();
        router.push(`/groups/${group.id}`);
      },
    },
    {
      label: isMuted ? "Unmute" : "Mute",
      Icon: isMuted ? BellIcon : BellOffIcon,
      onSelect: () => {
        setMuteError("");
        setGroupMuted(group.id, !isMuted).catch((failure: unknown) => setMuteError(getErrorMessage(failure)));
      },
    },
    // safety: this only hides the choice from the leader. the server checks every report.
    ...(target.my_role === "leader" ? [] : [{ label: "Report chat", Icon: FlagIcon, onSelect: () => askReport(target) }]),
    { label: "Leave group", Icon: LogoutIcon, isDanger: true, onSelect: () => askLeave(target) },
  ];

  return (
    // "aside" is a side area of a page. "h-dvh" is the height of the visible screen.
    // the "sm:" classes turn the full screen into a small window from 640px.
    // "max-h" keeps the window inside a short screen.
    <aside
      aria-label="Group chat"
      // the escape key closes the window, while the focus is inside it.
      onKeyDown={(event) => {
        // an escape already used by the menu closes only the menu.
        if (event.key === "Escape" && !event.defaultPrevented) onClose();
      }}
      // while the chat list is open, the window moves left, so its left side shows beside the list.
      className={`fixed right-0 bottom-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-surface transition-[right] duration-200 motion-reduce:transition-none sm:bottom-5 sm:h-136 sm:max-h-[calc(100dvh-6rem)] sm:w-96 sm:rounded-2xl sm:border sm:border-primary/70 sm:shadow-glow ${
        isListOpen ? "sm:right-17" : "sm:right-5"
      }`}
    >
      {/* the top bar: two letters of the group, the group name, and the close button. */}
      <div className="flex items-center gap-3 border-b border-line bg-linear-to-r from-primary-strong/30 to-electric/15 px-4 py-3">
        {/* the picture and the name lead to the page of the group. "flex-1" takes the free width. */}
        <Tooltip label={group.title} className="flex min-w-0">
          <Link
            href={`/groups/${group.id}`}
            aria-label={`View the group ${group.title}`}
            // on a phone the window covers the whole screen, so it is closed to show the page.
            onClick={closeOnPhone}
            className="group/head flex min-w-0 items-center gap-3 rounded-lg"
          >
            {/* decoration only, because the name is written next to it. */}
            <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br font-display text-xs font-bold text-white ring-primary transition group-hover/head:ring-2 ${avatarColor(group.id)}`}>
              {getInitials(group.title)}
            </span>
            <span className="block min-w-0">
              {/* "truncate" cuts a long title with "...". */}
              <h2 className="truncate font-display text-base font-semibold">{group.title}</h2>
              <span className="block text-xs text-muted">
                Group chat · {group.member_count} {group.member_count === 1 ? "member" : "members"}
              </span>
            </span>
          </Link>
        </Tooltip>
        {/* the arrow beside the name. */}
        <RowMenu label="Chat options" TriggerIcon={ChevronDownIcon} className="shrink-0" items={choices} />
        {/* takes the free width, so the close button stays at the right end. */}
        <span className="-ml-3 flex-1" />
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="rounded-lg px-3 py-1.5 text-lg text-muted transition hover:bg-surface hover:text-foreground"
        >
          ✕
        </button>
      </div>

      {muteError && (
        <p role="alert" className="px-4 py-2 text-xs text-danger">
          {muteError}
        </p>
      )}

      {/* the messages and the message box. */}
      <ChatPanel group={group} onLost={onLost} />
    </aside>
  );
}