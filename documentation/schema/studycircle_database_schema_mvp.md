# StudyCircle — Peer Study Group Finder

**Database Schema — MVP**

**What this file is for:** the plan of every database table, column, and rule. Use it when writing Prisma models and migrations.

**Last change (1 January 2027):** added how members are counted, and the leader of an archived group (Section 3). No table or column changed, and no migration is needed. Before that (30 December 2026): added the notification type `report_reviewed`, and the rule for the email of a deleted account. No table or column changed, and no migration is needed. Before that (29 December 2026), added the columns `group_members.muted_at`, `marked_unread`, and `pinned_at` (migrations `20261229120000_inbox_mute`, `20261229200000_inbox_marked_unread`, and `20261229210000_inbox_pin`, still 21 tables). Before that (29 December 2026), added the tables `password_reset_tokens` and `email_change_tokens` (migration `20261229090000_account_recovery_tokens`, 21 tables now), the column `group_members.last_read_message_id` (migration `20261229100000_inbox_last_read`), and the column `refresh_tokens.remember_me` (migration `20261229110000_remember_me`). Before that (29 December 2026), added the tables `group_join_questions` and `join_request_answers` (migration `20261228194806_join_questions`, 19 tables now). `join_requests.message` now holds only old messages. Before that (28 December 2026), added the admin action `restored_group` (18 values), and matched the review, suspension, and notification rules to the built code. No table or column changed, and no migration is needed. Earlier on the same day: added the course code rules of `subjects` (capital letters, used by one subject only, checked in the code). No table or column changed, and no migration is needed. Before that (26 December 2026), this file was renamed from `studycircle_database_schema_mvp_v5.md` and stopped using version numbers. The text below that names v1 to v6 is history.

This document shows every table planned for the **MVP (first 3 months)** of the StudyCircle project (Next.js + NestJS + PostgreSQL + Prisma). It is written in plain, easy-to-follow language, in the same style as the Online Clothing Brand schema.

> **This is NOT the final schema.** It is a living document. It will keep changing as the team builds and as new features are added after the 3-month deadline. When the schema changes in a real way, update this file and update the "Last change" line at its top.

**How to read this document:** Each table lists its columns, the data type used to store the value, and a plain-language note on what the column is for. In the Type column, **PK** means primary key (the column that uniquely identifies each row). **FK** means foreign key (a column that points to a row in another table). Types are written in PostgreSQL style. Enums (a fixed list of allowed words) are written like `enum('a','b')`.

**Written:** 30 October 2026. **Edited on 26 December 2026** (the version stays v5, no table or column changed): the group status changes and the `group_status_changed` notification type were added. **Edited on 25 December 2026** (the version stays v5, no table or column changed): ZIP was added to the allowed group file types. **Revised:** 23 December 2026 (v5: two optional columns were added to `users`, `avatar_path` and `cover_path`, by the migration `add_profile_photo_columns`. No table was added. The next change, password reset, will be v6.) Earlier revision on 13 November 2026 (v4: the four open decisions are now decided. A removed member can ask to join the same group again. Files are saved on the server disk behind one small file service. The group leader controls `members_can_post`. A leadership handover is instant, and the new leader does not have to accept. No table or column changed. The old open decisions list is now empty, and a co-leader role is added to the "Later" list.) Earlier revision on 7 November 2026 (v3: the schema is built in Prisma 7.10.1 and the first two migrations are applied. Open decision 6 is decided: the one-pending-request rule is a hand-written SQL index in the migration. Delete rules are written out in full. Implementation notes are added to Section 9. The tables and columns did not change.) Earlier revision on 5 November 2026 (week 1 decisions recorded: integer IDs, the leader marks sessions completed, no email verification in the MVP, and review visibility rules). Earlier revision on 30 October 2026: group posts replace announcements, and a group setting decides who can post. **Scope:** MVP only, with real-time group chat included. Features planned for later are listed in Section 10, and they are not in these tables yet.

## Contents

1. Users & Authentication
2. Subjects & Levels
3. Groups & Membership
4. Study Sessions & Reviews
5. Group Space: Chat, Posts & Files
6. Notifications
7. Moderation & Admin
8. Entity Relationship Summary
9. Indexing & Design Notes
10. Not in This MVP Schema Yet
11. Open Decisions

---

## Version Notes (What This Schema Assumes)

These are the team choices this schema is built on. If a choice changes, the schema changes with it.

| Choice                                                                                                                                                   | What it means for the tables                                                                                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Looking for partners" posts are **removed**                                                                                                       | No posts table. A student with no search result creates a group instead.                                                                                                                                                  |
| Posts exist **only inside groups**. There is **no global feed**.                                                                             | A small `group_posts` table. The leader can always post. Other members can post only when the group setting `members_can_post` is on.                                                                                 |
| Text notes are replaced by a **files section**                                                                                                     | A `group_files` table. No notes table.                                                                                                                                                                                  |
| **Reviews** are kept                                                                                                                               | A `reviews` table (1 to 5 stars per session).                                                                                                                                                                           |
| **Chat is in the MVP**                                                                                                                             | A `messages` table, saved in PostgreSQL and sent live over WebSocket.                                                                                                                                                   |
| Groups use **approval only**                                                                                                                       | No "group type" column yet. Every join goes through a request.                                                                                                                                                            |
| **Level** is self-declared and optional                                                                                                            | A `levels` table with a short description for each level.                                                                                                                                                               |
| A "leader" is **not** a global role                                                                                                                | The global role is only `student` or `admin`. Leader is a role inside one group.                                                                                                                                      |
| A group has **one leader at a time**. No co-leader. (Confirmed again on 13 November: one leader for the MVP. A co-leader role is a later release.) | Any active member can become the leader. If the leader leaves, the longest-standing active member is promoted. The leader can also hand leadership to any active member at any time. See "Leadership rules" in Section 3. |
| IDs are **integers** (decided in week 1)                                                                                                           | Every table uses an auto-increasing whole number as its primary key. No UUIDs.                                                                                                                                            |
| The **leader marks a session completed** (decided in week 1)                                                                                       | `study_sessions.status` changes to `completed` only when the leader presses a button. No automatic job.                                                                                                               |
| **No email verification** in the MVP (decided in week 1)                                                                                           | `users.email_verified_at` stays empty.                                                                                                                                                                                  |
| **Review visibility** (decided in week 1)                                                                                                          | The leader sees the average stars and the comments, but not who wrote them. The admin sees the average.                                                                                                                   |
| **One pending request per student per group is enforced by the database** (decided 7 November)                                                     | A hand-written partial unique index in the first migration. The service code still checks it first to give a friendly error. See Section 9.                                                                               |
| A **removed member can ask to join again** (decided 13 November)                                                                                   | No new table or column. The person sends a new join request, and the leader decides, like for any request. If approved, the old `group_members` row is reused. See Section 3.                                           |
| Files are saved on the **server disk** for the MVP (decided 13 November)                                                                           | No table change. All file saving goes through **one small file service**, so a move to cloud storage later only changes that service. See Section 9.                                                                |
| The **group leader** switches `members_can_post` on or off (decided 13 November)                                                                 | Only the leader can change this setting. The check is on the server.                                                                                                                                                      |
| A leadership handover is **instant** (decided 13 November)                                                                                         | The chosen member becomes the leader at once. There is no accept step and no "pending handover" state. The new leader gets a `became_leader` notification.                                                              |
| Profile and cover photos are saved on the **server disk** (decided 23 December)                                                                       | Only the random file name is stored in `users`. The same file service as group files does the saving. |

