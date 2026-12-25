// this file only holds types. types help the editor catch mistakes and add no code to the browser.
// the names match the api replies exactly, so they use snake_case (words joined with "_").

// the four states of a join request. the words come from the fixed values file, part A7.
export type JoinRequestStatus = "pending" | "approved" | "rejected" | "cancelled";

// one request as the student sees it.
export type MyJoinRequest = {
  id: number;
  group_id: number;
  group_title: string;
  status: JoinRequestStatus;
  // the short note the student wrote, or null.
  message: string | null;
  // the leader's reason. it is filled only for a rejected request.
  review_note: string | null;
  // the time the leader answered, or null.
  reviewed_at: string | null;
  created_at: string;
};

// one request as the group leader sees it.
export type LeaderJoinRequest = {
  id: number;
  status: JoinRequestStatus;
  // the short note the student wrote, or null.
  message: string | null;
  // the leader's reason, filled only after a rejection.
  review_note: string | null;
  // the time the leader answered, or null.
  reviewed_at: string | null;
  created_at: string;
  // who is asking. safety: there is no email here, because the api never sends one.
  student: {
    id: number;
    name: string;
    department: string | null;
    academic_year: number | null;
  };
};
