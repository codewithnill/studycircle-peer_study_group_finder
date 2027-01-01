# StudyCircle — Backend Setup: NestJS 5, Admin

**What this file is for:** the admin-only routes: access rules, dashboard numbers, the users and groups tables, subjects and levels, reports, moderation, the activity log, and impact numbers. The report route for students is here too, because the admin handles what it saves.

**Last change (1 January 2027):** dashboard days are now counted in UTC, and restoring an account is refused while one of its groups is full (Step 115). Before that (1 January 2027): the table of setup files now lists Steps 140 to 144. Before that (1 January 2027): added Step 139 (the search of the groups table). Before that (30 December 2026): added Step 136 (report notices, report sorting, and freed emails). Before that (29 December 2026): the table of setup files now lists `nestjs_setup_9_account_security.md` and Step 134. Before that (29 December 2026), added the admin route that shows a group's join questions, and a note on the retry of a commit conflict (Step 121). Before that (29 December 2026):** added Step 126 (changes for the admin pages). Before that (28 December 2026), added Part 26 (reports, moderation, and the activity log) and Part 27 (impact numbers and the retry fix). Before that (28 December 2026), added Part 25 (dashboard graph numbers, the student routes, the subject search, and the course code rules).

## The Backend Setup Files

| File | Steps |
|---|---|
| `postgresql_setup.md` | 8, 28 |
| `prisma_setup.md` | 9 to 13, 15, 140 |
| `nestjs_setup_1_foundation.md` | 1 to 7, 14, 16 to 27, 29 to 34, 141 |
| `nestjs_setup_2_accounts.md` | 35 to 58 |
| `nestjs_setup_3_groups.md` | 59 to 85, 142 |
| `nestjs_setup_4_chat_files.md` | 86 to 101, 134 |
| `nestjs_setup_5_admin.md` (this file) | 102 to 122, 126, 136, 139 |
| `nestjs_setup_6_reviews.md` | 123 to 125 |
| `nestjs_setup_7_join_questions.md` | 127 to 130 |
| `nestjs_setup_9_account_security.md` | 131 to 133, 135 |
| `nestjs_setup_10_production_readiness.md` | 145 to 148 |

A Step or Part named in the text may be in another file. Use the table above.

## What Is in This File

- Part 24 — The Admin Routes, First Half
- Step 102 — The Admin Decisions
- Step 103 — The First Admin Route and the 403
- Step 104 — Dashboard Numbers and Tables
- Step 105 — Subjects and Levels
- Step 106 — Tests and Verify Part 24
- Part 25 — The Admin Routes, Second Half
- Step 107 — The Dashboard Graph Numbers
- Step 108 — One Student for the Admin
- Step 109 — Subject Search
- Step 110 — Course Code Rules
- Step 111 — Tests and Verify Part 25
- Part 26 — Reports, Moderation, and the Activity Log
- Step 112 — The Moderation Decisions
- Step 113 — The Report Route
- Step 114 — The Reports Queue
- Step 115 — Suspend, Unsuspend, and Delete an Account
- Step 116 — Remove, Restore, and Flag a Group
- Step 117 — The Activity Log and the Live Cut Off
- Step 118 — Tests and Verify Part 26
- Part 27 — Impact Numbers and the Retry Fix
- Step 119 — The Impact Numbers
- Step 120 — Review Averages for One Group
- Step 121 — Retry a Collision From a Raw Query
- Step 122 — Tests and Verify Part 27
- Step 126 — Changes for the Admin Pages
- Known Limits
- Folder Structure (After the Admin Routes)
- Troubleshooting
- Rules to Never Forget

---

# Part 24 — The Admin Routes, First Half

**What problem this solves:** a study group platform needs someone to keep it clean. The admin must see how much the platform is used, find a user or a group quickly, and keep the subject and level lists correct. A student must never reach these routes, because they show private data such as email addresses.

No package, no migration, and no schema change. The `admin_actions` and `reports` tables already existed.

## Step 102 — The Admin Decisions