**Total tables: 21.**

---

## 1. Users & Authentication

This part stores who can use the site and how their login stays secure.

### users

One row for every person who has an account, both students and admins. The `role` column tells them apart, but real permission checks must always happen on the server, not just by trusting this label. A student becomes a group leader by creating a group, or by being given leadership of one later. That is stored in the groups tables, not here.

| Column                      | Type                            | What it means                                                                                                                                                                                                              |
| --------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                      | `integer, PK, auto-increment` | A unique number given to this person. It never changes and is never reused.                                                                                                                                                |
| `name`                    | `varchar(100)`                | The name shown on the profile, in groups, and in chat.                                                                                                                                                                     |
| `email`                   | `varchar(255), unique`        | The email used to log in. No two accounts can share an email. SAFETY: never shown to other users.                                                                                                                          |
| `email_verified_at`       | `timestamptz, nullable`       | When the person confirmed their email. Always empty in the MVP, because email verification is not built yet (decided in week 1).                                                                                           |
| `password_hash`           | `varchar(255)`                | The password saved in a scrambled (bcrypt hashed) form. The real password is never stored as plain text.                                                                                                                   |
| `role`                    | `enum('student','admin')`     | Says whether this person is a student or the platform admin.                                                                                                                                                               |
| `status`                  | `enum('active','suspended')`  | An admin can suspend an account. A suspended person cannot log in. Unsuspending sets the status back to `active`. There is no separate status for it.                                                                    |
| `department`              | `varchar(100), nullable`      | The person's department, for example "CSE". Shown on the profile.                                                                                                                                                          |
| `academic_year`           | `smallint, nullable`          | The person’s year of study, a whole number from 1 to 6 (checked by the register and profile forms).                                                                                                                       |
| `bio`                     | `varchar(500), nullable`      | A short text about the person. Optional.                                                                                                                                                                                   |
| `avatar_path`             | `varchar(255), nullable`      | The random file name of the profile photo on the server disk. Empty when there is no photo. Added in v5. SAFETY: never sent to the client. |
| `cover_path`              | `varchar(255), nullable`      | The same for the wide cover photo. Added in v5. |
| `institution_id`          | `integer, nullable`           | **Reserved for the future.** Will point to a university or coaching center when the institution role is built. Always empty in the MVP, and it has no foreign key yet.                                               |
| `created_at / updated_at` | `timestamptz`                 | When this account was created, and when it was last changed.                                                                                                                                                               |
| `deleted_at`              | `timestamptz, nullable`       | Filled in when an account is deleted. The row is hidden, not destroyed, so old groups, messages, and reviews still make sense. Empty while the account is live. A deleted account is marked here, not with a status value. Its `email` is changed to `deleted-<id>@deleted.invalid`, so the real address can sign up again. |

### refresh_tokens

Lets a person stay logged in. The login token (JWT) lives for a short time. A refresh token is a longer-lived code that can ask for a new login token. One row is added every time one is handed out.

| Column         | Type                            | What it means                                                                                                |
| -------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `id`         | `integer, PK, auto-increment` | A unique number for this refresh token.                                                                      |
| `user_id`    | `integer, FK -> users.id`     | Who this token belongs to.                                                                                   |
| `token_hash` | `varchar(255), unique`        | The scrambled form of the token. SAFETY: store only the hash, so a stolen database cannot be used to log in. |
| `expires_at` | `timestamptz`                 | When this token stops working.                                                                               |
| `revoked_at` | `timestamptz, nullable`       | Filled in when the token is cancelled, for example at logout. Empty while it is still valid.                 |
| `created_at` | `timestamptz`                 | When this token was created.                                                                                 |
| `remember_me` | `boolean, default false` | True when the person ticked "remember me" at login. The choice moves on to every newer token of that login. |

A token of a remembered login works for 7 days. Without "remember me" it works for 1 day. A password reset, a password change, or an email change deletes the person's token rows.

### password_reset_tokens

One "forgot password" link. It works once, for 30 minutes.

| Column | Type | What it means |
| --- | --- | --- |
| `id` | `integer, PK, auto-increment` | A unique number for this link. |
| `user_id` | `integer, FK -> users.id` | Whose password it can change. |
| `token_hash` | `varchar(255), unique` | SAFETY: only the hash of the link's token is stored. |
| `expires_at` | `timestamptz` | When the link stops working. |
| `used_at` | `timestamptz, nullable` | Filled in when the link is used, or when a newer link or a password change cancels it. |
| `created_at` | `timestamptz` | When the link was made. |

### email_change_tokens

One waiting email change. The address changes only after the link sent to the new address is used.

| Column | Type | What it means |
| --- | --- | --- |
| `id` | `integer, PK, auto-increment` | A unique number for this request. |
| `user_id` | `integer, FK -> users.id` | Whose email it can change. |
| `new_email` | `varchar(255)` | The address the person asked for. |
| `token_hash` | `varchar(255), unique` | SAFETY: only the hash of the link's token is stored. |
| `expires_at` | `timestamptz` | When the link stops working (30 minutes). |
| `used_at` | `timestamptz, nullable` | Filled in when the link is used or cancelled. |
| `created_at` | `timestamptz` | When the request was made. |

---

## 2. Subjects & Levels

These small tables hold the lists that appear in filters and forms. Only the admin can change them.

### subjects

The topics students study, like "Data Structures" or "Calculus". Used in group forms, profile interests, and search filters.

