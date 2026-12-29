// "use client" must be the very first line. this part listens to the mouse and the keyboard.
"use client";

// borrows the small label of the project.
import { Tooltip } from "@/components/ui/tooltip";
// useEffect runs code after a draw. useRef holds the box. useState remembers the chosen tab.
import { useEffect, useRef, useState } from "react";
// borrows the shared states.
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the three-dot menu and the drawings of its choices.
import { RowMenu, type RowMenuItem } from "@/components/ui/row-menu";
import { BellIcon, BellOffIcon, CheckIcon, FlagIcon, GroupsIcon, LogoutIcon, UnreadIcon, PinIcon, SearchIcon } from "@/components/ui/icons";
// borrows the words of a failure.
import { getErrorMessage } from "@/lib/api-error";
// borrows the type of the live list.
import type { useInbox } from "@/hooks/use-inbox";
// borrows the color and the letters of the group picture.
import { avatarColor } from "@/lib/avatar";
import { getInitials } from "@/lib/initials";
// borrows the short age of a message and the menu requests.
import { formatShortAgo, markGroupRead, markGroupUnread, setGroupMuted, setGroupPinned } from "@/lib/inbox";
// borrows the shape of one row.
import type { InboxItem } from "@/types/inbox";

type MessagesPopupProps = {
  userId: number;
  inbox: ReturnType<typeof useInbox>;
  onClose: () => void;
  onPick: (groupId: number) => void;
  // opens the page of the group.
  onView: (groupId: number) => void;
  // "report" and "leave" open a popup, which lives outside this list.
  onReport: (item: InboxItem) => void;
  onLeave: (item: InboxItem) => void;
};

// how close to the bottom (in pixels) starts the load of more groups.
const NEAR_END_PX = 80;

/**
 * the chat list under the message button. it is as wide as the chat window. an open chat
 * moves to the left meanwhile, so its left side stays visible behind the list.
 */