| # | Question | Decision |
|---|---|---|
| 1 | Address | Every route is under `/api/v1/admin/` |
| 2 | Who may call | Only the `admin` role. Logged out gives `401`, a student gets `403` |
| 3 | Total users | Students only. Suspended are counted, deleted are not |
| 4 | Active groups | Status `active` and not deleted |
| 5 | Sessions this week | Sunday to Saturday, UTC. Cancelled sessions and sessions of removed or deleted groups are left out |
| 6 | Open reports | Real `reports` rows with status `open` |
| 7 | Emails | The admin users table shows them. No other route shows another person's email |
| 8 | Users filters | `role`, `status`, and `q` (name or email). Newest first |
| 9 | Groups filters | `status` and `subject_id`. Newest first |
| 10 | Hidden rows | Suspended users and removed groups show. Deleted ones do not |
| 11 | Removing a subject or level | Never deleted. `is_active` false hides it, true shows it again |
| 12 | Old groups | They keep a hidden subject or level and stay in the search. Nobody can pick it for a new group |
| 13 | Duplicate names | `409`, capitals ignored |
| 14 | Activity rows | Written now, in the same transaction as the change |
| 15 | Rate limits | 60 reads and 20 changes per minute |

## Step 103 — The First Admin Route and the 403

No new guard was needed. The global login guard and `RolesGuard` already exist (Step 41). A controller only needs `@Roles(Role.admin)` above the class, so every route inside it is protected, also a route added later.

| File | What it does |
|---|---|
| `src/admin/admin.module.ts` | Lists the two admin controllers and the two services |
| `src/admin/admin.controller.ts` (+ spec) | `@Controller('admin')` with `@Roles(Role.admin)` |
| `src/auth/guards/roles.guard.ts` (CHANGED) | The message now starts with a capital letter: `You do not have permission to do this` |

## Step 104 — Dashboard Numbers and Tables

| Route | Success reply |
|---|---|
| `GET /admin/dashboard` | `total_users`, `active_groups`, `sessions_this_week`, `open_reports` |
| `GET /admin/users` | A page of users with `meta` |
| `GET /admin/groups` | A page of groups with `meta` |

| File | What it does |
|---|---|
| `src/admin/admin.service.ts` (+ spec) | The counts and the two lists. A select list names every field that may leave the server |
| `src/admin/dashboard-week.ts` (+ spec) | Works out the start and end of the UTC week (Sunday first) |
| `src/admin/dto/list-users.dto.ts`, `list-groups.dto.ts` | The allowed query keys. Both extend `PaginationQueryDto` |
| `src/admin/dto/query-transforms.ts` | An empty filter means "no filter", and plain digits become a number |
| `src/admin/admin.constants.ts` | The rate limits, field limits, and messages |

**Safety:** `ADMIN_USER_SELECT` has no `passwordHash`, no token, and no photo file name. A new column stays private until somebody adds it to the list on purpose.

## Step 105 — Subjects and Levels

| Route | Success reply |
|---|---|
| `GET /admin/subjects`, `GET /admin/levels` | A page with `meta`, hidden rows included |
| `POST /admin/subjects`, `POST /admin/levels` | `201` with the new row |
| `PATCH /admin/subjects/:id`, `PATCH /admin/levels/:id` | `200` with the changed row |

There is no `DELETE` route.

| File | What it does |
|---|---|
| `src/admin/admin-lookups.controller.ts` (+ spec) | The six routes |
| `src/admin/admin-lookups.service.ts` (+ spec) | The rules, in Serializable transactions |
| `src/admin/dto/create-subject.dto.ts`, `update-subject.dto.ts`, `create-level.dto.ts`, `update-level.dto.ts` | Separate shapes for adding and changing |
| `src/admin/dto/admin-lookups-dto.spec.ts` | The input rules |

| Status | Message |
|---|---|
| `400` | `Send at least one field to change` |
| `404` | `This subject does not exist` or `This level does not exist` |
| `409` | `A subject with this name already exists` or `A level with this name already exists` |

**Activity rows.** A **transaction** is a group of database steps that all succeed or all fail. The change and its `admin_actions` row are saved in one, so there is never a change without a record. Adding writes `created_subject` or `created_level`. Hiding writes `deactivated_...`. Every other change, also showing again, writes `updated_...`. A change that changes nothing writes no row.

`groups.service.ts` needed no change: it already refused a hidden subject or level.

## Step 106 — Tests and Verify Part 24

| Test file | What it proves |
|---|---|
| `test/admin.e2e-spec.ts` (7 tests) | `401`, `403`, the dashboard numbers, both tables with filters, bad filters, and the read limit |
| `test/admin-lookups.e2e-spec.ts` (7 tests) | `401`, `403` with nothing saved, add, edit, hide and show, old groups, duplicates, bad input, unknown ids, and the change limit |