| Column                      | Type                            | What it means                                                          |
| --------------------------- | ------------------------------- | ---------------------------------------------------------------------- |
| `id`                      | `integer, PK, auto-increment` | A unique number for this subject.                                      |
| `name`                    | `varchar(150), unique`        | The name shown to students, for example "Data Structures".             |
| `category`                | `varchar(100), nullable`      | A bigger group the subject belongs to, for example "Computer Science". |
| `course_code`             | `varchar(20), nullable`       | A university course code, for example "CSC3215". Optional. It has no small letters, and two subjects cannot share one (hidden ones count). Checked in the code, not by the database. |
| `is_active`               | `boolean, default true`       | Lets the admin hide a subject without deleting it.                     |
| `created_at / updated_at` | `timestamptz`                 | When this subject was created and last changed.                        |

### levels

The skill levels used on groups. Level is chosen by the group leader, not tested by the system.

| Column                      | Type                            | What it means                                                                                         |
| --------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `id`                      | `integer, PK, auto-increment` | A unique number for this level.                                                                       |
| `name`                    | `varchar(50), unique`         | The name shown to students: "Beginner", "Intermediate", or "Advanced".                                |
| `description`             | `varchar(255)`                | A short note so everyone picks the same way, for example "New to the topic, starting from chapter 1." |
| `sort_order`              | `smallint, default 0`         | Controls the order in menus. Beginner shows first.                                                    |
| `is_active`               | `boolean, default true`       | Lets the admin hide a level without deleting it.                                                      |
| `created_at / updated_at` | `timestamptz`                 | When this level was created and last changed.                                                         |

### user_subjects

Links a student to the subjects they are interested in. One student can have many subjects, and one subject can have many students.

| Column         | Type                                        | What it means                                                                                                                       |
| -------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `user_id`    | `integer, PK (part 1), FK -> users.id`    | The student.                                                                                                                        |
| `subject_id` | `integer, PK (part 2), FK -> subjects.id` | The subject they are interested in. Together with `user_id`, it makes one unique pair, so the same subject cannot be added twice. |
| `created_at` | `timestamptz`                             | When it was added.                                                                                                                  |

---

## 3. Groups & Membership

This is the heart of the project: the groups, who is inside them, and who is asking to get in.

### groups

One study group. It holds the details students search and filter by.

| Column                      | Type                                             | What it means                                                                                                                                                                                                                                                                                  |
| --------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                      | `integer, PK, auto-increment`                  | A unique number for this group.                                                                                                                                                                                                                                                                |
| `subject_id`              | `integer, FK -> subjects.id`                   | The subject this group studies.                                                                                                                                                                                                                                                                |
| `level_id`                | `integer, FK -> levels.id, nullable`           | The skill level. Optional, so a leader who is unsure can skip it.                                                                                                                                                                                                                              |
| `leader_id`               | `integer, FK -> users.id`                      | The student who currently leads the group. It starts as the creator, and it changes when leadership is handed over or passed on automatically. Used for fast ownership checks. Always matches the one active `leader` row in `group_members`.                                              |
| `institution_id`          | `integer, nullable`                            | **Reserved for the future.** Always empty in the MVP, and it has no foreign key yet.                                                                                                                                                                                                     |
| `title`                   | `varchar(150)`                                 | The group name shown on the search page, for example "Beginner Data Structures — Midterm".                                                                                                                                                                                                    |
| `topic`                   | `varchar(255), nullable`                       | The specific topic or chapters, for example "Linked lists and stacks".                                                                                                                                                                                                                         |
| `description`             | `text`                                         | A longer write-up: goal, rules, how the group will study.                                                                                                                                                                                                                                      |
| `exam_date`               | `date, nullable`                               | The exam the group is preparing for. Empty if the group is about a skill and not an exam. Groups with a past exam date are hidden from search.                                                                                                                                                 |
| `mode`                    | `enum('online','in_person')`                   | Whether the group meets online or in person.                                                                                                                                                                                                                                                   |
| `location`                | `varchar(255), nullable`                       | Where an in-person group meets, or the area for an online one. Must be filled when the mode is `in_person` (checked in the code).                                                                                                                                                            |
| `max_size`                | `smallint`                                     | The most people the group can hold, including the leader. The allowed range (for example 2 to 30) is checked in the code.                                                                                                                                                                      |
| `status`                  | `enum('active','closed','archived','removed')` | `active` = shown in search. `closed` = the leader finished the goal and can reopen it. `archived` = hidden but kept for history, and also set automatically when no active member is left. `removed` = taken down by an admin. The change rules are in the fixed values file (A4).                                                                           |
| `is_flagged`              | `boolean, default false`                       | An admin can flag a group for review without removing it.                                                                                                                                                                                                                                      |
| `members_can_post`        | `boolean, default false`                       | A group setting. When it is off, only the leader can post in the group's posts section. When it is on, any active member can post. **Only the group leader can change it** (decided 13 November), and the leader can change it at any time. Existing posts stay when it is switched off. |
| `created_at / updated_at` | `timestamptz`                                  | When this group was created and last changed.                                                                                                                                                                                                                                                  |
| `deleted_at`              | `timestamptz, nullable`                        | Filled in when a group is deleted. The row is hidden, not destroyed. Empty while the group is live. A deleted group is marked here, not with a status value.                                                                                                                                   |

> **Seats left are calculated, not stored:** `max_size` minus the number of active members. This way the number can never go out of sync. A member is counted only when the account is active and not deleted.

> **Archived groups:** an archived group keeps its last leader in `leader_id`, even when nobody is left inside. The rule "exactly one active leader" applies while people are inside the group.

### group_members

Who belongs to a group. The leader also has a row here (with the role `leader`), so chat, files, and member checks use one simple table. When someone leaves or is removed, the row stays, so study history is never lost.

