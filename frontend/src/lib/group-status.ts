// borrows the one shared api client, so the login cookies travel with every request.
import { api } from "@/lib/api";
// borrows the shape of a group. "import type" loads no running code.
import type { GroupDetails } from "@/types/group";

// the three changes a leader can make. each word is also the end of the api address.
export type GroupStatusAction = "close" | "archive" | "reopen";

/**
 * closes, archives, or reopens a group, and gives back the changed group.
 * safety: the server checks that the person is the leader. hiding a button protects nothing.
 */
export async function changeGroupStatus(groupId: number, action: GroupStatusAction): Promise<GroupDetails> {
  // "post" sends the request. for example POST /groups/12/close.
  const response = await api.post<{ data: GroupDetails }>(`/groups/${groupId}/${action}`);
  return response.data.data;
}
