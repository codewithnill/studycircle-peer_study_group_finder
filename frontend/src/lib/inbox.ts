// borrows the one shared api client, so every request sends the login cookie.
import { api } from "@/lib/api";
// borrows the shape of one page of the chat list.
import type { InboxPage } from "@/types/inbox";

// how many groups one load of the chat list brings.
export const INBOX_PER_PAGE = 20;

// the name of the "a chat was read" event inside this browser tab.
export const INBOX_CHANGED_EVENT = "studycircle:inbox-changed";

/** asks for one page of the chat list, the newest message first. */
export async function listInbox(page: number, search = ""): Promise<InboxPage> {
  // an empty search is not sent at all.
  const response = await api.get<InboxPage>("/users/me/inbox", {
    params: { page, limit: INBOX_PER_PAGE, search: search || undefined },
  });
  return response.data;
}

/** asks for the total of unread messages, for the number in the header. */
export async function getUnreadMessageCount(): Promise<number> {
  const response = await api.get<{ data: { unread_count: number } }>("/users/me/inbox/unread-count");
  return response.data.data.unread_count;
}

/**
 * tells the server that everything in one group chat has been seen, then tells the header.
 * safety: the server checks that the person is still a member.
 */
export async function markGroupRead(groupId: number): Promise<void> {
  await api.post(`/groups/${groupId}/messages/read`);
  window.dispatchEvent(new Event(INBOX_CHANGED_EVENT));
}

/** writes the age of a message in very few letters, for example "5m", "2h", "3d", or "4w". */
export function formatShortAgo(iso: string): string {
  // whole minutes since then. a clock that is slightly off can give less than 0, so 0 is the lowest.
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d` : `${Math.floor(days / 7)}w`;
}

/** makes one group chat look unread again, then tells the header. */
export async function markGroupUnread(groupId: number): Promise<void> {
  await api.post(`/groups/${groupId}/messages/unread`);
  window.dispatchEvent(new Event(INBOX_CHANGED_EVENT));
}

/** asks whether one group chat is muted. */
export async function getGroupMuted(groupId: number): Promise<boolean> {
  const response = await api.get<{ data: { is_muted: boolean } }>(`/groups/${groupId}/mute`);
  return response.data.data.is_muted;
}

/** pins or unpins one group chat, then tells the header. the server allows 3 pins. */
export async function setGroupPinned(groupId: number, isPinned: boolean): Promise<void> {
  if (isPinned) await api.post(`/groups/${groupId}/pin`);
  else await api.delete(`/groups/${groupId}/pin`);
  window.dispatchEvent(new Event(INBOX_CHANGED_EVENT));
}

/** mutes or unmutes one group chat, then tells the header. */
export async function setGroupMuted(groupId: number, isMuted: boolean): Promise<void> {
  if (isMuted) await api.post(`/groups/${groupId}/mute`);
  else await api.delete(`/groups/${groupId}/mute`);
  window.dispatchEvent(new Event(INBOX_CHANGED_EVENT));
}

// the name of the "this person left a group from the chat list" event.
export const GROUP_LEFT_EVENT = "studycircle:group-left";