| Column         | Type                                  | What it means                                                                                                                                         |
| -------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | `integer, PK, auto-increment`       | A unique number for this membership.                                                                                                                  |
| `group_id`   | `integer, FK -> groups.id`          | The group.                                                                                                                                            |
| `user_id`    | `integer, FK -> users.id`           | The member.                                                                                                                                           |
| `role`       | `enum('leader','member')`           | The person's role **inside this group only**. Each group has exactly one active `leader`.                                                     |
| `status`     | `enum('active','left','removed')`   | `active` = currently inside. `left` = chose to leave. `removed` = removed by the leader.                                                        |
| `joined_at`  | `timestamptz`                       | When the person became a member. It is set again to the new time when someone rejoins, so old seniority is not kept. It decides who is promoted next. |
| `left_at`    | `timestamptz, nullable`             | When the person left or was removed. Empty while active.                                                                                              |
| `removed_by` | `integer, FK -> users.id, nullable` | The leader who removed this person. Empty unless the status is `removed`.                                                                           |
| `last_read_message_id` | `bigint, nullable` | The newest chat message this member has seen. Newer messages of others, written after `joined_at`, count as unread. It has no foreign key on purpose. |
| `muted_at` | `timestamptz, nullable` | Filled in while this member has muted the chat. A muted chat does not count in the header number. |
| `marked_unread` | `boolean, default false` | True after "mark as unread". Reading the chat sets it back to false. |
| `pinned_at` | `timestamptz, nullable` | Filled in while this member has pinned the chat (at most 3, checked in the code). A time older than `joined_at` is ignored, so a person who joins again starts with no pin. |

> **Rule:** one row per person per group. A person who leaves, or who was removed, and later joins again reuses their old row. The status goes back to `active`, `role` is `member`, `joined_at` is set to the new time, and `left_at` and `removed_by` are set back to empty. The pair (`group_id`, `user_id`) is unique.

### Leadership rules

These rules are not a table. They explain how `groups.leader_id` and `group_members.role` change over time. Every change runs in **one database transaction**.

| Situation                                    | What happens                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A group is created                           | The creator is saved in `groups.leader_id` and gets a `group_members` row with the role `leader`.                                                                                                                                                                                                                     |
| The leader hands over leadership (any time)  | The leader picks any active member. **The handover is instant: the chosen member does not have to accept** (decided 13 November). The old leader becomes `member` and stays in the group. The chosen person becomes `leader`. `groups.leader_id` changes. The new leader gets a `became_leader` notification. |
| The leader leaves the group                  | The longest-standing active member becomes the leader (see the order below). The old leader's row gets the status `left` and the role `member`.                                                                                                                                                                         |
| The leader's account is suspended or deleted | Same promotion as when the leader leaves, in `active` and `closed` groups. A suspended person stays in the group as a `member`. A deleted person's row becomes `left`.                                                                                                                                                                                                                                                                                   |
| No other active member exists                | The group is archived.                                                                                                                                                                                                                                                                                                      |

**Who is promoted next:** sort the active members (not counting the leader who is going away) by `joined_at`, oldest first. If still tied, sort by `group_members.id`, lowest first. The first one wins.

**Safety rules:**

1. Only the current leader can hand over leadership, and only to an active member of that same group.
2. Lock the group row inside the transaction, so a handover and a "leader leaves" at the same moment cannot both win.
3. The database also refuses a second leader: a partial unique index on `group_members(group_id)` where `role = 'leader'` and `status = 'active'` (see Section 9). This index is built and tested (error `23505` on a second active leader).

### join_requests

A student asking to join a group. The leader approves or rejects it.

| Column                      | Type                                                  | What it means                                                                                                                  |
| --------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `id`                      | `integer, PK, auto-increment`                       | A unique number for this request.                                                                                              |
| `group_id`                | `integer, FK -> groups.id`                          | The group the student wants to join.                                                                                           |
| `user_id`                 | `integer, FK -> users.id`                           | The student asking.                                                                                                            |
| `message`                 | `varchar(500), nullable`                            | Holds only old messages. New requests use join questions and leave it empty. |
| `status`                  | `enum('pending','approved','rejected','cancelled')` | `pending` = waiting. `approved` = accepted. `rejected` = refused by the leader. `cancelled` = the student withdrew it. |
| `reviewed_by`             | `integer, FK -> users.id, nullable`                 | The leader who answered. Empty while pending.                                                                                  |
| `review_note`             | `varchar(500), nullable`                            | The reason when a request is rejected. Keeps the student from feeling ignored.                                                 |
| `reviewed_at`             | `timestamptz, nullable`                             | When the leader answered. Used for the "reply within 24 hours" success number.                                                 |
| `created_at / updated_at` | `timestamptz`                                       | When the request was sent and last changed.                                                                                    |

> **Rule:** a student can have only **one pending request per group** at a time. This stops request spam. The database enforces it with a partial unique index (see Section 9).

> **Rejoining (decided 13 November):** a person who left, or who was removed, can send a new join request to the same group. It goes through the same steps as any request, and the leader decides. Old requests stay in the table as history, and each new request is a new row. The "one pending request" rule still applies.

### group_join_questions

The questions a leader asks before a student joins. A group has 0 to 5.

| Column | Type | What it means |
| --- | --- | --- |
| `id` | `integer, PK, auto-increment` | A unique number for this question. |
| `group_id` | `integer, FK -> groups.id` | The group that asks it. |
| `position` | `smallint` | The place in the list, 1 to 5. Unique together with `group_id`. |
| `question` | `varchar(200)` | The question text. |
| `created_at` | `timestamptz` | When it was saved. |

### join_request_answers

The answers of one join request. Each row keeps a copy of the question, so a later change of the group questions does not change old answers.

| Column | Type | What it means |
| --- | --- | --- |
| `id` | `integer, PK, auto-increment` | A unique number for this answer. |
| `request_id` | `integer, FK -> join_requests.id` | The request it belongs to. |
| `position` | `smallint` | The place in the list. Unique together with `request_id`. |
| `question` | `varchar(200)` | A copy of the question text. |
| `answer` | `varchar(500)` | The answer. The student can change it only while the request is pending. |
| `created_at / updated_at` | `timestamptz` | When it was written and last changed. |

---

## 4. Study Sessions & Reviews

A session is one planned study meeting. The app organizes it (when, where, who is coming). It does not run the meeting itself. Online sessions use a meeting link. In-person sessions use a place.

> **Naming note:** the table is called `study_sessions`, not `sessions`, to avoid mixing it up with login sessions.

### study_sessions

One planned meeting of a group.

