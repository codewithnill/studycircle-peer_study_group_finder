// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useState remembers a value between draws.
import { useEffect, useState } from "react";
// Link moves between pages without a full reload.
import Link from "next/link";
// useRouter changes the address from code. useSearchParams reads the "?page=2" part of it.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the colored drawing of each type.
import { NotificationIcon } from "@/components/notifications/notification-icon";
// borrows the shared button look, states, page buttons, and the double tick.
import { buttonStyles } from "@/components/ui/button-styles";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { BackIcon, CheckIcon, DoubleTickIcon, SearchIcon, TrashIcon, UnreadIcon, ChevronRightIcon } from "@/components/ui/icons";
// borrows the name with a hover card.
import { StudentNameWithCard } from "@/components/admin/user-hover-card";
// borrows the "are you sure?" popup.
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
// borrows the three-dot menu.
import { RowMenu, type RowMenuItem } from "@/components/ui/row-menu";
import { LoadingState } from "@/components/ui/loading-state";
import { Pagination } from "@/components/ui/pagination";
// borrows the hook that notices a return to this tab.
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
import { useUnreadNotifications } from "@/hooks/use-unread-notifications";
// borrows the hook that reads who is logged in.
import { useAuth } from "@/hooks/use-auth";
// borrows the error helper.
import { getErrorMessage } from "@/lib/api-error";
// borrows the api calls and the small helpers of notifications.
import {
  deleteNotification,
  formatAgo,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  markNotificationUnread,
  notificationHref,
  type NotificationsReply,
} from "@/lib/notifications";
// borrows the shape of one row. "import type" loads no running code.
import type { AppNotification } from "@/types/notification";

// a page number is a whole number with no leading zero.
const PAGE_PATTERN = /^[1-9][0-9]{0,5}$/;

// the look of a name. it is bold, and never underlined. a name that opens a page changes color under the mouse.
const NAME = "font-bold text-foreground";
// "pointer-events-auto" lets this link be pressed, although the text around it lets clicks pass through.
const NAME_LINK = `${NAME} pointer-events-auto rounded transition hover:text-accent`;

/**
 * a bold name. with an address it is a link, without one it is plain bold text.
 */
function Name({ href, onClick, children }: { href: string | null; onClick: () => void; children: string }) {
  if (href === null) return <strong className={NAME}>{children}</strong>;
  return (
    <Link href={href} onClick={onClick} className={NAME_LINK}>
      {children}
    </Link>
  );
}

/**
 * writes the sentence with its names: the group name opens the group, and the student's name opens the profile.
 * safety: the names were typed by people. they are placed as plain text, never as html.
 * safety: both addresses are built from numbers only.
 */
function Sentence({ item, onOpen }: { item: AppNotification; onOpen: () => void }) {
  const { message, group_title: group, group_id, actor_id, type } = item;
  // the student's name is everything before these words, in a join request only.
  const person = type === "join_request_received" ? Math.max(message.indexOf(" asked to join "), 0) : 0;
  const rest = message.slice(person);
  // a report notice writes the group name after "in" or "the group". looking for those words too
  // stops a short group name, like "team", from making the wrong word bold.
  const isReport = type === "report_reviewed";
  const before = isReport ? ([" in ", "the group "].find((words) => rest.includes(`${words}${group}`)) ?? "") : "";
  // where the group name starts in the rest of the sentence, or -1 when it is not there.
  const found = group ? rest.indexOf(`${before}${group}`) : -1;
  const at = found >= 0 ? found + before.length : -1;

  return (
    <>
      {person > 0 &&
        (actor_id ? (
          <StudentNameWithCard id={actor_id} name={message.slice(0, person)} className={NAME_LINK} onClick={onOpen} />
        ) : (
          <strong className={NAME}>{message.slice(0, person)}</strong>
        ))}
      {group && at >= 0 ? (
        <>
          {rest.slice(0, at)}
          {/* in a report notice the name is only bold, because pressing that notice only marks it as read. */}
          <Name href={group_id === null || isReport ? null : `/groups/${group_id}`} onClick={onOpen}>
            {group}
          </Name>
          {rest.slice(at + group.length)}
        </>
      ) : (
        rest
      )}
    </>
  );
}

/**
 * one row. a see-through link (or button) covers the whole row, and the names sit above it as their own links.
 * a link inside a link is not allowed in html, so they are built side by side.
 */