Run from `backend/`:

| Check | Command | Result |
|---|---|---|
| Types | `npx tsc --noEmit` | No errors |
| Lint | `npm run lint` | 0 warnings and 0 errors |
| Unit tests | `npm run test` | 666 tests in 68 suites |
| E2E tests | `npm run test:e2e` | 238 tests in 19 suites |

Postman tests 150 to 169 (in `postman_manual_api_tests_101_to_200.md`) are written but not run yet.

> **Status (27 December 2026):** the code in this part is written and checked with the automatic checks above.

A controller method that returns a promise needs `void` in front of the call in a test that ignores the result. Without it, lint reports `no-floating-promises`.

# Part 25 — The Admin Routes, Second Half

**What problem this solves:** four numbers do not show how the platform changes over time, and a table row does not show whether a student really takes part. A long subject list is also hard to use without a search.

No migration and no schema change.

## Step 107 — The Dashboard Graph Numbers

| Route | Success reply |
|---|---|
| `GET /admin/dashboard/trends?range=12m` | `range`, `bucket`, `totals`, `points`, `group_status`, `top_subjects` |

| `range` | Points |
|---|---|
| `1m` | 30 days |
| `3m` | 13 weeks |
| `12m` (default) | 12 calendar months |

All days, weeks, and months are counted in UTC, like the rest of the server. Any other word gives `400`. `group_status` and `top_subjects` (the 5 subjects with most groups) count all time.

| File | What it does |
|---|---|
| `src/admin/dashboard-range.ts` (+ spec) | Cuts a range into points |
| `src/admin/admin-trends.service.ts` (+ spec) | Counts students, groups, join requests, and sessions. It reads only dates and statuses |
| `src/admin/dto/dashboard-trends.dto.ts` | Allows only the three range words |

The reply of your own profile now also has `created_at` (`src/users/users.service.ts`), so the profile page can show the join date. A public profile does not have it.

## Step 108 — One Student for the Admin

| Route | Success reply |
|---|---|
| `GET /admin/users/:id` | Name, role, status, study details, join date, photo addresses, subjects, `stats`, `attendance_by_month` |
| `GET /admin/users/:id/groups` | A page of the person's groups with `meta`, newest joined first |

- `stats` holds `groups_now`, `groups_led`, `sessions_marked`, `sessions_attended`, `posts_shared`, and `files_shared`.
- Cancelled sessions and deleted groups, posts, and files are not counted.
- A suspended account is shown, with no photo addresses. An unknown or deleted id gives `404`.
- **Safety:** there is no email, no password hash, and no text of any post or chat.

| File | What it does |
|---|---|
| `src/admin/admin-student.service.ts` (+ spec) | The details, the counts, and the groups |
| `src/admin/admin.controller.ts`, `admin.module.ts` (CHANGED) | The two routes |

## Step 109 — Subject Search

`GET /admin/subjects?q=physics` looks in the name, the category, and the course code. Capital letters are ignored. The count in `meta` uses the same search. `q` can have up to 150 characters.

The query shape is `src/admin/dto/list-subjects.dto.ts`.

## Step 110 — Course Code Rules

| Rule | Status | Message |
|---|---|---|
| A course code has no small letter | `400` | `Use capital letters in the course code, for example CSC3215.` |
| A course code belongs to one subject only | `409` | `A subject with this course code already exists, for example CSC3240 is used by Operating Systems.` |

The code and the name in the second message come from the real row. An empty code is allowed on any number of subjects. Hidden subjects count too. Older rows with small letters stay until they are edited. The database has no rule for this, so the check is in `admin-lookups.service.ts`.

## Step 111 — Tests and Verify Part 25

Run from `backend/`:

```powershell
npm run test
```

The result was 681 tests in 72 suites, all passed. The new e2e tests were not written for this part, and the e2e run was not repeated.

# Part 26 — Reports, Moderation, and the Activity Log

**What problem this solves:** a study group platform is only useful when students feel safe in it. A student can now report a person or content, and the admin can act on it and see what was done.

No package, no migration, and no schema change. The `reports` and `admin_actions` tables already existed.

## Step 112 — The Moderation Decisions

