// the shapes of the notification replies. this file holds types only, so it adds no code to the browser.

// the nine fixed words of the server (see studycircle_fixed_values.md).
export type NotificationType =
  | "join_request_received"
  | "join_request_approved"
  | "join_request_rejected"
  | "session_created"
  | "session_cancelled"
  | "leader_post_created"
  | "became_leader"
  | "group_status_changed"
  | "report_reviewed";

// one row of the bell list, with the same key names as the server sends.
export type AppNotification = {
  id: number;
  type: NotificationType;
  // the group the news is about. null for a report about a person.
  group_id: number | null;
  group_title: string | null;
  // the short sentence, written by the server.
  message: string;
  // the id of the request, session, post, group, or report.
  related_id: number | null;
  // the student who asked to join. sent only for "join_request_received".
  actor_id?: number;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
};
