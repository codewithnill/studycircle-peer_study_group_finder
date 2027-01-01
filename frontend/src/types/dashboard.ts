// this file only holds types. types help the editor catch mistakes and add no code to the browser.
// the names match the api replies exactly, so they use snake_case (words joined with "_").

// borrows the fixed words for the mode, the role, and the status of a group. "import type" loads no running code.
import type { GroupMode, GroupRole, GroupStatus } from "@/types/group";

// one group in the reply of GET /users/me/groups. only the fields this page reads are listed.
export type MyGroup = {
  id: number;
  title: string;
  // the subject of the group.
  subject: { id: number; name: string };
  // the level, or null when the group has none.
  level: { id: number; name: string } | null;
  // how many more people can join.
  seats_left: number;
  mode: GroupMode;
  // "active" or "closed". the api leaves archived groups out of this list.
  status: GroupStatus;
  max_size: number;
  member_count: number;
  // a plain date like "2026-12-30", or null when the group has no exam date.
  exam_date: string | null;
  // the role of the logged-in person in this group.
  my_role: GroupRole;
  // the start of the next session in utc, or null when nothing is planned.
  next_session_at: string | null;
};

// one session in the reply of GET /users/me/sessions/upcoming. only the fields this page reads are listed.
export type UpcomingSession = {
  id: number;
  group_id: number;
  group_title: string;
  title: string;
  // the start and the end, both in utc, for example "2026-12-27T13:00:00.000Z".
  scheduled_at: string;
  ends_at: string;
  mode: GroupMode;
  // how long the session takes, in minutes.
  duration_minutes: number;
  // the place of an in person session, or null.
  location: string | null;
  // how many people said they will attend.
  attending_count: number;
  // true when the logged-in person said so.
  i_am_attending: boolean;
};
