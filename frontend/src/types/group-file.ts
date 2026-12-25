// this file only holds types. types help the editor catch mistakes and add no code to the browser.
// the names match the api replies exactly, so they use snake_case (words joined with "_").

// borrows the shape of the "meta" block, which says which page a list is on.
// "import type" loads no running code.
import type { PageMeta } from "@/types/group";

// one file of a group, as GET /groups/:id/files sends it.
// safety: the name of the file on the server disk is never sent, so it has no field here.
export type GroupFile = {
  id: number;
  group_id: number;
  title: string;
  description: string | null;
  // the name the file had on the uploader's computer.
  original_name: string;
  mime_type: string;
  size_bytes: number;
  uploader: { id: number; name: string };
  // true for the uploader and the leader, and never in an archived group.
  can_delete: boolean;
  created_at: string;
};

// the whole reply of GET /groups/:id/files.
export type GroupFilesReply = {
  data: GroupFile[];
  meta: PageMeta;
};