| Column                      | Type                                          | What it means                                                                                                                                |
| --------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                      | `integer, PK, auto-increment`               | A unique number for this session.                                                                                                            |
| `group_id`                | `integer, FK -> groups.id`                  | The group this session belongs to.                                                                                                           |
| `created_by`              | `integer, FK -> users.id`                   | The leader who created it.                                                                                                                   |
| `title`                   | `varchar(150)`                              | The session name, for example "Linked list practice".                                                                                        |
| `topic`                   | `varchar(255), nullable`                    | What will be studied.                                                                                                                        |
| `description`             | `text, nullable`                            | Extra details, like what to bring.                                                                                                           |
| `scheduled_at`            | `timestamptz`                               | The date and time the session starts. Stored in UTC and shown in the user's local time.                                                      |
| `duration_minutes`        | `smallint, nullable`                        | How long it is planned to last.                                                                                                              |
| `mode`                    | `enum('online','in_person')`                | Online or in person.                                                                                                                         |
| `location`                | `varchar(255), nullable`                    | The place, for in-person sessions.                                                                                                           |
| `meeting_link`            | `varchar(500), nullable`                    | The Meet or Zoom link, for online sessions. SAFETY: check that it is a proper web address, and open it in a new tab with safe link settings. |
| `status`                  | `enum('scheduled','completed','cancelled')` | The session's stage. The leader changes it to `completed` by pressing a button. It never changes by itself.                                |
| `cancel_reason`           | `varchar(255), nullable`                    | Why the session was cancelled. Shown to members.                                                                                             |
| `created_at / updated_at` | `timestamptz`                               | When this session was created and last changed.                                                                                              |

### session_attendance

Tracks who said they will come, and who actually came. One row is created when a member clicks **"I will attend."** Removing the click deletes the row.

| Column                      | Type                                 | What it means                                                                                                 |
| --------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `id`                      | `integer, PK, auto-increment`      | A unique number for this record.                                                                              |
| `session_id`              | `integer, FK -> study_sessions.id` | The session.                                                                                                  |
| `user_id`                 | `integer, FK -> users.id`          | The member who clicked "I will attend."                                                                       |
| `attended`                | `boolean, nullable`                | Filled in by the leader after the session. `true` = came, `false` = did not come, empty = not marked yet. |
| `created_at / updated_at` | `timestamptz`                      | When the person clicked, and when it was last changed.                                                        |

> **Rule:** one row per person per session. The pair (`session_id`, `user_id`) is unique.

### reviews

A rating a member leaves after a completed session. It helps leaders improve and helps admins spot weak groups.

| Column                      | Type                                 | What it means                                                                                          |
| --------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `id`                      | `integer, PK, auto-increment`      | A unique number for this review.                                                                       |
| `session_id`              | `integer, FK -> study_sessions.id` | The session being reviewed. The group is found through this link.                                      |
| `user_id`                 | `integer, FK -> users.id`          | The member who wrote the review. SAFETY: never send this value to the leader in an API response.       |
| `rating`                  | `smallint`                         | A star rating from 1 to 5. The range is checked in the code (and can also be checked in the database). |
| `comment`                 | `varchar(500), nullable`           | An optional short comment.                                                                             |
| `created_at / updated_at` | `timestamptz`                      | When the review was written and last changed.                                                          |

> **Rules:** one review per person per session (the pair `session_id` and `user_id` is unique). Only members of that group can review. Only a session with the status `completed` can be reviewed. These last two rules are checked in the code.

> **Who can see reviews (decided in week 1):** the leader of the group sees the average stars and the comments, but **not who wrote them**. The admin sees the average. A member sees only their own review. Other people see nothing. The database still keeps `user_id`, so the "one review per person per session" rule works. The hiding happens in the API response, which must leave out `user_id` and the writer's name.

---

## 5. Group Space: Chat, Posts & Files

This part is the shared space inside a group. **Only active members of a group can read or write here.** This is checked on the server for every request and for every WebSocket message.

### messages

One chat message in a group. Messages are saved in PostgreSQL first, then sent live to the other members over WebSocket. Old messages are loaded through a normal API call.

| Column         | Type                           | What it means                                                                                                                                   |
| -------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | `bigint, PK, auto-increment` | A unique number for this message. It uses a bigger number type because chat tables grow fast.                                                   |
| `group_id`   | `integer, FK -> groups.id`   | The group this message was sent in.                                                                                                             |
| `user_id`    | `integer, FK -> users.id`    | Who sent the message.                                                                                                                           |
| `body`       | `text`                       | The message text. The length limit (for example 2,000 characters) is checked in the code. SAFETY: always show it as plain text, never as HTML.  |
| `created_at` | `timestamptz`                | When the message was sent.                                                                                                                      |
| `deleted_at` | `timestamptz, nullable`      | Filled in when a message is deleted (by the sender, the leader, or an admin). The row is hidden, not destroyed, so reports about it still work. |

> **No edit in the MVP,** so there is no `updated_at`. Message editing, replies, and mentions are planned for later. Unread counts use `group_members.last_read_message_id`.

### group_posts

A post written inside one group, shown in the posts section at the top of the group page. **There is no global feed:** every post belongs to one group, and only active members of that group can read it. The leader can always post. Other members can post only when `groups.members_can_post` is on, and only the leader can switch that setting. Unlike chat, posts stay visible and do not get buried, and the leader can pin the important ones.

| Column                      | Type                            | What it means                                                                                                                    |
| --------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `id`                      | `integer, PK, auto-increment` | A unique number for this post.                                                                                                   |
| `group_id`                | `integer, FK -> groups.id`    | The group the post belongs to.                                                                                                   |
| `author_id`               | `integer, FK -> users.id`     | The person who wrote it. This is the leader, or another member when `members_can_post` is on.                                  |
| `title`                   | `varchar(150), nullable`      | An optional short title.                                                                                                         |
| `body`                    | `text`                        | The post text. The length limit is checked in the code. SAFETY: always show it as plain text, never as HTML.                     |
| `is_pinned`               | `boolean, default false`      | Only the leader can pin a post. Pinned posts show first.                                                                         |
| `created_at / updated_at` | `timestamptz`                 | When it was posted and last changed.                                                                                             |
| `deleted_at`              | `timestamptz, nullable`       | Filled in when the author, the leader, or an admin deletes it. The row is hidden, not destroyed, so reports about it still work. |

> **No replies or comments in the MVP.** Talk about a post happens in the group chat. Replies are planned for later.

### group_files

A file shared inside a group, such as slides, a past paper, or a summary. Only members of that group can see or download it. The file itself is saved **on the server disk, in a private folder** (not in the database), and all saving, reading, and deleting goes through **one small file service** (decided 13 November). This table only stores information about the file.