| # | Question | Decision |
|---|---|---|
| 1 | What can be reported | Only things the student can see |
| 2 | Own things | Nobody can report themselves, their own content, or the admin |
| 3 | Repeat report | A second open report on the same thing is refused |
| 4 | Details | Up to 1000 characters. Required only for the reason `other` |
| 5 | Report limit | 10 per 10 minutes |
| 6 | Closing a report | Dismiss it, or resolve it with one action. Resolving also closes the other open reports on the same thing |
| 7 | Warning a user | No warn action. The reporter gets a `report_reviewed` notice (Step 136) |
| 8 | Flag | A private mark that only the admin sees |
| 9 | Removed group | Hidden. Pending requests are rejected and upcoming sessions are cancelled. It can be restored |
| 10 | Suspended leader | The longest-standing member takes over in active and closed groups. The suspended person stays a member. With nobody else, the group is archived |
| 11 | Seat of a suspended member | Kept |
| 12 | Delete an account | A soft delete. There is no restore. The email is freed for a new sign up (Step 136). Active memberships become `left` and pending requests are cancelled |
| 13 | Queue order | Filters by status (default `open`), type, and reason. Oldest first unless `sort=newest` |
| 14 | Log order | Filters by action and target type. Newest first |
| 15 | What the admin sees | The name of the reporter and only the reported item |

## Step 113 — The Report Route

`POST /reports` is for students only.

```json
{ "target_type": "post", "target_id": "7", "reason": "spam", "details": "optional" }
```

`target_type` is `user`, `group`, `message`, `post`, or `file`. `target_id` may be text or a number.

| What is reported | Who can report it |
|---|---|
| A user | Anyone, when the account is an active student |
| A group | Anyone, unless it is removed or deleted. An archived one only by its members |
| A message, post, or file | Only an active member of that group |

The reply is `201` with `id`, `target_type`, `target_id`, `reason`, `details`, `status`, and `created_at`.

| Status | Message |
|---|---|
| `400` | `You cannot report yourself or your own content` |
| `404` | `What you are reporting does not exist` |
| `409` | `You already reported this, and an admin has not answered yet` |

| File | What it does |
|---|---|
| `src/reports/reports.constants.ts` | Limits and messages |
| `src/reports/dto/create-report.dto.ts` | The input rules |
| `src/reports/reports.service.ts` (+ spec) | Checks that the target can be seen, then saves |
| `src/reports/reports.controller.ts`, `reports.module.ts` | The route and the module |
| `src/app.module.ts` (CHANGED) | Adds `ReportsModule` |

**Safety:** an unseen item and a missing item give the same `404`, so nobody can use this route to find out what exists.

## Step 114 — The Reports Queue

| Route | What it does |
|---|---|
| `GET /admin/reports` | A page of reports with `meta`. Query keys: `page`, `limit`, `status`, `target_type`, `reason`, `sort` |
| `GET /admin/reports/:id` | One report with the reporter and the reported item |
| `POST /admin/reports/:id/resolve` | `{ "action": "...", "note": "..." }` |
| `POST /admin/reports/:id/dismiss` | `{ "note": "..." }` |

| `action` | Allowed on | What happens |
|---|---|---|
| `none` | Every report | Only closes the report |
| `remove_content` | A message, post, or file | Soft deletes it |
| `suspend_user` | A user, message, post, or file | Suspends the person, or the writer of the content |
| `remove_group` | A group | Removes the group |

A `note` has 1 to 500 characters. The action and the closing of the reports happen in one transaction.

| Status | Message |
|---|---|
| `400` | `This action cannot be used on this kind of report` |
| `404` | `This report does not exist` |
| `409` | `This report is already closed` |

| File | What it does |
|---|---|
| `src/admin/admin-reports.service.ts` (+ spec) | The queue, resolve, and dismiss |
| `src/admin/admin-moderation.controller.ts` | All routes of Part 26 for the admin |
| `src/admin/dto/moderation.dto.ts` | The input rules and list filters |
| `src/admin/moderation.constants.ts` | Actions, limits, and messages |

## Step 115 — Suspend, Unsuspend, and Delete an Account

| Route | Body | Reply |
|---|---|---|
| `POST /admin/users/:id/suspend` | `{ "reason": "..." }` | `id`, `status` |
| `POST /admin/users/:id/unsuspend` | none | `id`, `status` |
| `DELETE /admin/users/:id` | `{ "reason": "..." }` | `id`, `deleted` |

