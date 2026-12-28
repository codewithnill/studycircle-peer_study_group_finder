// this file has no imports. it only describes the shapes of the data that the admin routes send.
// a "type" exists only while the code is written and checked. it adds nothing to the running app.
// the field names stay in the backend's snake_case (created_at), so nothing is renamed on the way.

// the four numbers of the dashboard, from GET /admin/dashboard.
export type DashboardNumbers = {
  total_users: number;
  active_groups: number;
  sessions_this_week: number;
  open_reports: number;
};

// the two account states. an admin can suspend an account in a later piece of work.
export type UserStatus = "active" | "suspended";

// the four states of a group.
export type GroupStatus = "active" | "closed" | "archived" | "removed";

// one row of the users table.
// safety: only the fields the backend sends are listed, so no page can try to show anything more.
export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: "student" | "admin";
  status: UserStatus;
  // null means the person has not filled it in.
  department: string | null;
  academic_year: number | null;
  // the moment the account was made, as utc text.
  created_at: string;
};

// a small "id and name" pair, used for the subject, the level, and the leader of a group.
export type NamedItem = {
  id: number;
  name: string;
};

// one row of the groups table.
export type AdminGroup = {
  id: number;
  title: string;
  status: GroupStatus;
  // true when an admin marked the group for a closer look.
  is_flagged: boolean;
  mode: "online" | "in_person";
  // a plain day like "2027-01-12", or null when no exam date is set.
  exam_date: string | null;
  max_size: number;
  member_count: number;
  created_at: string;
  subject: NamedItem;
  // null means the leader did not pick a level, because it is optional.
  level: NamedItem | null;
  leader: NamedItem;
};

// one subject, hidden ones included.
export type AdminSubject = {
  id: number;
  name: string;
  category: string | null;
  course_code: string | null;
  // false means hidden. a subject is never deleted.
  is_active: boolean;
};

// one level, hidden ones included.
export type AdminLevel = {
  id: number;
  name: string;
  description: string;
  // a smaller number shows first in menus.
  sort_order: number;
  is_active: boolean;
};

// one page of any list: the rows in "data", and the page facts in "meta".
// "<T>" is a blank that each use fills in, for example Paged<AdminUser>.
export type Paged<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number; total_pages: number };
};

// the three choices of the dashboard filter buttons.
export type DashboardRange = "1m" | "3m" | "12m";

// the numbers of one point of the graphs.
export type TrendPoint = {
  // the first day of the point, like "2026-12-01".
  start: string;
  new_users: number;
  new_groups: number;
  join_requests: { pending: number; approved: number; rejected: number; cancelled: number };
  sessions: { completed: number; cancelled: number };
};

// everything the graphs need, from GET /admin/dashboard/trends.
export type DashboardTrends = {
  range: DashboardRange;
  // how long one point is.
  bucket: "day" | "week" | "month";
  totals: { new_users: number; new_groups: number; join_requests: number; completed_sessions: number };
  points: TrendPoint[];
  group_status: Record<GroupStatus, number>;
  top_subjects: { id: number; name: string; groups: number }[];
};

// everything about one person, from GET /admin/users/:id.
// safety: there is no email here, because the server does not send it.
export type AdminStudent = {
  id: number;
  name: string;
  role: "student" | "admin";
  status: UserStatus;
  department: string | null;
  academic_year: number | null;
  bio: string | null;
  created_at: string;
  // null when there is no photo, and always null for a suspended account.
  avatar_url: string | null;
  cover_url: string | null;
  subjects: NamedItem[];
  stats: {
    groups_now: number;
    groups_led: number;
    sessions_marked: number;
    sessions_attended: number;
    posts_shared: number;
    files_shared: number;
  };
  // six months, oldest first. "start" is the first day of the month, for example "2026-12-01".
  attendance_by_month: { start: string; attended: number }[];
};

// one group of a person, from GET /admin/users/:id/groups.
export type AdminStudentGroup = {
  id: number;
  title: string;
  status: GroupStatus;
  subject: NamedItem;
  role: "leader" | "member";
  joined_at: string;
};