| Column            | Type                            | What it means                                                                                                                                                                                                                                                                                   |
| ----------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`            | `integer, PK, auto-increment` | A unique number for this file record.                                                                                                                                                                                                                                                           |
| `group_id`      | `integer, FK -> groups.id`    | The group this file belongs to.                                                                                                                                                                                                                                                                 |
| `uploaded_by`   | `integer, FK -> users.id`     | The member who uploaded it.                                                                                                                                                                                                                                                                     |
| `title`         | `varchar(150)`                | A name for the file shown in the list.                                                                                                                                                                                                                                                          |
| `description`   | `varchar(500), nullable`      | A short note about what is inside.                                                                                                                                                                                                                                                              |
| `original_name` | `varchar(255)`                | The file name the person had, used only for display. SAFETY: never use this name to save the file.                                                                                                                                                                                              |
| `stored_name`   | `varchar(255), unique`        | The random name the server used to save the file. This stops name tricks and overwriting.                                                                                                                                                                                                       |
| `mime_type`     | `varchar(100)`                | The checked file type. Only seven are accepted: `application/pdf`, `image/png`, `image/jpeg`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` (DOCX), `application/vnd.openxmlformats-officedocument.presentationml.presentation` (PPTX), `text/plain`, and `application/zip`. |
| `size_bytes`    | `integer`                     | The file size. The limit is 10 MB (10,485,760 bytes). It is checked before saving.                                                                                                                                                                                                              |
| `created_at`    | `timestamptz`                 | When the file was uploaded.                                                                                                                                                                                                                                                                     |
| `deleted_at`    | `timestamptz, nullable`       | Filled in when the uploader or leader deletes the file. The row is hidden, and the real file can be cleaned up later.                                                                                                                                                                           |

> **SAFETY rules for files:**
>
> 1. Allow only these types: PDF, PNG, JPEG, DOCX, PPTX, plain text (TXT), and ZIP (no password, no archive or program inside). Do not allow SVG, or the old `.doc` and `.ppt` formats. Check the real content, not just the name ending.
> 2. Save files in a **private** folder, never in a public folder.
> 3. Downloads go through a route that first checks "Is this person an active member of this group?"
> 4. Send downloads as attachments, so the browser does not run them.

---

## 6. Notifications

### notifications

A short message shown to a person in the bell icon, for example "Your request was approved." In the MVP, notifications are in-app only. Email notifications come later.

| Column         | Type                            | What it means                                                                        |
| -------------- | ------------------------------- | ------------------------------------------------------------------------------------ |
| `id`         | `integer, PK, auto-increment` | A unique number for this notification.                                               |
| `user_id`    | `integer, FK -> users.id`     | Who this notification is for.                                                        |
| `type`       | `varchar(50)`                 | What kind of notification this is. See the list below.                               |
| `payload`    | `jsonb`                       | The details, saved as a JSON object. Different types can store different details.    |
| `read_at`    | `timestamptz, nullable`       | When the person opened it. Empty while it is still unread (used for the bell count). |
| `created_at` | `timestamptz`                 | When the notification was created.                                                   |

**Notification types in the MVP:**

| Type                      | Sent to          | When                                                                                              |
| ------------------------- | ---------------- | ------------------------------------------------------------------------------------------------- |
| `join_request_received` | The group leader | A student sends a join request                                                                    |
| `join_request_approved` | The student      | The leader approves                                                                               |
| `join_request_rejected` | The student      | The leader rejects (includes the reason)                                                          |
| `session_created`       | Group members    | The leader schedules a session                                                                    |
| `session_cancelled`     | Group members    | The leader cancels a session                                                                      |
| `leader_post_created`   | Group members    | The leader posts in the group (posts by other members do not send a notification, to avoid noise) |
| `became_leader`         | The new leader   | Leadership is handed over to them, or they are promoted when the leader leaves                    |
| `group_status_changed` | Group members | The leader closes, archives, or reopens the group, or an admin removes or restores it |
| `report_reviewed` | The student who reported | An admin resolves or dismisses the report (not sent to a suspended or deleted student) |

> **Suggested payload keys for every type:** `group_id`, `group_title`, `message` (a short sentence), and `related_id` (the request, session, or post id, or the group id for `became_leader` and `group_status_changed`, or the report id for `report_reviewed`, whose `group_id` and `group_title` are empty for a report about a user). Keep the same keys across types, so the frontend stays simple.

---

## 7. Moderation & Admin

### reports

A complaint from a user about another user, a group, a message, a post, or a file. Admins review them in a queue.

| Column                      | Type                                             | What it means                                                                                                           |
| --------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `id`                      | `integer, PK, auto-increment`                  | A unique number for this report.                                                                                        |
| `reported_by`             | `integer, FK -> users.id`                      | The person who made the report.                                                                                         |
| `target_type`             | `enum('user','group','message','file','post')` | What kind of thing is being reported.                                                                                   |
| `target_id`               | `bigint`                                       | The id of the reported thing. It is a big number type so it can point to messages too.                                  |
| `reason`                  | `varchar(100)`                                 | A short reason from a fixed list: `spam`, `harassment`, `inappropriate_content`, `impersonation`, or `other`. |
| `details`                 | `text, nullable`                               | Extra words from the reporter.                                                                                          |
| `status`                  | `enum('open','resolved','dismissed')`          | `open` = waiting for an admin. `resolved` = the admin acted. `dismissed` = the admin found no problem.            |
| `resolved_by`             | `integer, FK -> users.id, nullable`            | The admin who closed it.                                                                                                |
| `resolution_note`         | `varchar(500), nullable`                       | What the admin did and why. Only admins see it.                                                                                             |
| `resolved_at`             | `timestamptz, nullable`                        | When the report was closed.                                                                                             |
| `created_at / updated_at` | `timestamptz`                                  | When the report was made and last changed.                                                                              |

> **No automatic link:** `target_type` and `target_id` are plain columns, so the database cannot check that the target exists. The code must check this before saving a report.

### admin_actions

A record of what an admin changed and when. It keeps the platform accountable and helps investigate problems later. It is append-only: rows are added, never edited.

