// this file only holds types. types help the editor catch mistakes and add no code to the browser.
// the names match the api replies exactly, so they use snake_case (words joined with "_").

// borrows the role of a person inside a group. "import type" loads no running code.
import type { GroupRole } from "@/types/group";

// one post in the reply of the posts list.
export type GroupPost = {
  id: number;
  group_id: number;
  // the title is optional, so it can be empty (null).
  title: string | null;
  body: string;
  // true when the leader has pinned this post to the top.
  is_pinned: boolean;
  // safety: only the id and the name of the writer arrive, never an email.
  author: { id: number; name: string };
  author_role: GroupRole;
  // the server works out these two for the logged-in person, so the page only has to obey them.
  can_edit: boolean;
  can_delete: boolean;
  created_at: string;
  updated_at: string;
};