type RowProps = { item: AppNotification; onOpen: () => void; onUnread: () => void; onDelete: () => void };

function Row({ item, onOpen, onUnread, onDelete }: RowProps) {
  const href = notificationHref(item);
  // the words a screen reader says for the covering link.
  const label = `${item.is_read ? "" : "Unread: "}${item.message}`;
  const cover = "absolute inset-0 h-full w-full";
  // the choices of the three-dot menu. "onOpen" also is what marks a row as read.
  const choices: RowMenuItem[] = [
    item.is_read
      ? { label: "Mark as unread", Icon: UnreadIcon, onSelect: onUnread }
      : { label: "Mark as read", Icon: CheckIcon, onSelect: onOpen },
    { label: "Delete notification", Icon: TrashIcon, isDanger: true, onSelect: onDelete },
  ];

  return (
    <li className={`group relative transition hover:bg-primary/10 ${item.is_read ? "" : "bg-surface-raised/70"}`}>
      {href ? (
        <Link href={href} onClick={onOpen} aria-label={label} className={cover} />
      ) : (
        <button type="button" onClick={onOpen} aria-label={label} className={cover} />
      )}
      {/* "pointer-events-none" lets a click on the drawing or the plain words reach the cover below. */}
      <div className="pointer-events-none relative flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5">
        <NotificationIcon type={item.type} />
        {/* "min-w-0" lets a long sentence wrap instead of pushing the row wider than a phone. */}
        <div className="min-w-0 flex-1">
          <p className={`text-sm wrap-break-word sm:text-[15px] ${item.is_read ? "text-muted" : "text-foreground"}`}>
            <Sentence item={item} onOpen={onOpen} />
          </p>
          <p className="mt-0.5 text-xs wrap-break-word text-muted">
            {/* the group name is written here only when the sentence does not hold it. */}
            {item.group_title && !item.message.includes(item.group_title) ? `${item.group_title} · ` : ""}
            {formatAgo(item.created_at)}
          </p>
        </div>
        {!item.is_read && <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent shadow-[0_0_10px_2px_rgba(34,211,238,0.6)]" />}
        {/* shown under the mouse, with the keyboard, and always on a phone. */}
        <RowMenu
          label="Notification options"
          items={choices}
          className="shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
        />
        {/* a row with nowhere to go keeps an unseen arrow, so the blue dots stay in one line. */}
        <ChevronRightIcon className={`shrink-0 h-4 w-4 text-muted ${href ? "" : "invisible"}`} />
      </div>
    </li>
  );
}

// the answer of the last load, with the page it belongs to.
type Result =
  | { page: number; status: "ready"; reply: NotificationsReply }
  | { page: number; status: "error"; message: string };

/**
 * the whole notifications page: the own notifications, newest first.
 */
export function NotificationList() {
  const router = useRouter();
  const { user } = useAuth();
  // safety: the address can hold any text. anything that is not a plain number means page 1.
  const pageText = useSearchParams().get("page") ?? "";
  const page = PAGE_PATTERN.test(pageText) ? Number(pageText) : 1;
  // the unread number under the title.
  const unread = useUnreadNotifications(user?.id ?? null, "/notifications");

  const [result, setResult] = useState<Result | null>(null);
  // grows on each reload, so the effect below runs again.
  const [attempt, setAttempt] = useState(0);
  // true while "mark all as read" is on the way, so it cannot be pressed twice.
  const [isMarking, setIsMarking] = useState(false);
  // why "mark all as read" did not work.
  const [markError, setMarkError] = useState("");

  // loads one page.
  useEffect(() => {
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;

    listNotifications(page)
      .then((reply) => {
        if (!ignore) setResult({ page, status: "ready", reply });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        // a failed quiet refresh keeps the list already on screen.
        setResult((old) =>
          old?.page === page && old.status === "ready" ? old : { page, status: "error", message: getErrorMessage(error) },
        );
      });

    return () => {
      ignore = true;
    };
  }, [page, attempt]);

  // checks for news when the person comes back to this tab.
  useRefreshOnReturn(() => setAttempt((value) => value + 1));

  // only an answer for the page in the address counts.
  const current = result?.page === page ? result : null;
  const reply = current?.status === "ready" ? current.reply : null;
  // the button is useful when anything is unread, on this page or on another one.
  const hasUnread = unread > 0 || (reply?.data.some((item) => !item.is_read) ?? false);

  // moves to another page.
  function goToPage(next: number) {
    router.push(next === 1 ? "/notifications" : `/notifications?page=${next}`);
  }

  // marks everything as read, then loads the page again.
  async function markAll() {
    setIsMarking(true);
    setMarkError("");
    try {
      await markAllNotificationsRead();
      setAttempt((value) => value + 1);
    } catch (error) {
      setMarkError(getErrorMessage(error));
    } finally {
      setIsMarking(false);
    }
  }

  // runs when a row is pressed. the page does not wait, so moving on feels instant.
  // the row that is asked about, or null while no popup is open.
  const [toDelete, setToDelete] = useState<AppNotification | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // removes the chosen row. an emptied last page steps back to the page before.
  async function removeRow(item: AppNotification) {
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteNotification(item.id);
      setToDelete(null);
      if (reply?.data.length === 1 && page > 1) goToPage(page - 1);
      else setAttempt((value) => value + 1);
    } catch (error) {
      setDeleteError(getErrorMessage(error));
    }
    setIsDeleting(false);
  }

  // makes one read row unread again.
  async function unreadRow(item: AppNotification) {
    setMarkError("");
    try {
      await markNotificationUnread(item.id);
      setAttempt((value) => value + 1);
    } catch (error) {
      setMarkError(getErrorMessage(error));
    }
  }

  function openRow(item: AppNotification) {
    if (item.is_read) return;
    markNotificationRead(item.id)
      // a row without a link stays on this page, so the list is loaded again.
      .then(() => setAttempt((value) => value + 1))
      // when this fails, the row simply stays unread.
      .catch(() => {});
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Notifications</h1>
          {/* the unread number sits in a small cyan label. */}
          {unread > 0 ? (
            <p className="self-start rounded-full border border-accent/40 bg-accent/10 px-3 py-0.5 text-sm font-semibold text-accent">{unread} unread</p>
          ) : (
            <p className="text-muted">News from your study groups.</p>
          )}
        </div>
        {hasUnread && (
          <button type="button" onClick={markAll} disabled={isMarking} className={`${buttonStyles({ variant: "outline" })} gap-2 disabled:opacity-50`}>
            <DoubleTickIcon />
            {isMarking ? "Marking..." : "Mark all as read"}
          </button>
        )}
      </header>

      {markError && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {markError}
        </p>
      )}

      {!current && <LoadingState label="Loading your notifications..." />}

      {current?.status === "error" && (
        <ErrorState
          title="Could not load your notifications"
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
          title="No notifications yet"
          message="News about your groups and join requests will show here."
          action={{ icon: <SearchIcon className="h-4 w-4" />, label: "Find groups", href: "/groups" }}
        />
      )}

      {/* a page number that is too big, for example from an old link. */}
      {reply && reply.meta.total > 0 && reply.data.length === 0 && (
        <EmptyState
          title="This page has no notifications"
          message="The page number is too big."
          action={{ icon: <BackIcon className="h-4 w-4" />, label: "Go to page 1", onClick: () => goToPage(1) }}
        />
      )}

      {reply && reply.data.length > 0 && (
        // the card keeps its shape. it only gets a thin colored line on top and a soft glow.
        <div className="overflow-hidden rounded-2xl border border-primary/30 bg-surface/70 shadow-[0_10px_30px_-18px_rgba(139,92,246,0.8)]">
          <span aria-hidden="true" className="block h-1 bg-linear-to-r from-primary via-electric to-accent" />
          <ul className="divide-y divide-line">
          {reply.data.map((item) => (
            <Row key={item.id} item={item} onOpen={() => openRow(item)} onUnread={() => void unreadRow(item)} onDelete={() => {
                setDeleteError("");
                setToDelete(item);
              }} />
          ))}
          </ul>
        </div>
      )}

      {reply && reply.data.length > 0 && (
        <Pagination page={page} totalPages={reply.meta.total_pages} onChange={goToPage} label="Notifications pages" />
      )}
      {toDelete && (
        <ConfirmDialog
          title="Delete this notification?"
          icon="trash"
          detail="It is removed for good and cannot be brought back."
          confirmLabel="Delete"
          busyLabel="Deleting..."
          isBusy={isDeleting}
          error={deleteError}
          onCancel={() => setToDelete(null)}
          onConfirm={() => void removeRow(toDelete)}
        />
      )}
    </div>
  );
}
