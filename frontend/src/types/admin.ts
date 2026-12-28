// this file only describes the shapes of the data that the admin routes send.
// a "type" exists only while the code is written and checked. it adds nothing to the running app.
// the field names stay in the backend's snake_case (created_at), so nothing is renamed on the way.

// borrows the two report word lists. "import type" loads no running code.
import type { ReportReason, ReportTargetType } from "@/types/report";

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

// the three states of a report. only "open" can still change.
export type ReportStatus = "open" | "resolved" | "dismissed";

// one row of the reports queue, from GET /admin/reports.
export type AdminReport = {
  id: number;
  target_type: ReportTargetType;
  // text, not a number, because the id of a message can be too big for a javascript number.
  target_id: string;
  reason: ReportReason;
  status: ReportStatus;
  created_at: string;
  reporter: NamedItem;
};

// the reported thing, as the server sends it. which fields arrive depends on the type,
// so every field except the id may be missing. "?" marks a field that may be missing.
export type ReportedThing = {
  id: number | string;
  // a person has a name, and a group, a post, or a file has a title.
  name?: string;
  title?: string | null;
  description?: string | null;
  // the text of a message or a post.
  body?: string;
  original_name?: string;
  // the state of a person or a group.
  status?: UserStatus | GroupStatus;
  is_flagged?: boolean;
  // true when the thing was already deleted.
  deleted?: boolean;
  created_at?: string;
  author?: NamedItem;
  leader?: NamedItem;
  group?: { id: number; title: string };
};

// everything about one report, from GET /admin/reports/:id.
export type AdminReportDetail = AdminReport & {
  details: string | null;
  resolution_note: string | null;
  resolved_at: string | null;
  resolver: NamedItem | null;
  // null when the reported thing does not exist any more.
  target: ReportedThing | null;
};

// what an admin can do when resolving a report.
export type ResolveAction = "none" | "remove_content" | "suspend_user" | "remove_group";

// the all-time impact numbers, from GET /admin/impact. "null" means there is nothing to count yet.
export type AdminImpact = {
  // hours from a first join request to a first approval.
  first_join: { average_hours: number | null; students_counted: number };
  reply_rate: { percent: number | null; replied: number; total: number };
  repeat_groups: { count: number; total_groups: number; percent: number | null };
  reviews: { average_rating: number | null; review_count: number };
};

// one row of the activity log, from GET /admin/actions.
export type AdminLogEntry = {
  id: number;
  // the fixed word of the action, for example "suspended_user".
  action: string;
  target_type: string;
  // text, because the id of a message can be too big for a javascript number.
  target_id: string;
  // the name or title of the target. "null" when it no longer exists.
  target_name: string | null;
  // extra facts, different from action to action.
  details: Record<string, unknown> | null;
  created_at: string;
  admin: NamedItem;
};