| Column          | Type                            | What it means                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | `integer, PK, auto-increment` | A unique number for this log entry.                                                                                                                                                                                                                                                                                                                                                                                                               |
| `admin_id`    | `integer, FK -> users.id`     | The admin who did it.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `action`      | `varchar(100)`                | What they did, from a fixed list of 18 values: `suspended_user`, `unsuspended_user`, `deleted_user`, `removed_group`, `restored_group`, `flagged_group`, `unflagged_group`, `resolved_report`, `dismissed_report`, `removed_post`, `removed_message`, `removed_file`, `created_subject`, `updated_subject`, `deactivated_subject`, `created_level`, `updated_level`, `deactivated_level`. Every admin change writes one row here. |
| `target_type` | `varchar(50)`                 | The kind of thing they changed, from a fixed list: `user`, `group`, `message`, `post`, `file`, `report`, `subject`, `level`. It has its own list because admins also act on reports, subjects, and levels, which the report targets do not include.                                                                                                                                                                               |
| `target_id`   | `bigint`                      | The id of the exact thing they changed.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `details`     | `jsonb, nullable`             | Extra details, such as the reason or the old and new values.                                                                                                                                                                                                                                                                                                                                                                                      |
| `created_at`  | `timestamptz`                 | When the action happened.                                                                                                                                                                                                                                                                                                                                                                                                                         |

---

## 8. Entity Relationship Summary

A quick map of how the tables connect. "1" means one row, "many" means many rows can point back to that one row.

```
users (1) --- (many) refresh_tokens
users (1) --- (many) password_reset_tokens
users (1) --- (many) email_change_tokens
users (many) --- (many) subjects [through user_subjects]
users (1) --- (many) groups [as leader_id]
users (1) --- (many) group_members
users (1) --- (many) join_requests [as the student]
users (1) --- (many) join_requests [as reviewed_by]
users (1) --- (many) study_sessions [as created_by]
users (1) --- (many) session_attendance
users (1) --- (many) reviews
users (1) --- (many) messages
users (1) --- (many) group_posts [as author_id]
users (1) --- (many) group_files [as uploaded_by]
users (1) --- (many) notifications
users (1) --- (many) reports [as reported_by]
users (1) --- (many) admin_actions [as admin_id]
subjects (1) --- (many) groups
levels (1) --- (many) groups
groups (1) --- (many) group_members
groups (1) --- (many) join_requests
groups (1) --- (many) group_join_questions
join_requests (1) --- (many) join_request_answers
groups (1) --- (many) study_sessions
groups (1) --- (many) messages
groups (1) --- (many) group_posts
groups (1) --- (many) group_files
study_sessions (1) --- (many) session_attendance
study_sessions (1) --- (many) reviews
reports (many) --- (1) any thing [user, group, message, post, file, by target_type + target_id, no automatic link]
admin_actions (many) --- (1) any thing [by target_type + target_id, no automatic link]
```

---

## 9. Indexing & Design Notes

General rules and reminders to follow when turning this schema into real Prisma models and migrations. The schema is already built in Prisma, so some rows below now say what was actually done.