export function MessagesPopup({ userId, inbox, onClose, onPick, onView, onReport, onLeave }: MessagesPopupProps) {
  const boxRef = useRef<HTMLElement>(null);
  const [onlyUnread, setOnlyUnread] = useState(false);
  // the words of a failed menu action.
  const [actionError, setActionError] = useState("");

  // the search is emptied when the list closes, so the next opening shows every chat.
  const { setTyped } = inbox;
  useEffect(() => () => setTyped(""), [setTyped]);

  // runs one request of the menu. the list updates itself through the live events.
  function run(action: Promise<void>) {
    setActionError("");
    action.catch((failure: unknown) => setActionError(getErrorMessage(failure)));
  }

  // the choices of one row.
  function menuFor(item: InboxItem): RowMenuItem[] {
    const id = item.group_id;
    const choices: RowMenuItem[] = [];
    if (item.unread_count > 0) {
      choices.push({ label: "Mark as read", Icon: CheckIcon, onSelect: () => run(markGroupRead(id)) });
    } else if (item.last_message !== null) {
      choices.push({ label: "Mark as unread", Icon: UnreadIcon, onSelect: () => run(markGroupUnread(id)) });
    }
    choices.push({
      label: item.is_muted ? "Unmute" : "Mute",
      Icon: item.is_muted ? BellIcon : BellOffIcon,
      onSelect: () => run(setGroupMuted(id, !item.is_muted)),
    });
    choices.push({
      label: item.is_pinned ? "Unpin chat" : "Pin chat",
      Icon: PinIcon,
      onSelect: () => run(setGroupPinned(id, !item.is_pinned)),
    });
    choices.push({ label: "View group", Icon: GroupsIcon, onSelect: () => onView(id) });
    // safety: this only hides the choice from the leader. the server checks every report.
    if (item.my_role !== "leader") {
      choices.push({ label: "Report chat", Icon: FlagIcon, onSelect: () => onReport(item) });
    }
    choices.push({ label: "Leave group", Icon: LogoutIcon, isDanger: true, onSelect: () => onLeave(item) });
    return choices;
  }

  // puts the keyboard inside the list, and closes the list on a click outside or on escape.
  // the list takes the keyboard once, when it opens. doing it again on a later draw
  // would pull the cursor out of the search bar after every letter.
  useEffect(() => {
    boxRef.current?.focus();
  }, []);

  useEffect(() => {
    function handlePointer(event: PointerEvent) {
      const target = event.target as Element;
      // the header button closes the list by itself.
      if (boxRef.current?.contains(target) || target.closest("[data-messages-button]")) return;
      // the chat window moves back when the list closes. so the list closes after the click,
      // otherwise the clicked thing slides away before the click is finished.
      if (target.closest('aside[aria-label="Group chat"]')) {
        document.addEventListener("click", onClose, { once: true });
        return;
      }
      onClose();
    }
    function handleKey(event: KeyboardEvent) {
      // an escape already used by a row menu closes only that menu.
      if (event.key === "Escape" && !event.defaultPrevented) onClose();
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("click", onClose);
    };
  }, [onClose]);

  const items = inbox.items === null ? null : inbox.items.filter((item) => !onlyUnread || item.unread_count > 0);

  return (
    <section
      ref={boxRef}
      tabIndex={-1}
      aria-label="Chats"
      className="fixed inset-x-2 top-16 bottom-2 z-60 flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-black/70 focus:outline-none sm:inset-x-auto sm:top-18.5 sm:right-5 sm:bottom-5 sm:w-96"
    >
      <div className="px-4 pt-3 pb-2">
        <h2 className="font-display text-xl font-bold">Chats</h2>
        {/* the search bar. it looks for a group by its name. */}
        <label className="mt-3 mb-1 flex items-center gap-2 rounded-full border border-line bg-background/60 px-3 py-2 text-muted focus-within:border-primary">
          <SearchIcon className="h-4 w-4 shrink-0" />
          <input
            type="search"
            aria-label="Search group chats"
            placeholder="Search group chats"
            maxLength={100}
            value={inbox.typed}
            onChange={(event) => inbox.setTyped(event.target.value)}
            // the first escape empties the bar, and does not close the list.
            onKeyDown={(event) => {
              if (event.key !== "Escape" || inbox.typed === "") return;
              event.preventDefault();
              inbox.setTyped("");
            }}
            className="w-full bg-transparent text-sm text-foreground outline-none"
          />
        </label>
        {/* the two filters. "aria-pressed" tells which one is on. */}
        <div className="mt-2 flex gap-2">
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={onlyUnread === value}
              onClick={() => setOnlyUnread(value)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                onlyUnread === value ? "bg-primary/20 text-violet-300" : "text-muted hover:bg-surface-raised"
              }`}
            >
              {value ? "Unread" : "All"}
            </button>
          ))}
        </div>
      </div>

      {actionError && (
        <p role="alert" className="px-4 pb-2 text-xs text-danger">
          {actionError}
        </p>
      )}

      {/* the scroll box. reaching its end loads more groups. */}
      <div
        onScroll={(event) => {
          const box = event.currentTarget;
          // after a failure, only the button tries again.
          if (!inbox.error && box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_END_PX) inbox.loadMore();
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2"
      >
        {items === null ? (
          inbox.error ? (
            <ErrorState title="Could not load the chats" message={inbox.error} onRetry={inbox.retry} />
          ) : (
            <LoadingState label="Loading chats..." />
          )
        ) : items.length === 0 ? (
          <EmptyState
            title={inbox.shownSearch ? "No chat found" : onlyUnread ? "Nothing unread" : "No group chats yet"}
            message={
              inbox.shownSearch
                ? "No group name matches these words."
                : onlyUnread
                  ? "All messages have been seen."
                  : "Join or create a group to start chatting."
            }
          />
        ) : (
          <ul className="flex flex-col gap-0.5">
            {items.map((item) => {
              const last = item.last_message;
              const isNew = item.unread_count > 0;
              // the first name is enough in a short line.
              const writer = last === null ? "" : last.author.id === userId ? "You" : last.author.name.split(" ")[0];
              return (
                // "group" shows the dots while the mouse is over the row.
                <li key={item.group_id} className="group relative">
                  <button
                    type="button"
                    onClick={() => {
                      // picking a chat also clears its unread mark, even when it is already open.
                      if (item.unread_count > 0) run(markGroupRead(item.group_id));
                      onPick(item.group_id);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition group-hover:bg-surface-raised group-hover:pr-12 group-focus-within:pr-12 [@media(hover:none)]:pr-12 ${
                      isNew ? "bg-surface-raised/70" : ""
                    }`}
                  >
                    {/* decoration only, because the name is written next to it. */}
                    <span
                      aria-hidden="true"
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br font-display text-sm font-bold text-white ${avatarColor(item.group_id)}`}
                    >
                      {getInitials(item.title)}
                    </span>
                    {/* "min-w-0" lets the long lines be cut with "...". */}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-semibold">
                        {item.is_pinned && (
                          <span className="shrink-0 text-accent">
                            <PinIcon className="h-4 w-4" />
                            <span className="sr-only">pinned, </span>
                          </span>
                        )}
                        {/* the label shows the full name when the mouse rests on a cut one. */}
                        <Tooltip label={item.title} className="truncate">
                          {item.title}
                        </Tooltip>
                        {item.is_muted && (
                          <span className="shrink-0 text-muted">
                            <BellOffIcon className="h-3.5 w-3.5" />
                            <span className="sr-only">, muted</span>
                          </span>
                        )}
                      </span>
                      <span className={`mt-1 flex gap-1 text-sm ${isNew ? "font-semibold text-foreground" : "text-muted"}`}>
                        {/* safety: the message is shown as plain text, never as html. */}
                        <span className="truncate">{last === null ? "No messages yet" : `${writer}: ${last.body}`}</span>
                        {last !== null && <span className="shrink-0 text-muted">· {formatShortAgo(last.created_at)}</span>}
                      </span>
                    </span>
                    {isNew && (
                      <span
                        className={`shrink-0 rounded-full px-2 text-[11px] font-bold leading-5 ${
                          item.is_muted ? "bg-line text-muted" : "bg-accent text-background"
                        }`}
                      >
                        {item.unread_count > 99 ? "99+" : item.unread_count}
                        <span className="sr-only"> unread</span>
                      </span>
                    )}
                  </button>
                  {/* the menu button sits beside the row button, because a button cannot hold a button.
                      on a phone there is no mouse, so it is always shown there. */}
                  <RowMenu
                    label={`Options for ${item.title}`}
                    items={menuFor(item)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                  />
                </li>
              );
            })}
          </ul>
        )}

        {/* more groups: the button also works when the list is too short to scroll. */}
        {items !== null && (inbox.hasMore || inbox.error) && (
          <div className="flex flex-col items-center gap-1 py-2">
            {inbox.error && (
              <p role="alert" className="text-xs text-danger">
                {inbox.error}
              </p>
            )}
            <button
              type="button"
              onClick={inbox.error ? inbox.retry : inbox.loadMore}
              disabled={inbox.isLoadingMore && !inbox.error}
              className="rounded-lg px-3 py-1 text-xs font-semibold text-accent hover:bg-surface-raised"
            >
              {inbox.error ? "Try again" : inbox.isLoadingMore ? "Loading..." : "Load more"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
