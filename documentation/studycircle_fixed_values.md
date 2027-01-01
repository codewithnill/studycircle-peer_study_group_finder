# StudyCircle — Fixed Values

**What this file is:** One place that lists every fixed value in the project. A fixed value is a word from a short list that a column is allowed to hold, like a status or a type.

**Last change (30 December 2026):** added the notification type `report_reviewed` (B1, now 9 types), its payload rules (B2), and the reports queue sort words (B8). Before that (29 December 2026), added the join question limits (B9). Before that (29 December 2026), added the reports queue word `all` (B8). Before that (28 December 2026), added the admin action `restored_group` (B4, now 18 values), and marked the admin group removal as built (A4, B1). The dashboard time range words (B7) were added the same day. Before that (26 December 2026), ZIP was added to the allowed file uploads (B6).

**Why it exists:** Four people write code for this project. If one person writes `join_request_approved` and another writes `joinRequestApproved`, the app breaks in silent ways. This file stops that. Everyone uses the exact words below.

**Where the truth lives:**

| Kind of value | Single source of truth | Notes |
|---|---|---|
| Enums (Part A) | `prisma/schema.prisma` | Prisma makes TypeScript enums from it. Import them from `@prisma/client`. Never retype them. |
| Fixed `varchar` lists (Part B) | A constants file in `src/common/constants/` | The code and the DTO checks use it, so a typo fails early. |
| This file | The human-readable guide | If the schema or the constants change, change this file in the same pull request. |

**How to read the tables:** "Who sets it" is the person or part of the system that is allowed to change the value. The server must check this. Hiding a button in the page is not enough.

---

## Part A. Enums

### A1. `users.role`

| Value | Meaning | Who sets it |
|---|---|---|
| `student` | A normal user. Can be a leader inside a group. | Set at sign-up |
| `admin` | Runs the platform. | The seed script creates the admin account. The password comes from `.env`. |

Group leader is **not** a global role. It lives in `group_members.role`.

### A2. `users.status`

| Value | Meaning | Who sets it | Effect |
|---|---|---|---|
| `active` | Normal account | Default at sign-up. An admin sets it again to unsuspend. | Can log in |
| `suspended` | Blocked by an admin | Admin only | Cannot log in. If this person leads a group, leadership passes on automatically. |

Rules:
1. Unsuspend means the status goes back to `active`. There is no extra status.
2. A deleted account is a row with `deleted_at` filled in. There is no `deleted` status.

### A3. `groups.mode` and `study_sessions.mode`

Both columns use the same values, so they can share one Prisma enum called `Mode`.

| Value | Meaning | Notes |
|---|---|---|
| `online` | Meets online | A session can have a `meeting_link` |
| `in_person` | Meets in person | `location` must be filled (checked in code) |

Who sets it: the leader, when creating or editing the group or session.

### A4. `groups.status`

| Value | Meaning | Who sets it | Effect |
|---|---|---|---|
| `active` | Open group | Default when created | Shown in search (unless the exam date has passed) |
| `closed` | The leader finished the goal | Leader | Hidden from search |
| `archived` | Kept for history | Leader, or the system when no active member is left | Hidden from search |
| `removed` | Taken down | Admin only | Hidden. Members lose access. |

Change rules:
1. A leader can move `active` to `closed` or `archived`, and `closed` to `archived` or `active` (reopen).
2. A leader cannot move a group out of `archived`.
3. The system moves a group to `archived` when no active member is left.
4. An admin can move a group to `removed`. Only an admin can move it out again, and the group gets its old status back. Removing rejects pending join requests and cancels upcoming sessions. Restoring does not bring them back.
5. A deleted group is a row with `deleted_at` filled in. There is no `deleted` status.

What closing and archiving also do: pending join requests are rejected, and scheduled sessions that have not started are cancelled. Reopening does not bring them back. A closed group takes no new join request, no new session, and no new session time.

### A5. `group_members.role`

| Value | Meaning | Rule |
|---|---|---|
| `leader` | Leads this group | Exactly one active leader per group. The database refuses a second one. |
| `member` | Normal member | Everyone else |

