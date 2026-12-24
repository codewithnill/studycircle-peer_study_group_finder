// borrows the one shared api client, so the login cookies travel with every request.
import { api } from "@/lib/api";
// borrows the helpers that read the message and the status code of a failed request.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";

/**
 * takes the logged-in person out of the group.
 * safety: the server reads who is leaving from the login cookie, never from the page.
 */
export async function leaveGroup(groupId: number): Promise<void> {
  // "post" asks the server to do something. this action needs no body.
  await api.post(`/groups/${groupId}/leave`);
}

/**
 * removes one member. only the leader may do this.
 * safety: the server checks the leader again. hiding a button is not protection.
 */
export async function removeMember(groupId: number, userId: number): Promise<void> {
  // "delete" matches the backend route. the server keeps the row as history.
  await api.delete(`/groups/${groupId}/members/${userId}`);
}

/**
 * gives leadership to another active member. it happens at once.
 */
export async function handOverLeadership(groupId: number, newLeaderId: number): Promise<void> {
  // the key is written in snake_case (words joined with "_"), because the api expects that.
  await api.post(`/groups/${groupId}/handover`, { new_leader_id: newLeaderId });
}

/**
 * turns a failed member action into words for the person.
 */
export function getMemberActionError(error: unknown): string {
  // the status code says what kind of problem it is.
  const status = getErrorStatus(error);
  // 429 means too many calls in one minute.
  if (status === 429) return "Too many tries. Please wait one minute, then try again.";
  // 500 and above means the server broke. its own message is not useful to a student.
  if (status !== null && status >= 500) return "The server had a problem. Please try again.";
  // 400, 403, 404, and 409 carry a clear message from the backend. no reply at all has its own text.
  return getErrorMessage(error);
}
