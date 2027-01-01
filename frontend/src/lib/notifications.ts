// borrows the shared api client, which sends the login cookies.
import { api } from "@/lib/api";
// borrows the helper that writes "Today", "Yesterday", or a full date.
import { formatDay } from "@/lib/chat-time";
// borrows the page numbers shape and the notification shapes. "import type" loads no running code.
import type { PageMeta } from "@/types/group";
import type { AppNotification } from "@/types/notification";

// how many rows one page shows.
export const NOTIFICATIONS_PER_PAGE = 10;

// the name of a browser event. it is raised after a notification is read, so the bell counts again at once.
export const NOTIFICATIONS_CHANGED_EVENT = "studycircle:notifications-changed";

// the reply of the list: the rows of one page, and the page numbers.
export type NotificationsReply = {
  data: AppNotification[];
  meta: PageMeta;
};

/** gives one page of the own notifications, newest first. */
export async function listNotifications(page: number): Promise<NotificationsReply> {
  // "params" adds "?page=1&limit=10" to the address.
  const response = await api.get<NotificationsReply>("/users/me/notifications", {
    params: { page, limit: NOTIFICATIONS_PER_PAGE },
  });
  return response.data;
}

/** gives the number of unread notifications, for the red number on the bell. */
export async function getUnreadNotificationCount(): Promise<number> {
  // a single answer sits inside "data".
  const response = await api.get<{ data: { unread_count: number } }>("/users/me/notifications/unread-count");
  return response.data.data.unread_count;
}

/** marks one notification as read, then tells the bell. */
export async function markNotificationRead(id: number): Promise<void> {
  await api.post(`/notifications/${id}/read`);
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
}

/** makes one notification unread again, then tells the bell. */
export async function markNotificationUnread(id: number): Promise<void> {
  await api.post(`/notifications/${id}/unread`);
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
}

/** marks every notification as read, then tells the bell. */
export async function markAllNotificationsRead(): Promise<void> {
  await api.post("/users/me/notifications/read-all");
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
}

/**
 * gives the page that a notification leads to, or null when there is none.
 * safety: the address is built from the type and a number only, never from text in the notification.
 */
export function notificationHref({ type, group_id, related_id }: AppNotification): string | null {
  // a rejected person is not a member, so the own list of requests shows the reply of the leader.
  if (type === "join_request_rejected") return "/requests";
  // there is no page for own reports, so pressing the notice only marks it as read.
  if (type === "report_reviewed") return null;
  if (group_id === null) return null;
  const group = `/groups/${group_id}`;

  if (type === "join_request_received") return `${group}?tab=requests`;
  if (type === "session_created" || type === "session_cancelled") {
    // "session=40" makes the sessions tab open the right list and page, and mark that session.
    return related_id === null ? `${group}?tab=sessions` : `${group}?tab=sessions&session=${related_id}`;
  }
  if (type === "leader_post_created") return `${group}?tab=posts`;
  // approved, new leader, and changed status open the group itself.
  return group;
}

/** writes how long ago a time was, for example "5 minutes ago". older times are written as a day. */
export function formatAgo(iso: string): string {
  // whole minutes since then. a clock that is slightly off can give less than 0, so 0 is the lowest.
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;

  return formatDay(iso);
}

/** removes one notification for good, then tells the bell. */
export async function deleteNotification(id: number): Promise<void> {
  await api.delete(`/notifications/${id}`);
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
}
