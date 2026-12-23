// this file only holds types. types help the editor catch mistakes and add no code to the browser.
// the names match the api replies exactly, so they use snake_case (words joined with "_").

// the two ways a group meets.
export type GroupMode = "online" | "in_person";

// the group states that can reach this page. a "removed" group always answers 404, so it is not listed.
export type GroupStatus = "active" | "closed" | "archived";

// the role of a person inside one group.
export type GroupRole = "leader" | "member";

// a small "id and name" pair, used for the subject, the level, and the leader.
type IdName = {
  id: number;
  name: string;
};

// the reply of GET /groups/:id (inside "data").
export type GroupDetails = {
  id: number;
  title: string;
  topic: string | null;
  description: string;
  // a plain date like "2026-12-30", or null when the group has no exam date.
  exam_date: string | null;
  mode: GroupMode;
  location: string | null;
  max_size: number;
  member_count: number;
  seats_left: number;
  status: GroupStatus;
  members_can_post: boolean;
  created_at: string;
  subject: IdName;
  level: IdName | null;
  leader: IdName;
  // null means the logged-in person is not a member of this group.
  my_role: GroupRole | null;
};

// one person in the reply of GET /groups/:id/members.
// safety: there is no email field, because the api never sends one.
export type GroupMember = {
  user_id: number;
  name: string;
  department: string | null;
  academic_year: number | null;
  role: GroupRole;
  joined_at: string;
};