- Suspending ends every saved login and closes the live chat connections.
- A group that the person leads passes on by the same rule as "the leader leaves". Unsuspending does not give it back.
- An admin account gives `403`, `An admin account cannot be suspended or deleted`.
- `409`: `This account is already suspended` or `This account is not suspended`.
- Restoring is refused with `409` while a group of this person is full. The message names the groups, and the account stays suspended. The check and the change run in one transaction (all steps succeed or none), so a group never goes over its size. The leader or the student must free a place first.

The rules are in `src/admin/moderation.service.ts` (+ spec). It uses `LeadershipService` from the groups code, so there is only one auto-promote rule.

## Step 116 — Remove, Restore, and Flag a Group

| Route | Body |
|---|---|
| `POST /admin/groups/:id/remove` | `{ "reason": "..." }` |
| `POST /admin/groups/:id/restore` | none |
| `POST /admin/groups/:id/flag` | `{ "reason": "..." }` |
| `POST /admin/groups/:id/unflag` | none |

- Removing saves the old status in the activity row. Restoring puts that status back. Without a saved status, the group comes back as `closed`.
- Restoring does not bring back cancelled sessions or rejected requests.
- When the leader of a restored active or closed group is no longer active, the next member takes over.
- Members get a `group_status_changed` notification on remove and on restore.
- `409`: `This group is already removed`, `This group is not removed`, `This group is already flagged`, or `This group is not flagged`.

## Step 117 — The Activity Log and the Live Cut Off

`GET /admin/actions` gives a page of rows with `meta`: `id`, `action`, `target_type`, `target_id`, `details`, `created_at`, and `admin` (`id`, `name`). Query keys: `page`, `limit`, `action`, `target_type`.

| File | What it does |
|---|---|
| `src/admin/admin-action-log.ts` | One helper that writes a row inside the transaction of the change |
| `src/admin/admin-activity.service.ts` (+ spec) | Reads the log, also the subject and level rows of Part 24 |
| `src/common/constants/admin-actions.ts` (CHANGED) | Adds `restored_group`, so there are eighteen actions |
| `src/chat/chat-rooms.service.ts` (CHANGED, + spec) | `disconnectUser()` and `closeGroupRoom()` |
| `src/admin/admin.module.ts` (CHANGED) | Adds the new controller and services |

The live effects run only after the transaction is saved. A failed change never cuts off a connection.

## Step 118 — Tests and Verify Part 26

`test/moderation.e2e-spec.ts` has 22 tests on the real test database: a student, a logged-out person, the admin, a suspended person, and a suspended leader.

Run from `backend/`:

```powershell
npx tsc --noEmit
```

```powershell
npm run lint
```

```powershell
npm run test
```

```powershell
npm run test:e2e
```

The final results for Parts 26 to 28 are in Step 122. Postman tests 170 to 214 are written but not run yet.

# Part 27 — Impact Numbers and the Retry Fix

**What problem this solves:** a count of users does not show whether the platform helps. These numbers show how fast a student gets into a group and whether groups keep meeting.

No migration and no schema change.

## Step 119 — The Impact Numbers

`GET /admin/impact` counts all time. Removed and deleted groups are left out.

| Key | Holds | How it is counted |
|---|---|---|
| `first_join` | `average_hours`, `students_counted` | From the first join request of a student to their first approval |
| `reply_rate` | `percent`, `replied`, `total` | Requests approved or rejected by a person, out of those plus the pending ones. Automatic rejections are left out |
| `repeat_groups` | `count`, `total_groups`, `percent` | Groups with 2 or more completed sessions |
| `reviews` | `average_rating`, `review_count` | All reviews |

A number with nothing to count is `null`.

## Step 120 — Review Averages for One Group

`GET /admin/groups/:id/reviews` gives `group_id`, `average_rating`, and `review_count`. The admin sees no comments. A removed group still answers. An unknown or deleted group gives `404`.

| File | What it does |
|---|---|
| `src/admin/admin-impact.service.ts` (+ spec) | The numbers |
| `src/admin/admin-impact.controller.ts` | The two routes |
| `src/reviews/rating-summary.ts` | Rounds an average to one decimal |

## Step 121 — Retry a Collision From a Raw Query

A race test, a handover and "the leader leaves" at the same moment, sometimes got `500`.

**The cause:** the group row lock is a raw query. A collision there arrives as `P2010`, not `P2034`, so it was not retried.

**The fix:** `isTransactionConflict()` in `src/common/database/run-serializable.ts` also accepts a `P2010` error whose cause is `TransactionWriteConflict`. After the last try, the error gets the code `P2034`, so the reply is `409`, `The server was busy. Please try again`. The spec has 3 new tests.

