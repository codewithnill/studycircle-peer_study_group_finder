// borrows the one shared api client, so the login cookies travel with every request.
import { api } from "@/lib/api";
// borrows the shape of the "meta" block of a list, and the shape of one request. "import type" loads no running code.
import type { PageMeta } from "@/types/group";
import type { MyJoinRequest } from "@/types/join-request";

// the longest message the server accepts. it must stay the same as the backend limit.
export const JOIN_MESSAGE_MAX_LENGTH = 500;

// how many requests one page of "my requests" shows.
export const REQUESTS_PER_PAGE = 10;

// the biggest page the server gives. used while looking for one group's request.
const LOOKUP_PAGE_SIZE = 50;

// the reply of a list: the requests of one page, and the page numbers.
export type MyRequestsReply = {
  data: MyJoinRequest[];
  meta: PageMeta;
};

/**
 * gives one page of the logged-in student's own requests, newest first.
 */
export async function listMyRequests(page: number, limit: number): Promise<MyRequestsReply> {
  // "params" adds "?page=1&limit=10" to the address.
  const response = await api.get<MyRequestsReply>("/users/me/join-requests", { params: { page, limit } });
  return response.data;
}

/**
 * gives the newest request of the student for one group, or null when there is none.
 * the group reply does not say this, so the student's own list is read page by page.
 */
export async function findMyLatestRequest(groupId: number): Promise<MyJoinRequest | null> {
  let page = 1;
  // the list is newest first, so the first match is the newest one.
  while (true) {
    const reply = await listMyRequests(page, LOOKUP_PAGE_SIZE);
    const found = reply.data.find((request) => request.group_id === groupId);
    if (found) return found;
    // stops after the last page.
    if (page >= reply.meta.total_pages) return null;
    page += 1;
  }
}

/**
 * sends a new join request. an empty message is allowed.
 * safety: the server takes the student from the login cookie, so no user id is sent.
 */
export async function sendJoinRequest(groupId: number, message: string): Promise<MyJoinRequest> {
  const response = await api.post<{ data: MyJoinRequest }>(`/groups/${groupId}/join-requests`, {
    message: message.trim(),
  });
  return response.data.data;
}

/**
 * takes back a pending request.
 */
export async function cancelJoinRequest(requestId: number): Promise<MyJoinRequest> {
  const response = await api.post<{ data: MyJoinRequest }>(`/join-requests/${requestId}/cancel`);
  return response.data.data;
}