Who changes it: only the leadership rules in the schema (create group, hand over, auto-promote). Every change runs in one database transaction.

A handover is instant. The chosen member becomes the leader at once and does not have to accept (decided 13 November 2026). There is no "pending handover" state. Only one leader per group exists in the MVP. A co-leader role is a later release.

### A6. `group_members.status`

| Value | Meaning | Who sets it | Effect |
|---|---|---|---|
| `active` | Inside the group | Set when a request is approved, or when a person rejoins | Can read chat, posts, and files |
| `left` | Chose to leave | The member | Loses access at once |
| `removed` | Removed by the leader | Leader (saved in `removed_by`) | Loses access at once |

Rules:
1. One row per person per group. A person who rejoins reuses the old row. The status goes back to `active`, the role is `member`, and `joined_at` gets the new time.
2. A person who left, or was removed, may ask to join again (decided 13 November 2026). They send a new join request, and the leader decides like for any request. If it is approved, rule 1 applies, and `left_at` and `removed_by` are set back to empty.

### A7. `join_requests.status`

| Value | Meaning | Who sets it |
|---|---|---|
| `pending` | Waiting for the leader | Default when the student sends it |
| `approved` | Accepted | Leader |
| `rejected` | Refused (with a reason in `review_note`) | Leader |
| `cancelled` | The student took it back | The student |

Rules:
1. Only `pending` can change. The other three are final.
2. One pending request per student per group.
3. Approving runs in one transaction that checks `max_size` first.
4. A person who left the group, or was removed, can send a new request. Each request is a new row, and the old requests stay as history.

### A8. `study_sessions.status`

| Value | Meaning | Who sets it |
|---|---|---|
| `scheduled` | Planned | Default when created |
| `completed` | It happened | Leader only. The leader presses a "Mark as completed" button (decided in week 1). It never changes by itself. |
| `cancelled` | Called off (reason in `cancel_reason`) | Leader |

Rules:
1. `scheduled` can go to `completed` or `cancelled`. The other two are final.
2. Reviews are allowed only on `completed` sessions.

### A9. `reports.target_type`

| Value | What is being reported |
|---|---|
| `user` | A person |
| `group` | A group |
| `message` | A chat message |
| `post` | A group post |
| `file` | A shared file |

The database cannot check that the target exists. The code must check it before saving.

### A10. `reports.status`

| Value | Meaning | Who sets it |
|---|---|---|
| `open` | Waiting for an admin | Default when created |
| `resolved` | The admin acted | Admin |
| `dismissed` | The admin found no problem | Admin |

Only `open` can change. The other two are final.

---

## Part B. Fixed `varchar` lists (not enums)

These columns hold free text in the database, but the code only allows the words below. Keep the same words in the constants file.

### B1. `notifications.type` (9 values)

| Value | Sent to | When it fires |
|---|---|---|
| `join_request_received` | The group leader | A student sends a join request |
| `join_request_approved` | The student | The leader approves |
| `join_request_rejected` | The student | The leader rejects (includes the reason) |
| `session_created` | Group members | The leader schedules a session |
| `session_cancelled` | Group members | The leader cancels a session |
| `leader_post_created` | Group members | The leader posts. Posts by other members send nothing, to avoid noise. |
| `became_leader` | The new leader | Leadership is handed over to them, or they are promoted when the leader leaves |
| `group_status_changed` | Group members, except the leader who acted | The leader closes, archives, or reopens the group, or an admin removes or restores it (then every active member is told) |

| `report_reviewed` | The student who reported | An admin resolves or dismisses the report. A suspended or deleted student gets nothing. |

Reports go to the admin queue. The admin gets no bell notification. The notice to the reporter never holds the admin note, the action, or the admin's name.

### B2. Notification `payload` keys (same for every type)

| Key | Meaning |
|---|---|
| `group_id` | The group this is about |
| `group_title` | The group name, for display |
| `message` | A short sentence for the bell list |
| `related_id` | The request, session, or post id. For `became_leader` and `group_status_changed` it is the group id. For `report_reviewed` it is the report id. |

For `report_reviewed` about a user, `group_id` and `group_title` are empty (`null`).

### B3. `reports.reason` (5 values)