A collision can also show up only at commit time. That case is handled too. See Step 130 in `nestjs_setup_7_join_questions.md`.

Docs: https://www.prisma.io/docs/orm/prisma-client/queries/transactions

## Step 122 — Tests and Verify Part 27

Results on 28 December 2026, with Parts 26 to 28:

| Check | Result |
|---|---|
| `npx tsc --noEmit` | No errors |
| `npm run lint` | 0 warnings and 0 errors |
| `npm run test` | 719 tests in 78 suites, all passed |
| `npm run test:e2e` | 270 tests in 21 suites, all passed |

## Step 126 — Changes for the Admin Pages

Added while the pages were built (29 December 2026). No migration.

| Route | Change | Why |
|---|---|---|
| `GET /admin/reports` | `status=all` shows every status. Without `status`, only open reports | The page needs "All statuses" |
| `GET /admin/groups` | New `flagged` filter, `true` or `false` | To find flagged groups among many |
| `GET /admin/actions` | Each row has `target_name`, or `null` when nothing is found | The log is readable without ids |

`target_name` is a user name, a group, post, or file title, "Message by" and the writer, or a subject or level name. A report has none. The names are read with one query for each kind, and no message text or email is read.

| File | Change |
|---|---|
| `src/admin/dto/moderation.dto.ts`, `admin-reports.service.ts` (+ spec) | `status=all` |
| `src/admin/dto/list-groups.dto.ts`, `admin.service.ts` (+ spec) | The `flagged` filter |
| `src/admin/admin-activity.service.ts` (+ spec) | `target_name` |

**Checks that passed:** `npm run lint` and `npm run test` (722 tests in 78 suites). The e2e tests were not run again.

## Step 136 — Report Notices, Sorting, and Freed Emails

Added on 30 December 2026. No migration and no schema change.

**What problem this solves:** a student who reports a problem learns that it was looked at, so reporting feels worth doing.

| Part | Rule |
|---|---|
| When | A report moves from `open` to `resolved` or `dismissed`, in the same transaction |
| Who | Each reporter of a closed report. A suspended or deleted reporter gets nothing |
| Type | `report_reviewed` |
| Resolved | "Thanks for your report about ... Our team reviewed it and handled it." |
| Dismissed | "Thanks for your report about ... Our team reviewed it and found that no rule was broken." |
| The middle words | `a user`, `the group <title>`, or `a message`, `a post`, or `a file` with `in <title>` |
| Payload | `group_id` and `group_title` (both `null` for a user), `message`, and `related_id` (the report id) |

**Safety:** a notice never holds the admin note, the action, or the admin's name.

`GET /admin/reports?sort=newest` lists the newest first. `sort=oldest` is the default. Any other word gives `400`.

Deleting an account changes its email to `deleted-<id>@deleted.invalid`, so the real address is free again. Suspending is the way to keep a person out. An account deleted before this change can be freed by hand in DBeaver:

```sql
UPDATE users SET email = 'deleted-' || id || '@deleted.invalid' WHERE deleted_at IS NOT NULL AND email NOT LIKE '%@deleted.invalid';
```

| File | Change |
|---|---|
| `src/admin/report-notices.ts` (NEW) | Saves the notices |
| `src/admin/admin-reports.service.ts` (+ spec) | Calls it, and sorts |
| `src/admin/dto/moderation.dto.ts`, `moderation.constants.ts` | `sort` and the two sentences |
| `src/common/constants/notification-types.ts` | The new type |
| `src/admin/moderation.service.ts` (+ spec), `test/moderation.e2e-spec.ts` | The placeholder email and the tests |

**Checks that passed:** `npm run lint`, `npm run build`, `npm run test` (798 tests in 86 suites), and `npm run test:e2e` (329 tests in 26 suites).

## Step 139 — Search the Groups Table (1 January 2027)

**What problem this solves:** the admin finds one study group quickly, by its name, its topic, or its leader.

| Route | Success |
|---|---|
| `GET /admin/groups?q=graph` | `200`, only the groups that match, with `meta` |

| Rule | Detail |
|---|---|
| Where it looks | The title, the topic, or the leader's name. One match is enough. Capital letters are ignored |
| With filters | `status`, `subject_id`, and `flagged` must still match too |
| Empty box | `?q=` or only spaces means no search |
| Limit | 255 characters (`ADMIN_GROUP_SEARCH_MAX_LENGTH`). A longer text gives `400` |
| Safety | Prisma sends the text apart from the SQL, so it cannot run as code |

