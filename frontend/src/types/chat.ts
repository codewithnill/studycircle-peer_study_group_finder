// this file only holds types. they help the editor catch mistakes and add no code to the browser.

// one chat message. the history route and the live "new_message" event use exactly these keys.
// safety: there is no email and no token, because the server never sends them.
export type ChatMessage = {
  // text, not a number, because the id can be too big for a javascript number.
  id: string;
  group_id: number;
  body: string;
  author: { id: number; name: string };
  created_at: string;
};

// the reply of GET /groups/:id/messages.
export type MessagePage = {
  data: ChatMessage[];
  // next_cursor is null when there are no older messages.
  meta: { limit: number; next_cursor: string | null };
};

// the reply to an event sent over the socket (an "ack"): the result, or an error.
export type ChatReply<T> = { data: T } | { status_code: number; message: string };
