# StudyCircle — Backend Setup: NestJS 5, Admin

**What this file is for:** the admin-only routes: access rules, dashboard numbers, the users and groups tables, and subjects and levels.

**Last change (28 December 2026):** added Part 25 (dashboard graph numbers, the student routes, the subject search, and the course code rules).

## The Backend Setup Files

| File | Steps |
|---|---|
| `postgresql_setup.md` | 8, 28 |
| `prisma_setup.md` | 9 to 13, 15 |
| `nestjs_setup_1_foundation.md` | 1 to 7, 14, 16 to 27, 29 to 34 |
| `nestjs_setup_2_accounts.md` | 35 to 58 |
| `nestjs_setup_3_groups.md` | 59 to 85 |
| `nestjs_setup_4_chat_files.md` | 86 to 101 |
| `nestjs_setup_5_admin.md` (this file) | 102 to 111 |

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
| 5 | Sessions this week | Sunday to Saturday, Bangladesh time. Cancelled sessions and sessions of removed or deleted groups are left out |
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
| `src/admin/dashboard-week.ts` (+ spec) | Works out the start and end of the Bangladesh week (UTC+6, Sunday first) |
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

All days are Bangladesh days. Any other word gives `400`. `group_status` and `top_subjects` (the 5 subjects with most groups) count all time.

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

## Known Limits

| Limit | Plain-English explanation |
|---|---|
| No e2e tests for Part 25 | The new routes have unit tests only |
| Open reports stay at 0 | Students cannot send reports yet |
| Activity rows cannot be read in the app | The log page is a later item. Use DBeaver |
| The week is fixed to Bangladesh time | Another country would need a setting |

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
│   └── auth/guards/roles.guard.ts         (CHANGED)
└── test/
    ├── admin.e2e-spec.ts                  (NEW)
    └── admin-lookups.e2e-spec.ts          (NEW)
```

## Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| `401` on an admin route | No login, or the 15-minute cookie ran out | Log in again |
| `403` for the admin account | The last login in this window was a student | Log in as the admin again |
| `409` on a new subject or level | The name exists, maybe on a hidden row | Show the hidden row again with `is_active` true |
| `429` on an admin route | More than 60 reads or 20 changes in a minute | Wait 60 seconds |

## Rules to Never Forget

- Put `@Roles(Role.admin)` on the whole admin controller, never on single routes only.
- Every new admin route needs a logged-out test (`401`) and a student test (`403`).
- Never send a raw user row. Use the select list.
- Never delete a subject or a level. Hide it.
- Every admin change writes its `admin_actions` row in the same transaction, with words from the fixed constants.