| File | Change |
|---|---|
| `src/admin/dto/list-groups.dto.ts` | The optional `q` field |
| `src/admin/admin.service.ts` (+ spec) | The `OR` search |
| `src/admin/admin.constants.ts` | The length limit |
| `test/admin.e2e-spec.ts` | One e2e test for the search |

**Checks that passed:** `npm run lint`, `npm run build`, `npm run test` (799 tests in 86 suites), and `npm run test:e2e` (330 tests in 26 suites).

## The Join Questions Route

Added with the join questions (29 December 2026). The full feature is in `nestjs_setup_7_join_questions.md`.

| Route | Success |
|---|---|
| `GET /admin/groups/:id/join-questions` | `200` with `id` and `question` for each one, in order |

It is view only. A removed group can be read. A deleted or unknown group gives `404`. The admin controller guard gives `401` when logged out and `403` for a student. `AdminModule` imports `JoinRequestsModule` to use `JoinQuestionsService`.

## Known Limits

| Limit | Plain-English explanation |
|---|---|
| No e2e tests for Part 25 | The new routes have unit tests only |
| A deleted account cannot come back | There is no restore route. The same email can make a new, empty account |
| No warning to a user | The admin can only suspend, delete, or remove content |
| The week is counted in UTC | In Bangladesh the new week starts on Sunday at 6 AM |

## Folder Structure (After the Admin Routes)

Only the new and changed files are shown.

```text
backend/
├── src/
│   ├── admin/
│   │   ├── admin.module.ts                (CHANGED)
│   │   ├── admin.controller.ts            (NEW, + spec)
│   │   ├── admin.service.ts               (NEW, + spec)
│   │   ├── admin-lookups.controller.ts    (NEW, + spec)
│   │   ├── admin-lookups.service.ts       (NEW, + spec)
│   │   ├── admin.constants.ts             (NEW)
│   │   ├── dashboard-week.ts              (NEW, + spec)
│   │   ├── dashboard-range.ts             (NEW, + spec)
│   │   ├── admin-trends.service.ts        (NEW, + spec)
│   │   ├── admin-student.service.ts       (NEW, + spec)
│   │   └── dto/                           (NEW: 8 DTO files, query-transforms.ts, 2 specs)
│   ├── admin/ (Parts 26 and 27)
│   │   ├── admin-action-log.ts            (NEW)
│   │   ├── admin-activity.service.ts      (NEW, + spec)
│   │   ├── admin-moderation.controller.ts (NEW)
│   │   ├── admin-reports.service.ts       (NEW, + spec)
│   │   ├── moderation.service.ts          (NEW, + spec)
│   │   ├── moderation.constants.ts        (NEW)
│   │   ├── admin-impact.service.ts        (NEW, + spec)
│   │   ├── admin-impact.controller.ts     (NEW)
│   │   └── dto/moderation.dto.ts          (NEW)
│   ├── reports/                           (NEW: constants, DTO, service, spec, controller, module)
│   └── auth/guards/roles.guard.ts         (CHANGED)
└── test/
    ├── admin.e2e-spec.ts                  (NEW)
    ├── admin-lookups.e2e-spec.ts          (NEW)
    └── moderation.e2e-spec.ts             (NEW)
```

## Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| `401` on an admin route | No login, or the 15-minute cookie ran out | Log in again |
| `403` for the admin account | The last login in this window was a student | Log in as the admin again |
| `409` on a new subject or level | The name exists, maybe on a hidden row | Show the hidden row again with `is_active` true |
| `429` on an admin route | More than 60 reads or 20 changes in a minute | Wait 60 seconds |
| `429` on `POST /reports` | More than 10 reports in 10 minutes | Wait 10 minutes |
| `403` when suspending or deleting | The target is an admin account | Pick a student account |

## Rules to Never Forget

- Put `@Roles(Role.admin)` on the whole admin controller, never on single routes only.
- Every new admin route needs a logged-out test (`401`) and a student test (`403`).
- Never send a raw user row. Use the select list.
- Never delete a subject or a level. Hide it.
- Every admin change writes its `admin_actions` row in the same transaction, with words from the fixed constants.
- Cut off live connections only after the transaction is saved.
- A leader who is suspended or deleted goes through `LeadershipService`. Never write a second promote rule.
