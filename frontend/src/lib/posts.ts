// borrows the one shared api client. it sends the login cookie with every call.
import { api } from "@/lib/api";
// borrows the helpers that read the status number and the message of a failed call.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the shapes. "import type" loads no running code.
import type { PageMeta } from "@/types/group";
import type { GroupPost } from "@/types/post";

// the longest title and message. they match the limits of the server.
export const TITLE_MAX = 150;
export const BODY_MAX = 2000;
// how many posts one page shows.
const PAGE_SIZE = 5;

// what a new or changed post sends.
export type PostBody = {
  title: string | null;
  body: string;
};

// asks for one page of posts. the server puts pinned posts first.
export async function listPosts(groupId: number, page: number) {
  // "params" become "?page=1&limit=5" at the end of the address.
  const response = await api.get<{ data: GroupPost[]; meta: PageMeta }>(`/groups/${groupId}/posts`, {
    params: { page, limit: PAGE_SIZE },
  });
  return response.data;
}

// writes a new post.
export async function createPost(groupId: number, body: PostBody) {
  await api.post(`/groups/${groupId}/posts`, body);
}

// changes a post. safety: the server allows this only for the writer.
export async function updatePost(postId: number, body: PostBody) {
  await api.patch(`/posts/${postId}`, body);
}

// deletes a post. safety: the server allows this only for the writer or the leader.
export async function deletePost(postId: number) {
  await api.delete(`/posts/${postId}`);
}

// pins or unpins a post. safety: the server allows this only for the leader.
export async function setPinned(postId: number, isPinned: boolean) {
  if (isPinned) await api.post(`/posts/${postId}/pin`);
  else await api.delete(`/posts/${postId}/pin`);
}

// turns "members can post" on or off. safety: the server allows this only for the leader.
export async function setMembersCanPost(groupId: number, value: boolean) {
  await api.patch(`/groups/${groupId}`, { members_can_post: value });
}

// turns a failed call into one clear sentence.
export function getPostErrorText(error: unknown): string {
  const status = getErrorStatus(error);
  // 429 means too many tries in one minute.
  if (status === 429) return "Too many tries. Please wait one minute and try again.";
  // 500 and above means the server broke. its own words do not help a student.
  if (status !== null && status >= 500) return "The server had a problem. Please try again.";
  // the other errors, such as 403 and 409, carry a clear message from the server.
  return getErrorMessage(error);
}