| Value | Meaning |
|---|---|
| `spam` | Unwanted or repeated promotion |
| `harassment` | Bullying or threats |
| `inappropriate_content` | Content that does not belong on the platform |
| `impersonation` | Pretending to be someone else |
| `other` | Anything else. The reporter explains in `details`. |

### B4. `admin_actions.action` (18 values)

The pattern is "past tense verb + thing". Every admin change writes one row.

| Group | Value | `target_type` it uses |
|---|---|---|
| Users | `suspended_user` | `user` |
| Users | `unsuspended_user` | `user` |
| Users | `deleted_user` | `user` |
| Groups | `removed_group` | `group` |
| Groups | `restored_group` | `group` |
| Groups | `flagged_group` | `group` |
| Groups | `unflagged_group` | `group` |
| Reports | `resolved_report` | `report` |
| Reports | `dismissed_report` | `report` |
| Content | `removed_post` | `post` |
| Content | `removed_message` | `message` |
| Content | `removed_file` | `file` |
| Subjects | `created_subject` | `subject` |
| Subjects | `updated_subject` | `subject` |
| Subjects | `deactivated_subject` | `subject` |
| Levels | `created_level` | `level` |
| Levels | `updated_level` | `level` |
| Levels | `deactivated_level` | `level` |

### B5. `admin_actions.target_type` (8 values)

`user`, `group`, `message`, `post`, `file`, `report`, `subject`, `level`

This list is bigger than `reports.target_type` on purpose. Admins also act on reports, subjects, and levels.

### B6. Allowed file uploads

| Rule | Value |
|---|---|
| Allowed types | PDF, PNG, JPEG, DOCX, PPTX, TXT, ZIP |
| Allowed MIME types | `application/pdf`, `image/png`, `image/jpeg`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `application/vnd.openxmlformats-officedocument.presentationml.presentation`, `text/plain`, `application/zip` |
| ZIP rule | Refused if it has a password, another archive, a program, a script, or an Office file with macros |
| Size limit | 10 MB (10,485,760 bytes) |
| Not allowed | SVG (it can hide scripts), old `.doc` and `.ppt` |

Check the real file content, not only the name ending.

### B7. Dashboard time ranges (3 values)

These words are not saved in the database. The admin dashboard sends one in the address (`?range=3m`). The list lives in `src/admin/dashboard-range.ts`. Any other word is refused with `400`.

| Value | Meaning | Points on a graph |
|---|---|---|
| `1m` | Last month | 30 days |
| `3m` | Last 3 months | 13 weeks |
| `12m` | Last 12 months (the default) | 12 calendar months |

### B8. The reports queue filter (1 extra word)

This word is not saved in the database. The admin reports page sends it in the address (`?status=all`).

| Value | Meaning |
|---|---|
| `all` | Show reports of every status |

The other allowed words are the three in A10. Without `status`, only `open` reports are shown.

The page can also send a sort word (`?sort=newest`). Any other word is refused with `400`.

| Value | Meaning |
|---|---|
| `oldest` | Oldest report first (the default) |
| `newest` | Newest report first |

---

### B9. Join question limits

These are number limits, not words. The list lives in `src/join-requests/join-requests.constants.ts`, and the frontend keeps the same numbers in `frontend/src/lib/join-requests.ts`.

| Rule | Value |
|---|---|
| Questions in one group | 0 to 5 |
| Length of a question | 5 to 200 characters |
| Length of an answer | 1 to 500 characters |

---

## Part C. Lists kept in tables (the admin can edit)

| Table | Starting values | Notes |
|---|---|---|
| `levels` | Beginner, Intermediate, Advanced | Seed data. Each has a short description. The admin can hide a level with `is_active`. |
| `subjects` | No fixed list | The admin manages them. The seed script adds 10 to 15 for the demo. |

These are rows, not code. Do not copy them into the constants file.

---

## Part D. Rules that apply to every fixed value

1. Use the exact words in this file. Lowercase, with underscores.
2. A new value needs a team decision first. Enums also need a migration.
3. Never use free text where a fixed value exists.
4. The server checks who may set each value.
5. Deleted rows use `deleted_at`. They never get a `deleted` status.