|                                                    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Naming**                                   | Table names are plural and lowercase with underscores (snake_case), like `group_members`. Prisma model names are singular and in PascalCase, like `GroupMember`. Use `@@map` and `@map` to connect the two.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **Primary keys**                             | Auto-increasing whole numbers for most tables. `messages` uses a bigger number type. IDs in the address (like `/groups/12`) can be guessed, so **never rely on hiding an id**. Always check permissions on the server. Decided in week 1: the project uses integer IDs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Foreign keys**                             | Always add a real foreign key rule with clear delete behavior. **Built this way:** only `refresh_tokens.user_id`, `password_reset_tokens.user_id`, `email_change_tokens.user_id`, and `user_subjects.user_id` use `Cascade` (they are deleted automatically when the user is removed). **Every other foreign key uses `Restrict`**, including `session_attendance.session_id`, `reviews.session_id`, and `notifications.user_id`. The project uses soft deletes instead, so history is never lost.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **Indexes to add**                           | `users.email` (unique), `groups(status, exam_date)`, `groups.subject_id`, `groups.level_id`, `groups.mode`, `group_members(group_id, user_id)` (unique), `group_members.user_id`, `group_members(group_id)` (partial unique, only where `role` is `leader` and `status` is `active`), `join_requests(group_id, status)`, `join_requests.user_id`, `study_sessions(group_id, scheduled_at)`, `session_attendance(session_id, user_id)` (unique), `reviews(session_id, user_id)` (unique), `messages(group_id, id)` for fast history loading, `group_posts(group_id, is_pinned, created_at)`, `notifications(user_id, read_at)`, `reports(status, created_at)`, `reports(target_type, target_id)`, `admin_actions(admin_id, created_at)`, `refresh_tokens.token_hash` (unique), `password_reset_tokens.token_hash` and `email_change_tokens.token_hash` (unique, each table also indexes `user_id`), `group_files.stored_name` (unique). All of these are built, with the two partial indexes written by hand in SQL. |
| **One pending request**                      | **Decided 7 November:** the rule "one pending request per student per group" is enforced by a **partial unique index** (unique only where status is `pending`), written by hand in the first migration. Index name: `join_requests_one_pending_per_user_group`. The service code should still check first, so the student sees a friendly message and not a raw database error (`23505`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **One leader per group**                     | A **partial unique index** on `group_members(group_id)` where `role = 'leader'` and `status = 'active'`. Index name: `group_members_one_active_leader_per_group`. It is written by hand in the first migration, because Prisma cannot write it by itself. It is the safety net: even if the code has a bug, the database refuses a second leader. It was tested with real inserts. Leadership changes also lock the group row, and promotion follows the order in "Leadership rules" (Section 3).                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Partial indexes and Prisma**               | The two partial indexes are **not** written in `schema.prisma`. They live only in the migration SQL and in the database. After any new migration, check that both still exist (query `pg_indexes` for names containing `one_`). Never edit a migration that was already applied.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Keeping group size safe**                  | Approving a request must run inside one **database transaction**: count active members, check against `max_size`, add the member, update the request, and create the notification. Use the `Serializable` isolation level (or lock the group row) so two approvals at the same moment cannot go over the size. Retry if the database reports a conflict.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| **Rejoining**                                | When a person who left, or was removed, is approved again, reuse their old `group_members` row inside the same approval transaction: set `status` to `active`, `role` to `member`, `joined_at` to the new time, and clear `left_at` and `removed_by`. Do not create a second row, because the pair (`group_id`, `user_id`) is unique.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **Two leader records**                       | The leader appears in `groups.leader_id` and in `group_members` (role `leader`). Create both inside the same transaction when a group is made. Change both inside one transaction whenever leadership changes (handover or auto-promote), so they never disagree.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **File storage**                             | **Decided 13 November:** files are saved on the server disk in a private folder (the folder is blocked in `.gitignore`). All saving, reading, and deleting goes through **one small file service**, so a later move to cloud storage changes only that service. Warning for deployment: some free hosts wipe the server disk on every restart, so uploaded files would vanish. Choose a host with a persistent disk, or move to cloud storage, before going live.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Soft deletes**                             | `users`, `groups`, `messages`, `group_posts`, and `group_files` have `deleted_at`. "Deleting" just hides the row. Always filter out rows where `deleted_at` is filled in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **Hiding old groups**                        | Search only shows groups where `status` is `active` and `exam_date` is empty or today or later. This needs no scheduled job. A job to auto-archive can be added later.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Time**                                     | Store every date and time as `timestamptz` (UTC). Convert to the user's local time on the frontend. `exam_date` is a plain `date`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **`updated_at` has no database default**   | Prisma fills `updated_at` when the app saves a row. A raw SQL insert (for example a test in DBeaver or a hand-written seed) must supply `updated_at` itself, or it fails. This applies to every table that has the column.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **Enums**                                    | Use Prisma enums for fixed lists (role, status, mode, and so on). Do not use free text. Adding a new value later needs a migration. Four columns stay `varchar` on purpose and are checked in the code: `notifications.type`, `reports.reason`, `admin_actions.action`, and `admin_actions.target_type`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| **Search**                                   | Start with simple `contains` search on `title` and `topic`. If search gets slow, add a trigram index in PostgreSQL later.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Pagination**                               | Always paginate. Search results use pages. Chat history uses a cursor (load messages older than a given `id`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Chat**                                     | On every WebSocket connection **and** every sent message, check that the person is an active member of the group. When a member is removed, they must stop receiving and sending messages immediately. Apply a rate limit on messages.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Posting rule**                             | The leader can always post. A member can post only when they are an active member **and** `groups.members_can_post` is true. Only the leader can switch `members_can_post`. Check this on the server, not only in the page. The author or the leader can delete a post. Only the leader can pin. An admin can remove a post through the reports queue.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Privacy**                                  | Emails and password hashes must never appear in any API response for other users. Use response shapes (DTOs or serializers) that list only safe fields. There is **no global feed**: every post belongs to one group, and only active members can read it. Review lists sent to the leader must leave out `user_id` and the writer's name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| **Checks done in code, not in the database** | `rating` between 1 and 5, `max_size` range, `location` required when mode is `in_person`, a course code in capital letters and used by one subject only, message length, allowed file types and size, only members can review or chat, only allowed members can post, only the leader can change `members_can_post`, review only after a session is `completed`, only the leader reads the review list (a member reads their own review, the admin reads averages only), only the leader can hand over leadership and only to an active member of the same group. These can also be added as database checks later.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Seed data**                                | Write seeders early, so the demo looks alive: 1 admin, about 30 students, 10 to 15 subjects, 3 levels, about 25 groups with members, sessions, messages, and files. Admin passwords come from `.env`, never from source code.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

---

## 10. Not in This MVP Schema Yet

These tables are planned for after the 3-month deadline. The MVP tables above are designed so these can be added without rebuilding anything.

| Later table or change                            | What it will be for                                                                                                                           |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `password_reset_tokens`                        | Built on 29 December 2026, see Section 1                                                                                       |
| `email_verifications`                          | Email verification for new accounts                                                                                                           |
| `user_availability`                            | Free time slots, for matching groups to a student's week                                                                                      |
| `user_blocks`                                  | A student blocks another student                                                                                                              |
| `group_invites`                                | Invite link and direct invite                                                                                                                 |
| `group_waitlist`                               | Waitlist for full groups                                                                                                                      |
| `group_topics` and `group_topic_progress`    | Topic checklist with progress                                                                                                                 |
| `saved_searches`                               | Saved searches with alerts                                                                                                                    |
| `file_folders`                                 | Organizing files by topic                                                                                                                     |
| `message_reads`                                | Not needed: `group_members.last_read_message_id` does this job                                                                                                                 |
| `post_replies`                                 | Replies or comments under a group post (chat covers this in the MVP)                                                                          |
| `direct_messages`                              | One-to-one chat between members                                                                                                               |
| Recurring session columns                        | Weekly repeating sessions                                                                                                                     |
| `notification_preferences` and `email_queue` | Email notifications and user settings                                                                                                         |
| `platform_notices`                             | One-way notices from the admin to all students, shown in the bell icon. It is not a feed.                                                     |
| `institutions` and `institution_members`     | The institution role (the reserved `institution_id` columns will point here)                                                                |
| User reputation tables                           | Rating people, reliability badges                                                                                                             |
| Co-leader (or moderator) role                    | More than one person with leader powers in a group. It needs a new role value and a change to the one-leader index, so it is a later release. |
| Cloud file storage                               | Moving files from the server disk to cloud storage. Only the file service changes.                                                            |

---

## 11. Open Decisions

**No open decisions right now.** New questions go here when they come up.

### Decided so far

| #   | Question                                                                                  | Decision                                                                                                                     | When                     |
| --- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| 1   | Integer IDs or UUIDs?                                                                     | **Integer IDs.**                                                                                                       | Week 1 (5 November 2026) |
| 2   | How does a session become `completed`?                                                  | **The leader presses a button.**                                                                                       | Week 1 (5 November 2026) |
| 3   | Can a removed member ask to join the same group again?                                    | **Yes.** They send a new join request, and the leader decides. The old member row is reused if approved.               | 13 November 2026         |
| 4   | Where are files saved in the MVP?                                                         | **On the server disk, in a private folder, behind one small file service.** Cloud storage is a later change.           | 13 November 2026         |
| 5   | Will email verification be in the MVP?                                                    | **No.** It is a "Later" item.                                                                                          | Week 1 (5 November 2026) |
| 6   | Which approach for the one-pending-request rule: SQL in the migration or a service check? | **A partial unique index written by hand in the migration.** The service code also checks first, for a friendly error. | 7 November 2026          |
| 7   | Who switches `members_can_post` on or off?                                              | **The group leader.**                                                                                                  | 13 November 2026         |
| 8   | Does a new leader have to accept a handover?                                              | **No. The handover is instant.** The new leader gets a `became_leader` notification.                                 | 13 November 2026         |
| 9   | One leader or co-leaders?                                                                 | **One leader per group for the MVP.** A co-leader role is a later release.                                             | 13 November 2026         |
| New | Who sees reviews?                                                                         | **The leader sees the average and the comments, without names. The admin sees the average.**                           | Week 1 (5 November 2026) |

---

This is the reference schema for the **StudyCircle MVP**. It is a starting point, not a final design. Adjust types, nullability, and rules as the team builds, and re-generate this document whenever the schema changes in a real way.
