// this file only holds types. they help the editor catch mistakes and add no code to the browser.

// one row of the chat list, as GET /users/me/inbox sends it.
export type InboxItem = {
  group_id: number;
  title: string;
  status: "active" | "closed";
  // the own role in the group.
  my_role: "leader" | "member";
  // true while this chat is muted.
  is_muted: boolean;
  // true while this chat is pinned to the top.
  is_pinned: boolean;
  // null when nobody has written in the group yet.
  last_message: {
    // text, not a number, because the id can be too big for a javascript number.
    id: string;
    body: string;
    created_at: string;
    author: { id: number; name: string };
  } | null;
  // messages of other people that have not been seen yet.
  unread_count: number;
};

// the reply of GET /users/me/inbox.
export type InboxPage = {
  data: InboxItem[];
  meta: { page: number; limit: number; total: number; total_pages: number };
};

// the few facts that the "leave" and "report" popups need about one chat.
export type ChatTarget = Pick<InboxItem, "group_id" | "title" | "my_role">;
