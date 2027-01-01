# StudyCircle — Backend Setup: NestJS 3, Groups

**What this file is for:** study groups, search, join requests, members, sessions, posts, and notifications.

**Last change (1 January 2027):** added Step 142 (member counts, the viewer's day, and the update retry). Before that (29 December 2026): added Step 136 (mark a notification as unread, delete it, and the student of a join request). Before that (29 December 2026), the table of setup files now lists `nestjs_setup_9_account_security.md` and Step 134. Before that (29 December 2026), the table of setup files now lists Step 126 of the admin file. Before that (28 December 2026), the retry helper of Step 63 now also retries a collision from a raw query, and the table of setup files lists the admin and reviews files. Before that (26 December 2026), this file was split out of the old single backend setup file, `nestjs_setup_v11.md`. No setup step, command, warning, or rule was rewritten. Commit notes were removed.

## The Backend Setup Files

| File | Steps |
|---|---|
| `postgresql_setup.md` | 8, 28 |
| `prisma_setup.md` | 9 to 13, 15, 140 |
| `nestjs_setup_1_foundation.md` | 1 to 7, 14, 16 to 27, 29 to 34, 141 |
| `nestjs_setup_2_accounts.md` | 35 to 58 |
| `nestjs_setup_3_groups.md` (this file) | 59 to 85, 136, 142 |
| `nestjs_setup_4_chat_files.md` | 86 to 101, 134, 137 |
| `nestjs_setup_5_admin.md` | 102 to 122, 126 |
| `nestjs_setup_6_reviews.md` | 123 to 125 |
| `nestjs_setup_9_account_security.md` | 131 to 133, 135, 138 |

A Step or Part named in the text may be in another file. Use the table above. The words "the rules at the end" mean the "Rules to Never Forget" lists at the end of these files (the Prisma version rule is in `prisma_setup.md`). The words "the tree above" or "the trees above" can mean a folder tree in an earlier file, starting with `nestjs_setup_1_foundation.md`. The tool versions are under "Prerequisites" in `nestjs_setup_1_foundation.md`.

## What Is in This File

- Part 12 — Create, View, and Edit Study Groups (ADDED)
- Step 59 — Add the Group Routes
- Step 60 — Remove the Old Lint Warnings
- Known Limits of the Group Routes
- Part 13 — Group Search (ADDED)
- Step 61 — Add the Group Search
- Known Limits of the Group Search
- Part 14 — Join Requests (ADDED)
- Step 62 — The Join Request Decisions
- Step 63 — The Shared Retry Helper
- Step 64 — The Notification Service
- Step 65 — The Constants and the Two Input Shapes
- Step 66 — The Join Requests Service
- Step 67 — The Controller, the Module, and the Wiring
- Step 68 — Tests and Verify Part 14
- Known Limits of the Join Requests
- Part 15 — Leaving, Removing, Handing Over, and the Auto-Promote (ADDED)
- Step 69 — The Member Route Decisions
- Step 70 — The Leadership Service
- Step 71 — The Group Members Service, the DTO, and the Messages
- Step 72 — The Controller and the Wiring
- Step 73 — Tests and Verify Part 15
- Known Limits of the Member Routes
- Part 16 — Study Sessions, Attendance, and the "My Groups" List (ADDED)
- Step 74 — The Session Decisions
- Step 75 — The Constants and the Input Shapes
- Step 76 — The Sessions Service
- Step 77 — The Controller, the Notifications, and the Wiring
- Step 78 — Tests and Verify Part 16
- Known Limits of the Sessions
- Part 17 — Group Posts and the "Members Can Post" Setting (ADDED)
- Step 79 — The Post Decisions
- Step 80 — The Constants and the Input Shapes
- Step 81 — The Posts Service, the Controller, and the Wiring
- Step 82 — Tests and Verify Part 17
- Known Limits of the Posts
- Part 18 — The Notification Bell (ADDED)
- Step 83 — The Bell Decisions
- Step 84 — The Read Methods and the Controller
- Step 85 — Tests and Verify Part 18
- Known Limits of the Bell
- Final Folder Structure (After Group Routes) (ADDED)
- Final Folder Structure (After Group Search) (ADDED)
- Final Folder Structure (After Join Requests) (ADDED)
- Final Folder Structure (After Member Routes) (ADDED)
- Final Folder Structure (After Sessions and My Groups) (ADDED)
- Final Folder Structure (After Group Posts) (ADDED)
- Final Folder Structure (After the Notification Bell) (ADDED)
- Troubleshooting
- Quick Cheat Sheet
- Rules to Never Forget

---

# Part 12 — Create, View, and Edit Study Groups (ADDED)

**What problem this solves:** this is the heart of StudyCircle. Without it, students fall back to messy social media posts that have no clear subject, no size, and no owner. Now a student can create a proper study group with a subject, a level, an exam date, a mode, and a size. Every group has exactly one leader from the first moment, only that leader can change the details, and other students see a clean group page with the seats that are still free.

> **Status (22 November 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 errors (the 19 old `unbound-method` warnings were still there, and none was in a `groups` file. Step 60 removed them the same day). `npm test` passes 185 tests in 21 suites (it was 171 in 19). `npm run test:e2e` passes 62 tests in 6 suites (it was 48 in 5), and the output names `studycircle_test`. `npm run start:dev` shows the three new `Mapped {/api/v1/groups...}` lines.

**Part 12 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.module.ts`, `app.setup.ts`, `package.json`, or `package-lock.json`.** No new packages were installed. `app.module.ts` already imported `GroupsModule`.

## Step 59 — Add the Group Routes

**The decisions:**

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Who may create a group? | Any active student. The creator becomes the leader. | The admin moderates groups and does not lead them. |
| 2 | Group size | `max_size` is a whole number from **2 to 30**, counting the leader | The example range in the schema file. 2 means the leader plus one partner. |
| 3 | Exam date | Optional. When it is sent, it must be **today or later** (by the server clock, UTC). | Search hides groups with a past exam date, so a new group with a past date would be invisible at once. |
| 4 | Location | Required for `in_person`, optional for `online` | The rule from the schema file. |
| 5 | What can the leader edit? | Every create field, with the same checks | One set of rules for both forms. |
| 6 | Size below the member count | Refused with `409` | A group must never hold more people than its size. |
| 7 | Who sees a group page? | Any logged-in user sees `active` and `closed` groups. Active members also see `archived` ones. `removed` and deleted groups give `404` to everyone. | Students must see a group before asking to join. Hidden groups give the same reply as a missing one. |
| 8 | Close or reopen a group | Not in this step | It comes with leaving, archiving, and the admin work. |

**Small defaults:** `title` up to 150 characters (required), `topic` up to 255 (optional), `description` up to 2000 (required, because the column has no size), `location` up to 255. The subject is required and the level is optional, and both must be active. Creating a group is limited to 10 calls per minute per address.

**The files:**

| File | What it does |
|---|---|
| `src/groups/groups.constants.ts` (NEW) | The text limits, the size range, and six messages. Two other messages (`This subject does not exist`, `Send at least one field to change`) are imported from `users.constants.ts`, never typed again. |
| `src/groups/dto/create-group.dto.ts` (NEW) | The `POST` body. It does **not** list `leader_id`, `status`, `is_flagged`, or `institution_id`, so the validation pipe refuses them with `400`. The exam date must match `YYYY-MM-DD` and be a real day (`@IsISO8601({ strict: true })` refuses `2026-02-30`). |
| `src/groups/dto/update-group.dto.ts` (NEW) | The `PATCH` body. Every field is optional. `title`, `subject_id`, `description`, `mode`, `max_size`, and `members_can_post` use `@ValidateIf`, so they may be missing but never `null`. `level_id`, `topic`, `exam_date`, and `location` may be cleared with `null`. |
| `src/groups/groups.service.ts` (NEW) | `createGroup`, `getGroup`, and `updateGroup`, the safe select list, the reply shape, and the rule checks. |
| `src/groups/groups.controller.ts` (NEW, + spec) | Three thin routes. `@Throttle()` lowers the create limit to 10 per minute. |
| `src/groups/groups.module.ts` (CHANGED) | Lists the controller and the service. |
| `src/groups/dto/groups-dto.spec.ts` (NEW) | 11 tests for both DTOs. |
| `test/groups.e2e-spec.ts` (NEW) | 14 e2e tests. |

**How create works:**
1. The service checks the location rule and the exam date first, before any database work.
2. Then one transaction checks that the subject and the level are active, creates the group row with `leader_id` taken from the login cookie, and creates the leader's `group_members` row (`role = leader`, `status = active`).
3. If any step fails, nothing is saved. The rule "every group has exactly one active leader" is true from the first moment.

**How edit works:** one transaction at the **Serializable** level.
1. The group is read again. A removed or deleted group gives `404`.
2. The leader is read from the database (`groups.leader_id`), never from the request. A stranger to an archived group gets `404`. Everyone else who is not the leader gets `403`.
3. The location rule uses the new value of each field, or the old value when the field was not sent. So switching to `in_person` without a location, or clearing the location of an in-person group, gives `400`.
4. The subject, the level, and the exam date are checked **only when they change**. A leader who resends an old exam date that is now in the past, or a subject the admin hid later, is not refused.
5. A new `max_size` is compared with the active member count (the leader counts too). Smaller gives `409`.
6. Serializable makes later join approvals and size changes act as if they ran one after the other, so the group can never go over its size. A collision gives `P2034`, which the filter answers with `409`.

**The reply shape (the group page):**

| Key | Meaning |
|---|---|
| `id`, `title`, `topic`, `description`, `mode`, `location`, `max_size`, `status`, `members_can_post`, `created_at` | The group's own fields |
| `exam_date` | Plain day text like `"2099-12-15"`, or `null`. It is sent as text, so no time zone can move the day. |
| `subject`, `level`, `leader` | Each as `{ id, name }`. `level` can be `null`. The leader's email is never sent. |
| `member_count` | The active members, counting the leader. Worked out with Prisma's `_count`, never stored. |
| `seats_left` | `max_size` minus `member_count`, never below 0 |
| `my_role` | The viewer's own role: `leader`, `member`, or `null`. The frontend uses it to show an "Edit" or a "Join" button. |

`is_flagged`, `institution_id`, and `deleted_at` are never sent.

**The routes** (all start with `/api/v1`, all need a login):

| Route | Success reply | Errors |
|---|---|---|
| `POST /groups` | `201`, the new group page with `my_role: "leader"` | `400` (bad field, extra field, past exam date, in-person without location), `401`, `404` (hidden or unknown subject or level), `429` (more than 10 per minute) |
| `GET /groups/:id` | `200`, the group page | `401`, `404` (unknown, a word, removed, deleted, or archived for a non-member) |
| `PATCH /groups/:id` | `200`, the new group page | `400` (bad field, empty body, past exam date, location rule), `401`, `403` (not the leader), `404`, `409` (size below the member count) |

**The tests:**

| File | Tests | What is proved |
|---|---|---|
| `src/groups/dto/groups-dto.spec.ts` (NEW) | 11 | A minimal valid body passes. Every missing required field is named. The title is trimmed, and a title of only spaces is refused. Sizes 2 and 30 pass, 1 and 31 fail. Only `online` and `in_person` pass. Only a real `YYYY-MM-DD` date passes. A subject id sent as text fails. In the edit DTO, `{}` passes the field checks, six fields refuse `null`, four fields accept `null`, and the size limits match. |
| `src/groups/groups.controller.spec.ts` (NEW) | 3 | Each route passes the logged-in person's id (never a body value), the group id, and the body to the service. |
| `test/groups.e2e-spec.ts` (NEW) | 14 | All three routes give `401` without a cookie. Create saves the group and exactly one leader row, with exactly the 17 safe keys. `leader_id`, `status`, and `is_flagged` in the body are refused and nothing is saved. The location and past-date rules give `400`. A hidden subject or level gives `404` and leaves no half-made rows. Another student sees the page with `my_role: null` and no email. Unknown, word, removed, and deleted ids give the same `404`. An archived group opens for its leader and gives `404` to others. The leader can edit, and the row really changes. An empty body gives `400`. A member and a stranger get `403` and nothing changes. A size below 3 active members gives `409`, and exactly 3 leaves `seats_left: 0`. The location rule holds when only the mode or only the location changes. An unchanged past exam date is accepted, and a new past date is refused. |

The service has no unit test of its own for create, view, and edit. Its real work is the transaction, the member count, and the hidden-group rules, and these are proved best against the real test database. (Part 13 adds `groups.service.spec.ts`, but only for the search.)

**Verify Step 59.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Lint | `npm run lint` | 0 warnings and 0 errors (since Step 60) |
| Unit tests | `npm test` | 185 tests pass in 21 suites |
| E2E tests | `npm run test:e2e` | 62 tests pass in 6 suites, and the output names `studycircle_test` |
| Real server | `npm run start:dev` | The three `Mapped {/api/v1/groups...}` lines appear |
| Postman (round 3) | Tests 30 to 39 in `postman_manual_api_tests_1_to_100.md` | All pass. The screenshots are saved in `screenshots/postman_manual_api_testing/` |

**Postman round 3 (22 November 2026).** Run as the seed students Anika Rahman (`student01`, id 2, the leader) and Rafi Sarker (`student02`, id 3). It created group 26 in the development database. Create gave `201` with `my_role: "leader"`, the three bad creates gave `400`, Rafi saw the group with `my_role: null` and no email, an unknown id gave `404`, Rafi's edit gave `403`, Anika's edit trimmed the title and set the size to 8 (`seats_left: 7`), an empty edit gave `400`, and DBeaver showed exactly one `group_members` row for group 26, with `role = leader`. The `409` size case needs more members, so it is covered only by the e2e test until join requests exist (week 5).

**DBeaver note:** DBeaver may show a `timestamptz` value with the UTC clock time and a `+06` label (for example `19:56:21 +06`). The stored value is right. The API shows the same moment as `19:56:21Z`, which is 01:56 in Dhaka.

## Step 60 — Remove the Old Lint Warnings

**What problem this solves:** `npm run lint` showed 19 warnings on every run. Old warnings that nobody fixes teach people to ignore the lint output, so a real new warning could be missed. Now the lint output is clean, and any new warning stands out at once.

**Where they came from.** The rule `typescript(unbound-method)` warns when a class method is passed around on its own (for example `DemoController.prototype.closed`), because a method that uses `this` breaks when it is called without its object. In `jwt-auth.guard.spec.ts` and `roles.guard.spec.ts`, the tests pass the methods of a small `DemoController` to a fake context, only so the guard can read the `@Public()` or `@Roles()` mark on them. The methods are never called, so the risk could not happen, but the rule cannot know that.

**The fix.** Each demo method now says `this: void`, for example `closed(this: void): void {}`. That tells TypeScript and the lint rule that the method never uses `this`, so passing it around on its own is safe. Only the demo classes changed. Every test is the same. Docs: https://www.typescriptlang.org/docs/handbook/2/functions.html#declaring-this-in-a-function

**Verify Step 60.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Lint | `npm run lint` | `Found 0 warnings and 0 errors.` |
| Types | `npx tsc --noEmit` | Prints nothing |
| Unit tests | `npm test` | 185 tests pass in 21 suites (no change) |

## Known Limits of the Group Routes

| Limit | Plain-English explanation |
|---|---|
| Removing a group is not built | `removed` is set only by the admin, which comes in week 9. |
| A closed group can still be edited by its leader | An archived group is refused since Part 23. A closed group can be reopened, so its details stay editable. |
| "Today" is the viewer's own day | The frontend sends it as `today` (Step 142). Without it, the server uses its UTC date. |
| The leader's name is shown to every logged-in user | Only the name and id, the same as a public profile. The email is never sent. |
| The admin cannot open a removed group yet | Admin views come in week 9. |
| Members come in only through approved join requests | Part 14 added approve, and Part 15 added leaving, removing, handing over, and the auto-promote. Some e2e tests still add members straight in the test database. |

---

# Part 13 — Group Search (ADDED)

**What problem this solves:** this is the core promise of StudyCircle. A student who needs a study partner should not scroll through social media posts. Now a student can search the open groups by subject, level, exam window, mode, and place, sort them by the nearest exam or the newest, and page through the results. Groups whose exam has passed, and closed or hidden groups, never show up. When nothing matches, the reply is an empty list, so the frontend can show a "Create your own group" button instead of a dead end.

> **Status (22 November 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors. `npm test` passes 214 tests in 22 suites (it was 185 in 21). `npm run test:e2e` passes 67 tests in 6 suites (it was 62 in 6), and the output names `studycircle_test`. `npm run start:dev` shows the new `Mapped {/api/v1/groups, GET}` line. Postman round 4 (tests 40 to 48) passed.

**Part 13 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.module.ts`, `app.setup.ts`, the validation pipe, `package.json`, or `package-lock.json`.** No new packages were installed. No new index was added.

## Step 61 — Add the Group Search

**The decisions:**

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route path | `GET /api/v1/groups` | Plural nouns (API shape, Section 5). It does not clash with `GET /groups/:id`, which needs an id after it. |
| 2 | Which groups appear? | Only `active` groups that are not deleted. `closed`, `archived`, and `removed` are hidden. | The fixed values file (A4) says only `active` is shown in search. A closed group can still be opened by its id. |
| 3 | Full groups | Shown, with `seats_left: 0` | A student can still see that the group exists. Sending a join request to a full group is refused with `409` (Part 14). |
| 4 | Exam date filter | A range: `exam_from` and `exam_to`, either one or both, as `YYYY-MM-DD`. The same day in both means "exactly this day". A first day after the last day gives `400`. | One shape covers "before", "after", "between", and "on". |
| 5 | Location filter | "Contains", ignoring upper and lower case | Places are typed freely, for example "Dhaka University" and "dhaka". |
| 6 | No exam date in "exam soonest" | Goes last | A skill group has no deadline, so it is the least urgent. |
| 7 | Tie-break | The group `id` (ascending for `exam_soonest`, descending for `newest`) | Two groups with the same date always come in the same order, so pages never repeat or skip a group. |
| 8 | Hidden subjects or levels | Not checked | A group keeps showing if its subject is hidden later, the same as on the group page. |
| 9 | Days to exam | Not sent. The frontend works it out from `exam_date` with the student's own local day. | The server's UTC day can be one day behind Bangladesh late at night. Seats left is sent, because it needs the member count. |

**The files:**

| File | What it does |
|---|---|
| `src/common/pagination/pagination-query.dto.ts` (NEW) | The shared `PaginationQueryDto`: `page` and `limit` with `@IsOptional()` only, typed `unknown`. Every list route's query DTO extends it. A bad value is fixed later by `getPaginationParams()`, never refused (API shape, Section 4). |
| `src/groups/dto/search-groups.dto.ts` (NEW) | `SearchGroupsDto extends PaginationQueryDto`. It lists `q`, `subject_id`, `level_id`, `mode`, `location`, `exam_from`, `exam_to`, and `sort`. Any other key gives `400`. |
| `src/groups/groups.constants.ts` (CHANGED) | One new message: `The first exam day cannot be after the last exam day`. |
| `src/groups/groups.service.ts` (CHANGED) | `GROUP_CARD_SELECT`, the `GroupCard` reply shape, `toGroupCard()`, and `searchGroups()`. |
| `src/groups/groups.controller.ts` (CHANGED) | `GET /groups` with `@Query() dto: SearchGroupsDto`. It passes no person id, because the search shows the same groups to every logged-in student. |
| `src/groups/groups.service.spec.ts` (NEW) | 17 unit tests for the search. |
| `src/groups/groups.controller.spec.ts` (CHANGED) | 1 new test (4 in total). |
| `src/groups/dto/groups-dto.spec.ts` (CHANGED) | 11 new tests for `SearchGroupsDto` (22 in total). |
| `test/groups.e2e-spec.ts` (CHANGED) | 5 new search tests, and the "no cookie" test now covers 4 routes (19 in total). |

**How the query values are read.** Every value in the address arrives as text, and the validation pipe has no automatic number conversion. So `SearchGroupsDto` cleans each value with `@Transform()` before the checks run:

| Value | Cleaning | Result |
|---|---|---|
| `subject_id`, `level_id` | Plain digits (up to 10) become a number. Anything else stays as it is. | `"5"` becomes `5`. A word, `5.5`, `-1`, `0`, a number above `MAX_INT_ID`, or a repeated key gives `400` with the field named. |
| `q`, `location` | `trimToNull`: outer spaces removed, empty text becomes `null` | An empty box means "no filter". Longer than 100 (`q`) or 255 (`location`) characters gives `400`. |
| `mode`, `exam_from`, `exam_to`, `sort` | `""` becomes "missing" | `?mode=` means "no filter". `mode` must be `online` or `in_person`. The dates must be real `YYYY-MM-DD` days. `sort` must be `newest` or `exam_soonest`. |

A JSON body is different: there, `"5"` written as text is still refused (`CreateGroupDto`). Only the query cleans text into numbers.

**How the search works:**
1. `getPaginationParams()` cleans `page` and `limit`.
2. A first exam day after the last one gives `400` before any database work.
3. The filter always holds `deletedAt: null`, `status: active`, and "no exam date, or an exam date on or after today (UTC)". The past-exam rule lives inside the query, so no timed job is needed.
4. Each filter that was sent is added. `q` looks in the title or the topic, and `q` and `location` use `contains` with `mode: insensitive`. A filter that is missing is `undefined`, and Prisma skips it.
5. The sort is `[createdAt desc, id desc]` for `newest` (the default), or `[examDate asc with nulls last, id asc]` for `exam_soonest`.
6. The total count and the page of rows are read with `Promise.all`, with the same filter.
7. Each row becomes a card, and `paginated()` wraps the page with its `meta` block.

**Why the search reads outside a transaction.** The first version read the count and the page in one transaction, so both reads would see the same moment. The e2e run then printed `DeprecationWarning: Calling client.query() when the client is already executing a query`. A trace (`$env:NODE_OPTIONS="--trace-deprecation"`) showed the cause inside Prisma itself: Prisma 7 splits one query that asks for linked data (here `subject`, `level`, `leader`, and the member `_count`) into several small SQL queries and starts them together. Inside a transaction, all of them must share one connection, so the `pg` driver warns, and `pg` 9 will refuse it. `GET /groups/:id` never had the warning, because it reads the same linked data outside a transaction. So the search reads outside a transaction too. The cost: if a group is created in the split second between the two reads, `total` can be off by one for that one reply. The next search is right again. Docs: https://www.prisma.io/docs/orm/prisma-client/queries/transactions

**The reply (one group card):**

| Key | Meaning |
|---|---|
| `id`, `title`, `topic`, `mode`, `location`, `max_size`, `created_at` | The group's own fields |
| `exam_date` | Plain day text like `"2026-12-20"`, or `null` |
| `subject`, `level`, `leader` | Each as `{ id, name }`. `level` can be `null`. No email. |
| `member_count`, `seats_left` | The active members (the leader counts), and the free seats, never below 0 |

A card holds the `description` (added on 24 December 2026), so a student can tell apart groups with the same subject and topic. It has no `status` (always `active` here), no `my_role`, and no `is_flagged`. The list reply is `{ "data": [cards], "meta": { "page", "limit", "total", "total_pages" } }`. No match gives `{ "data": [], "meta": { ..., "total": 0, "total_pages": 0 } }`, which is not an error.

**The route** (starts with `/api/v1`, needs a login, default limit 100 per minute):

| Route | Success reply | Errors |
|---|---|---|
| `GET /groups` | `200`, a page of group cards with `meta` | `400` (bad filter, unknown key, first exam day after the last), `401` |

**The tests:**

| File | Tests | What is proved |
|---|---|---|
| `src/groups/dto/groups-dto.spec.ts` (CHANGED) | 11 new | An empty query passes. `"5"` becomes `5` for both id filters. A word, a decimal, a negative number, `0`, a number too big, and a repeated key are refused. Empty values mean "no filter". The search text is trimmed and limited to 100 characters. Only the two modes, real exam days, and the two sorts pass. `page` and `limit` are never refused. |
| `src/groups/groups.service.spec.ts` (NEW) | 17 | The exact filter (active, not deleted, no past exam) for the count and the page. Both sorts with the tie-break. The default page, a later page, and a fixed bad page and limit. Each filter. A bad exam range is refused without asking the database. The cards, `seats_left` never below 0, `null` exam dates, the empty page, and the safe card fields (no description, the leader with no email, only active members counted). The fake database has no `$transaction`, so a test fails if the search ever starts one again. |
| `src/groups/groups.controller.spec.ts` (CHANGED) | 1 new | The whole query reaches the service as one object, with no person id. |
| `test/groups.e2e-spec.ts` (CHANGED) | 5 new | Only the active, live groups with no past exam appear (closed, archived, removed, deleted, and past-exam groups are hidden), as cards with exactly the 13 safe keys, a full group with `seats_left: 0`, and no email. Each filter narrows the list, including text that ignores case and empty values. Newest first, nearest exam first (no exam date last), the id tie-break, three pages that hold every group exactly once, and a page past the end. No match gives an empty list. A bad exam range, a word as an id, and an unknown key give `400`. |

The e2e search tests make their groups straight in the test database with a small `seedGroup()` helper, because the create route refuses a past exam date and a closed status on purpose, and the sort tests need fixed creation times.

**Verify Step 61.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Lint | `npm run lint` | `Found 0 warnings and 0 errors.` |
| Unit tests | `npm test` | 214 tests pass in 22 suites |
| E2E tests | `npm run test:e2e` | 67 tests pass in 6 suites, the output names `studycircle_test`, and no `DeprecationWarning` line appears |
| Real server | `npm run start:dev` | The `Mapped {/api/v1/groups, GET}` line appears |
| Postman (round 4) | Tests 40 to 48 in `postman_manual_api_tests_1_to_100.md` | All pass. The screenshots are saved in `screenshots/postman_manual_api_testing/` |

**Postman round 4 (22 November 2026).** Run as the seed student Anika Rahman (`student01`). No data was changed. With the seed data and group 26, the search showed 13 groups on 2 pages, group 26 first. `subject_id=2` gave 3 Algorithms groups. `sort=exam_soonest&limit=20` gave the nearest exam first and the 3 groups with no exam date last. `q=quantum` gave an empty list. A bad exam range, `subject_id=abc`, and `status=removed` gave `400`, and a search after logout gave `401`. These numbers change as exam dates pass, because past-exam groups drop out of the search.

## Known Limits of the Group Search

| Limit | Plain-English explanation |
|---|---|
| `total` can be off by one for a moment | The count and the page are two reads outside a transaction (see "Why the search reads outside a transaction"). A group created between them can change `total` for that one reply. |
| No search index | `contains` with `insensitive` scans the rows. That is fine for a few hundred groups. Add a PostgreSQL text index (for example `pg_trgm`) if the table grows large. |
| `%` and `_` in the search text act as wildcards | They are passed to PostgreSQL as part of a `LIKE` pattern. The value is still sent separately from the SQL, so it is safe. At worst, the search matches more groups. |
| No filter for "only groups with free seats" | Full groups are shown on purpose. Add a filter later if students ask for it. |
| "Today" means the server's UTC date | The search takes `today` from the viewer (Step 142). Without it, the UTC date is used. |
| No match score | Sorting by how many filters match is a Stretch item in the plan. |

---

# Part 14 — Join Requests (ADDED)

**What problem this solves:** a student who finds a group must be able to ask to join, and the leader must be able to say yes or no, and say why. Without this, students go back to chat messages where nobody tracks who asked, and a group can grow bigger than planned. Now every join goes through one request. The leader decides. A rejected student gets a reason. The group can never go over its size, even when two approvals arrive at the same moment.

> **Status (22 November 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors. `npm test` passes 267 tests in 27 suites (it was 214 in 22). `npm run test:e2e` passes 85 tests in 7 suites (it was 67 in 6), and the output names `studycircle_test`. Postman round 5 (tests 49 to 60) was run, with DBeaver rows for the success and the rollback of the approve transaction.

**Part 14 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.setup.ts`, `package.json`, or `package-lock.json`.** No new packages were installed. The only existing file that changed is `app.module.ts`, which now imports `JoinRequestsModule`. The new module and the notifications module are new folders in `src/`.

## Step 62 — The Join Request Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route paths | Six routes, listed in Step 67 | Routes that start from a group or from "me" show whose requests they are. The action routes only need the request's own number, because each request belongs to one group. |
| 2 | Notifications | Build a small `NotificationsService` now. It only saves one row in `notifications`, inside the same transaction as the action. The bell list and "mark as read" stay in week 8. | The plan asks for the notification service early. A row saved inside the transaction is never lost, and never exists for an action that failed. |
| 3 | Text limits | The student's message is optional, trimmed, up to 500 characters. The reject reason is required, trimmed, 3 to 500 characters. | Both columns are `varchar(500)`. The 3-character minimum blocks an empty answer like "." or "no". |
| 4 | A full group | Sending a request to a full group gives `409`. Approve checks the count again inside its transaction. A request that was pending before the group filled stays pending, and the leader can still reject it. | A request that can never be approved only makes the student wait. A waitlist is in the "Later" list. |
| 5 | Who can send | Any logged-in student, for an `active`, not deleted group. An active member (the leader too) gets `409`. A closed, archived, removed, deleted, or unknown group gives `404`. A person who left or was removed may ask again. | The same `404` for every hidden group follows the API shape rules. Asking again was decided on 13 November. |
| 6 | What a student sees | `id`, `group_id`, `group_title`, `status`, `message`, `review_note` (only when rejected), `reviewed_at`, `created_at`. Never `reviewed_by`. | The student already knows the leader from the group page. |
| 7 | Permissions | A non-member gets `404`. A member who is not the leader gets `403` with the same message as `PATCH /groups/:id`. Cancelling someone else's request gives `404`. A request that is no longer pending gives `409`. | Private group data is never confirmed to strangers. A member may see the group, so `403` is honest. |
| 8 | Status words | Imported from the generated Prisma client. The three notification types are imported from `src/common/constants`. | One spelling everywhere, so a typo fails while the code is checked. |
| 9 | A person who rejoins | Approve reuses the old `group_members` row: `active`, role `member`, `joined_at` set to now, `left_at` and `removed_by` cleared. | Fixed values file, A6, rule 1: one row per person per group. A new `joined_at` puts the person at the back of the line for auto-promote. |
| 10 | A second pending request | The code does not check first. The insert goes to the database, the partial unique index refuses it with `P2002`, and the service turns that into `409` with an exact message. | Two clicks at the same moment can both pass a code check. Only the database rule is safe. It also lets a real request break the index. |
| 11 | Retry | One shared helper, `runSerializable`, tries up to 3 times after a collision (`P2034`), then the shared filter answers `409`. | Part B (handover and leave) reuses it. |
| 12 | Rate limit | Sending: 10 per minute. The other routes use the default of 100. | The same as group create. Only the leader can call approve and reject, so they need no tighter limit. |
| 13 | The course screenshot | A success and a rollback of the approve transaction, each with the database rows in DBeaver. An e2e test also sends two approvals for the last seat at the same moment. | The rollback is a full group. The race test proves the group never goes over its size. |

**Small choices made while writing the code:**

1. Approve and reject answer a stranger with `404` and the request message (`This join request does not exist`), not the group message, because these routes use the request's number.
2. The leader's list shows the student's `id`, `name`, `department`, and `academic_year` only, the same safe fields as a public profile. It never shows an email.
3. The leader's list and approve hide a suspended or deleted student, the same way public views do (API shape rules, Section 7).
4. Approve on a group that is not `active` (for example closed) gives `409` with the message `This group is not open` (Part 23), because no new person may come in.
5. The leader check runs before the "already answered" check, so a stranger can never learn the status of a request.

## Step 63 — The Shared Retry Helper

**The problem:** the leader may approve two students at the same moment (two tabs, or two fast clicks) when only one seat is left. Both approvals count "1 seat left" and both add a member. The group goes over its size. This kind of bug is called a **race condition**. The exact form here is **write skew**: each transaction reads the same number, makes a decision that is right on its own, and saves its change. Together the two changes break the rule.

**The fix:** the **Serializable** isolation level. It makes PostgreSQL act as if transactions ran one after the other. When two of them touch the same data, PostgreSQL lets one finish and cancels the other (a serialization failure). Prisma shows this as error `P2034`. The cancelled one is run again from the start, and on the second run it reads fresh numbers. This is called optimistic concurrency control: nothing is locked first, the database checks at the end, and the work is repeated when there was a clash. The other way, pessimistic locking (`SELECT ... FOR UPDATE`), needs raw SQL, which the project avoids.

Docs: https://www.postgresql.org/docs/current/transaction-iso.html and https://www.prisma.io/docs/orm/prisma-client/queries/transactions

| File | What it does |
|---|---|
| `src/common/database/run-serializable.ts` (NEW) | `runSerializable(prisma, work)` runs `work` inside a `$transaction` at the Serializable level. On `P2034` it waits a short, growing, slightly random time and runs the whole work again, up to 3 tries in total (`SERIALIZABLE_MAX_ATTEMPTS`). Any other error goes straight to the caller. After the last try, the `P2034` error goes to the caller too, and the shared filter answers `409`, `The server was busy. Please try again`. `isTransactionConflict()` checks the error's name and code, the same way the shared filter does, so a fake error works in a test. **Changed on 28 December 2026:** a collision from a raw query (the group row lock) is retried too. See Step 121 in `nestjs_setup_5_admin.md`. |
| `src/common/database/run-serializable.spec.ts` (NEW) | 9 tests with a fake connection: one try at the Serializable level, one retry then success, giving up after 3 tries, no retry after a normal error, no retry after another Prisma error, a custom maximum, and the check function on its own. |

Three more tests were added on 28 December 2026, so the file now has 12.

**Why the whole work runs again:** every count and check inside it reads fresh data on each try. A second try never reuses a number from the first try, so the group can never go over its size.

**Where it is used:** approve and reject (Step 66). `updateGroup` in the groups service uses it too (Step 142). Part 15 uses the helper for leave, remove, and handover, and adds a row lock (`SELECT ... FOR UPDATE`) in one small raw query, because the schema asks for it (Section 3, safety rule 2). The lock and the Serializable level work together there (Step 70).

## Step 64 — The Notification Service

| File | What it does |
|---|---|
| `src/notifications/notifications.service.ts` (NEW) | `create(input, client)` saves one row in `notifications`. `client` is the transaction of the caller, so the row is saved together with the action and rolls back with it. Without a client, the normal connection is used. The payload is copied key by key (`group_id`, `group_title`, `message`, `related_id`), so no extra key can reach the column. `read_at` stays empty. |
| `src/notifications/notifications.module.ts` (NEW) | Provides and exports the service. It has no routes yet. The bell list and "mark as read" come in week 8. |
| `src/notifications/notifications.service.spec.ts` (NEW) | 3 tests: the row goes through the normal connection when there is no transaction, it goes through the given transaction and never through the normal connection, and an extra payload key is never saved. |

The notification types and the payload shape already existed in `src/common/constants/notification-types.ts`. Part 14 uses three types: `join_request_received` (to the leader), `join_request_approved` and `join_request_rejected` (to the student). The reject message includes the leader's reason. Email can plug in here later without changing the features that call the service (the plan, Section 8, rule 6).

## Step 65 — The Constants and the Two Input Shapes

| File | What it does |
|---|---|
| `src/join-requests/join-requests.constants.ts` (NEW) | The limits (`JOIN_REQUEST_MESSAGE_MAX_LENGTH` 500, `REJECT_REASON_MIN_LENGTH` 3, `REJECT_REASON_MAX_LENGTH` 500) and five messages, each written once. |
| `src/join-requests/dto/send-join-request.dto.ts` (NEW) | The `POST /groups/:id/join-requests` body. Only `message`, optional. `trimToNull` turns `""` or spaces into `null`. It does not list `group_id`, `user_id`, or `status`, so the validation pipe refuses them with `400`. |
| `src/join-requests/dto/reject-join-request.dto.ts` (NEW) | The `POST /join-requests/:id/reject` body. Only `reason`, required. `trimText` removes the outer spaces first, so `"  no  "` counts as 2 characters and is refused. The client sends `reason`. The service saves it in the `review_note` column. |
| `src/join-requests/dto/join-requests-dto.spec.ts` (NEW) | 10 tests for both shapes. |

**The messages:**

| Constant | Text | Status |
|---|---|---|
| `JOIN_REQUEST_NOT_FOUND_MESSAGE` | `This join request does not exist` | `404` |
| `ALREADY_MEMBER_MESSAGE` | `You are already a member of this group` | `409` |
| `GROUP_FULL_MESSAGE` | `This group is full` | `409` |
| `DUPLICATE_PENDING_MESSAGE` | `You already have a pending request for this group` | `409` |
| `REQUEST_ALREADY_ANSWERED_MESSAGE` | `This request has already been answered` | `409` |

The group messages (`This group does not exist`, `Only the group leader can do this`) are imported from `groups.constants.ts`, never typed again.

## Step 66 — The Join Requests Service

`src/join-requests/join-requests.service.ts` (NEW) holds every rule. The controller stays thin.

**The methods:**

| Method | What it does |
|---|---|
| `sendRequest(groupId, userId, dto)` | One transaction at the default level: the group must be `active` and not deleted (`404`), the person must not be an active member (`409`), the group must have a free seat (`409`), then the pending request is created and the leader's notification is saved. There is no "already pending?" check. The index refuses a duplicate, and the service turns `P2002` into `409` with `DUPLICATE_PENDING_MESSAGE`. Any other error goes on unchanged. The finished request is read back after the transaction. |
| `cancelRequest(requestId, userId)` | Finds the request by its id **and** the student's id together, so someone else's request gives `404`. Then `updateMany` changes it to `cancelled` only while it is still `pending`. A count of 0 means it was answered a split second earlier, and the answer is `409`. One database command does the check and the change, so no transaction is needed. |
| `listMyRequests(userId, query)` | The student's own requests, newest first, with the page numbers. The reason is shown only on a rejected request. |
| `listGroupRequests(groupId, userId, query)` | The leader's list: only `pending` requests, oldest first, only for active, not deleted students. A member who is not the leader gets `403`. A non-member gets `404`. |
| `approveRequest(requestId, userId)` | One `runSerializable` transaction: load the request and its group and check the leader, check that the student's account is active, check that the group is `active`, count the active members and compare with `max_size`, add the member with `upsert`, set the request to `approved` with `reviewed_by` and `reviewed_at`, and save the student's notification. If any step fails, nothing is saved. |
| `rejectRequest(requestId, userId, dto)` | One `runSerializable` transaction: the same loader, then `rejected` with the reason in `review_note`, and the student's notification. It never adds a member. |

**The shared checks:**

| Private method | What it does |
|---|---|
| `loadRequestForLeader` | Finds the request, then its group (a removed or deleted group acts as missing), then runs `assertLeader`, then checks that the request is still `pending`. The leader check runs first, so a stranger never learns the status. |
| `assertLeader` | The leader passes. An active member gets `403`. Everyone else gets `404` with the message the route chose. The leader is read from the database, never from the request. |
| `findActiveMembership`, `countActiveMembers` | Small reads that work inside a transaction. |
| `readStudentView`, `readLeaderView` | Read the finished request **after** the transaction. A query with linked fields inside a transaction made the `pg` driver print a warning in Part 13, so the transactions here read only plain columns. |

**The two reply shapes** (the response interceptor changes the keys to snake_case):

| Shape | Keys | Used by |
|---|---|---|
| Student view | `id`, `group_id`, `group_title`, `status`, `message`, `review_note`, `reviewed_at`, `created_at` | send, cancel, the student's own list |
| Leader view | `id`, `status`, `message`, `review_note`, `reviewed_at`, `created_at`, `student` (`id`, `name`, `department`, `academic_year`) | the group's list, approve, reject |

Every field is written out by hand in two mapping functions, so a field added to a query later never reaches a reply by accident. `reviewed_by` is never sent. No reply holds an email.

**The approve transaction, in order:**

1. The retry helper starts a Serializable transaction.
2. The request, its group, and the leader check.
3. The student's account must still be active.
4. The group must be `active`.
5. The active members are counted. At or above `max_size` stops the transaction with `409` (the rollback).
6. The member row is created, or the old row is reused (decision 9).
7. The request becomes `approved`.
8. The student's notification is saved.
9. Commit. If PostgreSQL reports a collision, steps 1 to 8 run again.

## Step 67 — The Controller, the Module, and the Wiring

| File | What it does |
|---|---|
| `src/join-requests/join-requests.controller.ts` (NEW) | `@Controller()` with no name, because the routes live under `groups`, `users`, and `join-requests`. Six thin routes. `@CurrentUser()` gives the logged-in person. `ParseIdPipe` checks every id in the address. The action routes use `@HttpCode(HttpStatus.OK)`, so they answer `200`, not `201`. No route has `@Public()`. |
| `src/join-requests/join-requests.module.ts` (NEW) | Imports `NotificationsModule`. Lists the controller and the service. |
| `src/app.module.ts` (CHANGED) | Imports `JoinRequestsModule`. |

**The routes** (all start with `/api/v1`, all need a login):

| Route | Success reply | Errors |
|---|---|---|
| `POST /groups/:id/join-requests` | `201`, the student view | `400` (extra field, message over 500 characters), `401`, `404` (group not open or unknown), `409` (already a member, group full, already pending), `429` (more than 10 per minute) |
| `GET /groups/:id/join-requests` | `200`, a page of the leader view with `meta` | `401`, `403` (member, not the leader), `404` (non-member or unknown group) |
| `GET /users/me/join-requests` | `200`, a page of the student view with `meta` | `401` |
| `POST /join-requests/:id/approve` | `200`, the leader view | `401`, `403`, `404`, `409` (answered, group full or not open, or busy) |
| `POST /join-requests/:id/reject` | `200`, the leader view | `400` (no reason, too short, too long), `401`, `403`, `404`, `409` |
| `POST /join-requests/:id/cancel` | `200`, the student view | `401`, `404` (not the student's request), `409` (already answered) |

`users/me/join-requests` uses `me`, so the id always comes from the login cookie. The sending limit is set with `@Throttle({ default: { limit: 10, ttl: 60_000 } })`.

## Step 68 — Tests and Verify Part 14

**Unit tests** (`npm test`): 267 tests in 27 suites.

| File | Tests | What is proved |
|---|---|---|
| `src/common/database/run-serializable.spec.ts` | 9 | See Step 63. |
| `src/notifications/notifications.service.spec.ts` | 3 | See Step 64. |
| `src/join-requests/dto/join-requests-dto.spec.ts` | 10 | The message is optional and trimmed, `""` and spaces become `null`, 500 passes and 501 fails, a message that is not text fails. The reason is required, trimmed, 3 to 500, and must be text. |
| `src/join-requests/join-requests.service.spec.ts` | 25 | Send (saves a pending request and tells the leader, `null` message, `404` for a group that is not open, `409` for a member and the leader, `409` for a full group, `P2002` becomes the exact `409`, another error passes on unchanged). Cancel (own request only, `404` for someone else's, `409` when answered). Both lists (own requests only, the reason only when rejected, no hidden accounts, `403` for a member, `404` for a non-member and an unknown group). Approve (member added in one Serializable transaction, the old row reused, `409` for a full group with nothing saved, `409` for a group that is not open, `403` and `404`, `404` for an unknown request, `409` when answered, `404` for a suspended student). Reject (the reason saved, `403`, `404`, `409`). |
| `src/join-requests/join-requests.controller.spec.ts` | 6 | Every route hands the logged-in id, the address id, and the body to the service. |

The service tests use small hand-written fakes. The fake `$transaction` simply runs the work with the fake database.

**E2E tests** (`npm run test:e2e`): 85 tests in 7 suites. `test/join-requests.e2e-spec.ts` (NEW) holds 18 tests on the real test database, with a small `seedGroup()` helper and the login helper from Part 10:

| Group | What is proved |
|---|---|
| Login is required | All six routes give `401` without a cookie. |
| Send | A pending request with the exact 8 keys, the trimmed message, and the leader's notification row. A second request is refused by the **real index** with `409` and the exact message, and the failed transaction also rolled back its notification. Two sends at the same moment: one `201` and one `409`. Members, the leader, a full group, and every group that is not open (closed, archived, removed, deleted, unknown, a word) are refused. An extra `status` field and a message over 500 characters give `400`. The 11th send in a minute gives `429` with the plain sentence and a `Retry-After` header (the first send is saved, the next nine are refused as duplicates, and they still count toward the limit). |
| Lists | The leader sees only pending requests, with the student's safe fields and no email. A member gets `403` and a stranger gets `404`. A student sees only their own requests, newest first, with the reason only on a rejected one. |
| Approve | The success case: member row, request, and notification saved together, and the group page counts the new member. The rollback case: a group that filled up after the request was sent gives `409`, and every row stays as it was. The race: two approvals for the last seat at the same moment give one `200` and one `409`, and the group has exactly 2 active members. A member gets `403`, a stranger and an unknown id get `404`, a second approval gets `409`. A removed member rejoins through a new request, and the old member row is reused. |
| Reject | A missing reason and a too-short reason give `400`. A good reason is saved and the student is told. A member gets `403` and a stranger gets `404`. No member is added. |
| Cancel | Only the student's own pending request. A stranger gets `404`. A second cancel gets `409`. After cancelling, the student may ask again. |

**Rules inside the e2e file:**
1. The messages are written out in full, on purpose, so a changed message makes a test fail.
2. Status codes from a race are sorted with a compare function (`sortedStatuses`). A plain `.sort()` compares numbers as text, and the lint rule `require-array-sort-compare` warns about it.
3. The loser of the approve race may see `This group is full` (after a retry) or `The server was busy. Please try again` (after the last retry). Both are safe answers.
4. Every test builds a fresh app, so the rate limit counts start at 0.

**Verify.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Lint | `npm run lint` | `Found 0 warnings and 0 errors.` |
| Unit tests | `npm test` | 267 tests pass in 27 suites |
| E2E tests | `npm run test:e2e` | 85 tests pass in 7 suites, and the output names `studycircle_test` |
| Real server | `npm run start:dev` | Six new `Mapped {/api/v1/...}` lines for the join request routes |
| Postman (round 5) | Tests 49 to 60 in `postman_manual_api_tests_1_to_100.md` | All pass. The transaction success and rollback are shown with the DBeaver rows. |
| `package.json` | `git --no-pager diff package.json` | No change |

**Postman round 5 (22 November 2026).** The leader is Anika Rahman (`student01`, id 2) of group 26. Rafi Sarker (`student02`, id 3) sends a request, and a third account (`postman01`) sends two more. The success test shows the request `approved`, 2 active members, and one approved notification. The rollback test makes the group full first (`max_size` 2), and then the approve gives `409`. DBeaver shows the second request still `pending`, the same 2 member rows, and no notification. Afterwards the size is set back to 8. Rafi stays a member of group 26 in the development database.

## Known Limits of the Join Requests

| Limit | Plain-English explanation |
|---|---|
| The "group is full" check when sending is only a courtesy | Sending does not add a member, so it runs at the default level. Approve is the real guard, and it runs Serializable. |
| A request that was pending when the group filled stays pending | The leader can still reject it with a reason. A waitlist is in the "Later" list. |
| The leader's list hides requests of a suspended or deleted student | They stay in the table as history. The list shows pending requests of active students only. |
| The bell list does not exist yet | The notification rows are saved, but the routes to read them and mark them as read come in week 8. |
| The reject reason is also inside the notification message | The message holds the whole reason (up to 500 characters). Shorten it in the bell list if the frontend needs to. |
| The retry gives up after 3 tries | A very busy moment gives `409`, `The server was busy. Please try again`. The person can click again. |
| A seat freed by a leave is not announced | The pending requests are not told. The leader decides when to approve again. |

---

# Part 15 — Leaving, Removing, Handing Over, and the Auto-Promote (ADDED)

**What problem this solves:** a study group lives longer than one leader's free time. Without these routes, a leader who gets busy leaves the group without an owner, nobody can approve new students, and the group dies. A member who causes trouble could not be removed. Now any member can leave, the leader can remove a member and hand over the group at any time, and when a leader leaves, the longest-standing member takes over at once. A group never has zero or two leaders, and a removed member is cut off at once.

> **Status (16 December 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors (on 112 files). `npm test` passes 305 tests in 31 suites (it was 267 in 27). `npm run test:e2e` passes 104 tests in 8 suites (it was 85 in 7), and the output names `studycircle_test`. Postman round 6 (tests 61 to 70) passed, with the DBeaver rows for the handover, the one-leader index break, the removal, and the auto-promote.

**Part 15 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.module.ts`, `app.setup.ts`, the notification constants, `package.json`, or `package-lock.json`.** No new packages were installed. The `became_leader` notification type already existed in `src/common/constants/notification-types.ts`. Only the comment in `run-serializable.ts` changed.

## Step 69 — The Member Route Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route paths | `GET /groups/:id/members`, `POST /groups/:id/leave`, `DELETE /groups/:id/members/:userId`, `POST /groups/:id/handover` with `{ "new_leader_id": 7 }` | Things inside a group sit under the group (API shape, Section 5). The member is named by the user id, because the frontend knows user ids. |
| 2 | A member list route | Added now | The leader needs to see who to remove or promote. A group holds at most 30 people, so the list has no pages. |
| 3 | 404 or 403 | A non-member gets `404` on all four routes, including a person who left or was removed. A member who is not the leader gets `403` on remove and handover. | The same rule as the join request routes. Private group data is never confirmed to strangers. |
| 4 | The leader and themselves | The leader may leave (the auto-promote runs). Removing oneself and handing over to oneself give `400`. | Leaving is the right way out. The other two make no sense. |
| 5 | Who can lead | Only an active member of the same group, with an active, not deleted account. The auto-promote skips suspended and deleted people. A handover to them gives the same `404` as a stranger. | A suspended or deleted person can never log in to lead. |
| 6 | Group status | Leave works in `active`, `closed`, and `archived` groups. Remove and handover work in `active` and `closed` groups. An archived group gives `409`. A removed or deleted group gives `404`. | Anyone can always walk out. An archived group is history. |
| 7 | Pending requests when a group is archived | Rejected by the system, with the reason `This group was archived`, `reviewed_by` empty, and a `join_request_rejected` notification for each student | Nobody waits for a group that no one runs. |
| 8 | Notify a removed member? | No. The 7 fixed notification types stay. | A new type needs a team decision first (fixed values file, Part D). |
| 9 | Rate limits | Leave 10, remove 20, handover 10 per minute. The member list uses the default of 100. | Remove is higher, because a leader may clean up several members at once. |
| 10 | The leaver's data | Messages, posts, files, notifications, and old requests stay as history. Only access ends. | Every access check reads `group_members.status = active`. |
| 11 | `became_leader` | Sent to the new leader on a handover and on an auto-promote. The old leader gets nothing. | Fixed values file, B1. |
| 12 | Two changes at the same moment | `runSerializable` plus a row lock on the group (`SELECT ... FOR UPDATE`) | The schema asks for the lock (Section 3, safety rule 2). |
| 13 | The shared auto-promote | One `LeadershipService` in the groups module, exported | The admin code reuses it in week 10, when a leader is suspended or deleted. |
| 14 | Breaking the one-leader index with a real request | A "data drift" test: `groups.leader_id` is pointed at a member by hand, then that member hands over | Correct code never makes a second leader, so a made-up bug is the only honest way to reach the index through the API. |

## Step 70 — The Leadership Service

`src/groups/leadership.service.ts` (NEW) is the one place for the rule "a group always has exactly one active leader". Every method takes `tx`, the caller's transaction, and never starts its own, so the whole change succeeds or fails as one piece.

| Method | What it does |
|---|---|
| `lockGroup(tx, groupId)` | Locks the group row with `SELECT id FROM groups WHERE id = ${groupId} FOR UPDATE`, then reads the live group (`id`, `title`, `leaderId`, `status`). A missing, removed, or deleted group gives `null`. |
| `makeLeader(tx, group, newLeaderId, message)` | Gives the new leader's member row the `leader` role, changes `groups.leader_id`, and saves the `became_leader` notification (with the group id as `related_id`). |
| `promoteNextLeader(tx, group, outgoingUserId, message?)` | Picks the active member with an active account, oldest `joined_at` first, then the lowest member id, never the outgoing person. Then it calls `makeLeader`. When nobody is found, it archives the group and rejects its pending requests. It gives back `{ newLeaderId, archived }`. |

**Why raw SQL here.** Prisma has no "lock this row" option. The query uses `$queryRaw` with backticks (a tagged template), so the group id is sent as a separate value and can never run as code. Never use `$queryRawUnsafe` with a value from a request.

**How the lock and the Serializable level work together.** A handover and a "leader leaves" at the same moment both want to change the leader. The lock makes the second one wait until the first one has finished. After the wait, PostgreSQL sees that the row changed under a Serializable transaction and cancels the second one (`P2034`). `runSerializable` then runs it again from the start, with fresh data, so the second change always sees the result of the first. Docs: https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS

**The order of the updates matters.** The one-leader index checks after every single command. So the old leader always steps down first (role `member`), and only then does the new leader get the role. The reverse order would break the index for a moment and fail with `P2002`.

**Archiving.** When nobody is left, the group status becomes `archived`, and `groups.leader_id` keeps the last leader, because the column can never be empty. The rule "exactly one active leader" then applies to groups that still have people inside.

## Step 71 — The Group Members Service, the DTO, and the Messages

| File | What it does |
|---|---|
| `src/groups/group-members.service.ts` (NEW) | `listMembers`, `leaveGroup`, `removeMember`, and `handOver`, the safe member select, and the reply shapes. |
| `src/groups/dto/handover-leadership.dto.ts` (NEW, + spec) | The handover body: only `newLeaderId` (the client sends `new_leader_id`), a whole number from 1 to `MAX_INT_ID`. Text like `"7"` is refused. |
| `src/groups/groups.constants.ts` (CHANGED) | Six new constants (below). |

| Method | What it does |
|---|---|
| `listMembers(groupId, viewerId)` | The group must exist, and the viewer must be an active member, else `404`. The active members with active accounts are read outside a transaction, sorted by role (the leader first, because PostgreSQL sorts an enum in the order it was written), then `joined_at`, then id. |
| `leaveGroup(groupId, userId)` | Locks the group, finds the caller's active row (`404` if none), and sets it to `left`, role `member`, with `left_at`. If the caller was the leader, `promoteNextLeader` runs in the same transaction. |
| `removeMember(groupId, userId, targetUserId)` | Locks the group, checks the leader (`403` or `404`), refuses an archived group (`409`) and the leader's own id (`400`), finds the target's active row (`404`), and sets it to `removed`, role `member`, with `left_at` and `removed_by`. |
| `handOver(groupId, userId, dto)` | Locks the group, checks the leader, refuses an archived group and the leader's own id, checks that the new leader is an active member with an active account (`404`), steps the old leader down, then calls `makeLeader`. |

Every change runs through one private helper, `runMembershipChange`. It calls `runSerializable` and turns a `P2002` (the one-leader index) into `409` with `LEADER_CONFLICT_MESSAGE`.

| Constant | Text | Status |
|---|---|---|
| `MEMBER_NOT_FOUND_MESSAGE` | `This person is not an active member of this group` | `404` |
| `CANNOT_REMOVE_SELF_MESSAGE` | `The leader cannot remove themselves. Use leave instead` | `400` |
| `ALREADY_LEADER_MESSAGE` | `You are already the leader of this group` | `400` |
| `GROUP_ARCHIVED_MESSAGE` | `Members cannot be changed in an archived group` | `409` |
| `LEADER_CONFLICT_MESSAGE` | `This group already has a leader. Please try again` | `409` |
| `GROUP_ARCHIVED_REVIEW_NOTE` | `This group was archived` | the reason on rejected requests |

## Step 72 — The Controller and the Wiring

| File | What it does |
|---|---|
| `src/groups/group-members.controller.ts` (NEW, + spec) | `@Controller('groups')`, the same start as `GroupsController`. Nest matches each full path on its own, so the two never clash. Leave and handover use `@HttpCode(HttpStatus.OK)`. A `DELETE` gives `200` by default. |
| `src/groups/groups.module.ts` (CHANGED) | Imports `NotificationsModule`, lists both controllers and three providers, and exports `LeadershipService` for the admin module. |
| `src/common/database/run-serializable.ts` (CHANGED) | Only the comment about the row lock. |

| Route | Success reply | Errors |
|---|---|---|
| `GET /groups/:id/members` | `200`, a list of `{ user_id, name, department, academic_year, role, joined_at }`, no `meta` | `401`, `404` |
| `POST /groups/:id/leave` | `200`, `{ group_id, my_status, new_leader_id, group_archived }` | `401`, `404`, `429` (10 per minute) |
| `DELETE /groups/:id/members/:userId` | `200`, `{ group_id, user_id, status: "removed" }` | `400`, `401`, `403`, `404`, `409`, `429` (20 per minute) |
| `POST /groups/:id/handover` | `200`, `{ group_id, leader_id, previous_leader_id }` | `400`, `401`, `403`, `404`, `409`, `429` (10 per minute) |

## Step 73 — Tests and Verify Part 15

**Unit tests** (`npm test`): 305 tests in 31 suites. New files: `leadership.service.spec.ts` (the lock comes first with the id as a separate value, the leader change and its notification inside `tx`, the promote filter and order, archiving with the rejected requests), `group-members.service.spec.ts` (every rule of the four methods, the step-down before `makeLeader`, `P2002` to the leader message, a `P2034` retry), `group-members.controller.spec.ts`, and `dto/handover-leadership.dto.spec.ts`.

**E2E tests** (`npm run test:e2e`): 104 tests in 8 suites. `test/group-members.e2e-spec.ts` (NEW) holds 19 tests on the real test database:

| Group | What is proved |
|---|---|
| Login | All four routes give `401` without a cookie. |
| Member list | The leader first, exactly 6 safe keys, no email, no suspended account. A stranger gets `404`. |
| Leave | A member leaves and loses access. The leader leaves and the oldest `joined_at` is promoted, with `became_leader`. The lowest member id breaks a tie. A suspended member is skipped. The last person archives the group and its pending request is rejected. The 11th leave in a minute gives `429`. |
| Remove | The removed member, with their own login, loses every member route at once. `403`, `404`, `400`, `409` in an archived group, and `429` after 20. |
| Handover | Instant, both records change, the old leader stays, the powers move at once. A suspended member gets the member `404`. |
| One-leader index | After `groups.leader_id` is pointed at a member by hand, that member's handover gives `409`, and nothing is saved. |
| Race | A handover and a leave by the same leader at once always end with exactly one active leader that matches `groups.leader_id`, and one `became_leader` notification. |

The race has two safe endings. If the handover wins, the leave runs for a normal member (`200` and `200`). If the leave wins, the oldest member is promoted, and the handover finds a non-member (`200` and `404`).

**Verify.** Run from `backend/`: `npx tsc --noEmit` (prints nothing), `npm run lint` (0 warnings and 0 errors), `npm test` (305 in 31 suites), and `npm run test:e2e` (104 in 8 suites, the output names `studycircle_test`). Then run Postman round 6 (tests 61 to 70 in `postman_manual_api_tests_1_to_100.md`). `git --no-pager diff package.json` shows no change.

**Postman round 6 (16 December 2026).** Group 26, with Anika Rahman (id 2) as the leader, Rafi Sarker (id 3), and `postman01` (id 34). Anika handed over to Rafi, a made-up bug was refused by the one-leader index with `409` and put back, Rafi removed `postman01`, who then got `404` with their own login, and Rafi left, so Anika was promoted again.

## Known Limits of the Member Routes

| Limit | Plain-English explanation |
|---|---|
| The leader cannot close or archive a group by hand | The system archives a group only when the last person leaves. |
| A removed member is not told | No notification type exists for it. Adding one needs a team decision. |
| `leader_id` of an archived group points to the last leader | The column can never be empty. Nobody can change an archived group. |
| Suspending or deleting a leader does not run the auto-promote yet | The admin routes come in week 10. They will call `LeadershipService.promoteNextLeader`. |

---

# Part 16 — Study Sessions, Attendance, and the "My Groups" List (ADDED)

**What problem this solves:** a study group that cannot agree on a time and place never meets. Before this part, the leader had to plan meetings in a chat thread, where the time got lost and nobody knew who was coming. Now the leader plans a session with a time, a length, and a place or a link, members press "I will attend", the leader marks the session as completed and records who came, and every member sees their next sessions on the home page. The home page also gets the list of the person's own groups, so a student who joined a group can find it again without searching.

> **Status (17 December 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors (on 129 files). `npm test` passes 378 tests in 36 suites (it was 305 in 31). `npm run test:e2e` passes 130 tests in 10 suites (it was 104 in 8), and the output names `studycircle_test`. Postman round 7 (tests 71 onward) comes next.

**Part 16 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.module.ts`, `app.setup.ts`, the notification constants, `package.json`, or `package-lock.json`.** No new packages were installed. `app.module.ts` already imported the empty `SessionsModule` from Step 19, and the `session_created` and `session_cancelled` types already existed in `src/common/constants/notification-types.ts`.

**Three facts from the schema shaped the decisions.** `study_sessions` has no end-time column, only `scheduled_at` and an optional `duration_minutes`, so "the end comes after the start" became a rule on the length. One table, `session_attendance`, holds both features: a row means "I will attend", and its `attended` column (empty, true, or false) is where the leader marks who came. So the attendance record needed no schema change. There is no "completed at" column, so "Mark as completed" only changes `status`.

## Step 74 — The Session Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route paths | Create and list sit under the group: `POST /groups/:id/sessions`, `GET /groups/:id/sessions`. Actions on one session use the session id: `GET`, `PATCH /sessions/:id`, `POST /sessions/:id/cancel`, `POST /sessions/:id/complete`, `POST` and `DELETE /sessions/:id/attend`, `PUT /sessions/:id/attendance`. The dashboard list is `GET /users/me/sessions/upcoming`. | The same pattern as the join requests (API shape, Section 5). The group id is checked once, from the session row. |
| 2 | The start time | Must be in the future on create, and when an edit changes the time. At most 1 year ahead. | A meeting in the past makes no sense. The 1-year cap catches typing mistakes like the year 2062. |
| 3 | The length | `duration_minutes` is required, from 15 to 480 (8 hours). | The dashboard needs it to know when a session has ended. |
| 4 | The time zone | `scheduled_at` must carry a zone, like `2026-12-20T18:00:00+06:00` or `...Z`. A time with no zone gives `400`. The database stores UTC. | The server clock is UTC and Bangladesh is UTC+6. A time with no zone would be read in the server's zone and move the session by six hours. |
| 5 | Place or link | `online` needs an `https://` `meeting_link` and no `location`. `in_person` needs a `location` and no link. The session's mode may differ from the group's mode. | Only `https` links pass, so a harmful `javascript:` link can never reach a member's click. |
| 6 | Text limits | `title` 3 to 150, `topic` up to 255, `description` up to 2000, `cancel_reason` optional, up to 255. | They match the column sizes. The description column has no size, so the code sets the same limit as a group description. |
| 7 | Editing a completed or cancelled session | Only a `scheduled` session can be edited. A completed or cancelled one gives `409`. A scheduled session can still be edited after its start, but a new time must be in the future. The "I will attend" rows stay. An edit sends no notification. | Both final states are final (fixed values file, A8). The 7 notification types have no "session updated". |
| 8 | Cancel and complete | Cancel works any time while the session is `scheduled`. "Mark as completed" works only after the start time. | A meeting that has not started cannot be completed. |
| 9 | When "I will attend" closes | Pressing it and taking it back close at the start time, and work only on a `scheduled` session. Taking it back deletes the row. Pressing it twice, or taking it back twice, gives `200` with the same result. The leader can press it too. | Before the start, a reply is only an intention, not history. A double click must not show an error. |
| 10 | A member who leaves or is removed | Their rows stay. Every count and list includes only people who are active members right now (with an active account). The member code from Part 15 did not change. | The rows are history. A person who left disappears from "who is attending" at once. |
| 11 | Who manages sessions after a handover | The current leader manages every session of the group, whoever created it. `created_by` is history only. | A session belongs to the group, not to one person. |
| 12 | The attendance record (a Should item) | Built now: `PUT /sessions/:id/attendance` with `{ "records": [{ "user_id": 5, "attended": true }] }`, only on a `completed` session, for current active members and anyone who already has a row. The leader can fix the marks later. | It needed no schema change. Reviews in week 10 can then require `attended = true`. |
| 13 | The group's session list | `?when=upcoming` (the default) shows sessions that have not ended, the soonest first, cancelled ones included and marked as cancelled. `?when=past` shows ended sessions, the newest first. Pages, plus `attending_count` and `i_am_attending` on each item. | Members must see that a meeting was called off. |
| 14 | The dashboard list | `scheduled` sessions in groups where the person is an active member, until each session's end time, the soonest first, with pages, `group_id`, and `group_title`. Archived groups are left out. | It replaces timed reminders in the MVP (a Must in the plan). A running session stays visible. |
| 15 | A "my groups" route | `GET /users/me/groups`, built in this part | The home page needs it, and no route listed a person's own groups. |
| 16 | Who gets the notifications | `session_created` and `session_cancelled` go to every active member except the leader who acted. Suspended and deleted accounts are skipped. They are saved in the same transaction as the session. The message holds no time. `related_id` is the session id. | The person who acted already knows. A time in the text would be in UTC, so the frontend shows the time from the session instead. |
| 17 | Saving many notifications | A new `createMany()` in `NotificationsService`, inside the caller's transaction | One command for up to 29 members, and Part 17 reuses it. |
| 18 | A non-member and the group status | A non-member gets `404` "This session does not exist" for any session id, and the group's `404` on the group routes. A closed group keeps its sessions, but takes no new session and no new time (Part 23). An archived group gives `409` on every change. | The same rule as the member routes. The reply never shows that a session or a private group exists. |
| 19 | What counts as "delete" for the course | Cancel is the delete. A session row is never removed. | Reviews and attendance point to it. |
| 20 | Rate limits | Create 10, edit 20, cancel 10, complete 10, attend and take back 30 each, mark attendance 10 per minute. Reads keep the default of 100. | Like every route, the limits count requests from one address, not per person. |

## Step 75 — The Constants and the Input Shapes

| File | What it does |
|---|---|
| `src/sessions/sessions.constants.ts` (NEW) | The text limits, the length range, the 1-year cap, the zone pattern, the two `when` words, and every session message. |
| `src/sessions/dto/create-session.dto.ts` (NEW) | The create body. `scheduled_at` stays text here and is checked twice: `@Matches()` with the zone pattern, then `@IsISO8601({ strict: true })` for a real date. `meeting_link` uses `@IsUrl({ protocols: ['https'], require_protocol: true })`. |
| `src/sessions/dto/update-session.dto.ts` (NEW) | The edit body, separate from create. `title`, `scheduled_at`, `duration_minutes`, and `mode` use `@ValidateIf(wasSent)`, so they may be missing but never `null`. `topic`, `description`, `location`, and `meeting_link` use `@IsOptional()`, so `null` clears them. |
| `src/sessions/dto/cancel-session.dto.ts` (NEW) | The optional `cancel_reason`. The whole body may be empty. |
| `src/sessions/dto/mark-attendance.dto.ts` (NEW) | `records` is a list of 1 to 30 lines. Each line is checked with `@ValidateNested({ each: true })` and `@Type(() => AttendanceRecordDto)`: `user_id` is a whole number from 1 to `MAX_INT_ID`, and `attended` is `true` or `false`. |
| `src/sessions/dto/list-group-sessions.dto.ts` (NEW) | Extends `PaginationQueryDto` and adds `when` (`upcoming` or `past`). An empty value means "no filter". |

The shared snake-to-camel pipe also changes the keys inside the `records` list (`user_id` becomes `userId`), so the nested lines are checked with the same rules as a top-level field. The e2e tests proved this on the real app.

| Constant | Text | Status |
|---|---|---|
| `SESSION_NOT_FOUND_MESSAGE` | `This session does not exist` | `404` |
| `SESSION_START_IN_PAST_MESSAGE` | `The session must start in the future` | `400` |
| `SESSION_START_TOO_FAR_MESSAGE` | `The session must start within one year` | `400` |
| `SESSION_LOCATION_REQUIRED_MESSAGE` | `An in-person session needs a location` | `400` |
| `SESSION_LOCATION_NOT_ALLOWED_MESSAGE` | `An online session cannot have a location` | `400` |
| `SESSION_LINK_REQUIRED_MESSAGE` | `An online session needs a meeting link` | `400` |
| `SESSION_LINK_NOT_ALLOWED_MESSAGE` | `An in-person session cannot have a meeting link` | `400` |
| `SESSION_NOT_SCHEDULED_MESSAGE` | `This session is no longer scheduled` | `409` |
| `SESSION_NOT_STARTED_MESSAGE` | `A session can be marked as completed only after it starts` | `409` |
| `SESSION_ATTEND_CLOSED_MESSAGE` | `Replies close when the session starts` | `409` |
| `SESSION_NOT_COMPLETED_MESSAGE` | `Attendance can be marked only after the session is completed` | `409` |
| `SESSION_GROUP_ARCHIVED_MESSAGE` | `Sessions cannot be changed in an archived group` | `409` |
| `ATTENDANCE_DUPLICATE_MESSAGE` | `Each person can appear only once in the list` | `400` |
| `ATTENDANCE_PERSON_NOT_ALLOWED_MESSAGE` | `Attendance can be marked only for members of this group` | `400` |

## Step 76 — The Sessions Service

`src/sessions/sessions.service.ts` (NEW) holds every session rule. The controller stays thin.

| Method | What it does |
|---|---|
| `createSession(groupId, userId, dto)` | Checks the place and link rule and the start time before any database work. Then, in `runSerializable`: the group must be live, the caller must be an active member (`404`) and the leader (`403`), the group must not be archived (`409`). It saves the session with `created_by` from the login, and saves `session_created` for the other active members in the same transaction. |
| `getSession(sessionId, viewerId)` | Reads the session and its group, checks the active membership, and gives the session page with the "who is attending" list (`user_id`, `name`, `attended`). |
| `listGroupSessions(groupId, viewerId, dto)` | The group's list, `upcoming` or `past`, with pages. |
| `listMyUpcomingSessions(userId, dto)` | The dashboard list. |
| `updateSession(sessionId, userId, dto)` | Copies the fields one by one. An empty body gives `400`. In `runSerializable`: the leader check, the archived check, the `scheduled` check, the place rule on the new or old values, and the start check only when the time really changes. |
| `cancelSession(sessionId, userId, dto)` | Sets `cancelled` and the optional reason, and saves `session_cancelled` for the other active members in the same transaction. |
| `completeSession(sessionId, userId)` | Refuses a session that has not started (`409`), then sets `completed`. |
| `attend(sessionId, userId)` and `unattend(sessionId, userId)` | Check the membership, the archived group, the `scheduled` status, and the start time. `attend` uses `upsert` and treats a `P2002` from a double click as success. `unattend` uses `deleteMany`. Both give `{ session_id, i_am_attending, attending_count }`. |
| `markAttendance(sessionId, userId, dto)` | Refuses the same person twice (`400`) before any database work. In `runSerializable`: the leader check, the `completed` check, then only current active members and people who already have a row may be marked (`400` otherwise). One `upsert` per line. |

**The access helpers.** `loadForMember()` reads the session with no linked fields, then the live group, then the caller's active membership. Every hidden case (an unknown id, a removed or deleted group, a stranger, a removed member) gives the same `404`. `loadForLeader()` adds the leader check (`403`) and the archived check (`409`). The leader check reads `groups.leader_id` and also needs an active membership, so the last leader of an archived group, who has left, is a stranger here.

**Why the two lists use a raw SQL query.** "Not ended yet" means `scheduled_at + duration_minutes > now`. Prisma can compare a column with a value, but it cannot add two columns together inside a filter. So `pageSessionIds()` finds the total and the ids of one page with `$queryRaw` and `Prisma.sql` pieces, and `loadViews()` then reads the full rows with Prisma in the same order. Every value is sent separately from the SQL text, so no value can run as code. The end time is the piece `make_interval(mins => COALESCE(s.duration_minutes, 0)::int)`. In the dashboard query, each fixed word is cast to its enum type (for example `${GroupMemberStatus.active}::"GroupMemberStatus"`), because a plain value is sent as text. Docs: https://www.prisma.io/docs/orm/prisma-client/using-raw-sql/raw-queries

**The counting rule.** `attending_count` and the "who is attending" list count only rows of current active members with an active account. For a single session this is one Prisma filter (`memberships: { some: ... }` on the user). For a list, `loadViews()` reads the replies of the page and the active members of their groups in two queries, and counts in code.

**The "my groups" list.** `src/groups/my-groups.service.ts` (NEW) and `src/groups/my-groups.controller.ts` (NEW) give `GET /users/me/groups`. The list holds the person's active memberships in `active` and `closed` groups, the newest join first, with pages. Each card has `id`, `title`, `subject`, `level`, `mode`, `exam_date`, `status`, `max_size`, `member_count`, `seats_left`, `my_role`, `joined_at`, and `next_session_at` (the soonest scheduled session that has not started, found with one `findMany` and `distinct: ['groupId']`). It has its own small service, so `groups.service.ts` did not change.

## Step 77 — The Controller, the Notifications, and the Wiring

| File | What it does |
|---|---|
| `src/sessions/sessions.controller.ts` (NEW, + spec) | `@Controller()` with no name, so each route writes its full path. Cancel, complete, and attend use `@HttpCode(HttpStatus.OK)`. The `DELETE` and the `PUT` give `200` by default. |
| `src/sessions/sessions.module.ts` (CHANGED) | Imports `NotificationsModule`, lists the controller and the service. |
| `src/notifications/notifications.service.ts` (CHANGED) | Adds `createMany(inputs, client)`: one `createMany` command inside the caller's transaction, no database call for an empty list, and the same key-by-key payload copy as `create()` (now one shared function, `toJsonPayload()`). |
| `src/groups/groups.module.ts` (CHANGED) | Adds `MyGroupsController` and `MyGroupsService`. |

| Route | Success reply | Errors |
|---|---|---|
| `POST /groups/:id/sessions` | `201`, the session page | `400`, `401`, `403`, `404`, `409`, `429` (10 per minute) |
| `GET /groups/:id/sessions` | `200`, one page of sessions with `meta` | `400`, `401`, `404` |
| `GET /users/me/sessions/upcoming` | `200`, one page of sessions with `meta` | `400`, `401` |
| `GET /sessions/:id` | `200`, the session page with `attendees` | `401`, `404` |
| `PATCH /sessions/:id` | `200`, the session page | `400`, `401`, `403`, `404`, `409`, `429` (20) |
| `POST /sessions/:id/cancel` | `200`, the session page | `400`, `401`, `403`, `404`, `409`, `429` (10) |
| `POST /sessions/:id/complete` | `200`, the session page | `401`, `403`, `404`, `409`, `429` (10) |
| `POST /sessions/:id/attend` | `200`, `{ session_id, i_am_attending, attending_count }` | `401`, `404`, `409`, `429` (30) |
| `DELETE /sessions/:id/attend` | `200`, the same small result | `401`, `404`, `409`, `429` (30) |
| `PUT /sessions/:id/attendance` | `200`, the session page | `400`, `401`, `403`, `404`, `409`, `429` (10) |
| `GET /users/me/groups` | `200`, one page of group cards with `meta` | `400`, `401` |

A session in a reply has `id`, `group_id`, `group_title`, `title`, `topic`, `description`, `scheduled_at`, `duration_minutes`, `ends_at` (worked out, never stored), `mode`, `location`, `meeting_link`, `status`, `cancel_reason`, `attending_count`, `i_am_attending`, `created_at`, and `updated_at`. The session page adds `attendees`. There is no `created_by` and no email.

## Step 78 — Tests and Verify Part 16

**Unit tests** (`npm test`): 378 tests in 36 suites. New files: `sessions-dto.spec.ts` (the zone pattern, the https rule, the length range, `null` on fields that may never be empty, the nested attendance lines), `sessions.service.spec.ts` (every rule of every method, the notification payload and the transaction client, the place rule against old and new values, the start check only on a real change, the double-click `P2002`, the order of a list page and the counting rule), `sessions.controller.spec.ts`, `my-groups.service.spec.ts`, and `my-groups.controller.spec.ts`. `notifications.service.spec.ts` got 4 tests for `createMany()`.

The DTO spec imports `reflect-metadata` at the top, because `@Type()` needs it and the test builds the DTOs without Nest.

**E2E tests** (`npm run test:e2e`): 130 tests in 10 suites. `test/sessions.e2e-spec.ts` (NEW) holds 23 tests and `test/my-groups.e2e-spec.ts` (NEW) holds 3 tests, on the real test database:

| Group | What is proved |
|---|---|
| Login | All ten session routes and the "my groups" route give `401` without a cookie. |
| Create | The leader creates a session, the reply has the safe keys and the worked-out `ends_at`, `created_by` comes from the login, and only the active members (not the leader, not a suspended member) get `session_created`. A `+06:00` time is stored and sent back in UTC. A time with no zone, a past start, a start too far ahead, a wrong place or link, an `http` link, a `javascript:` link, a bad length, and a `status` field are refused. A member gets `403`, a stranger `404`, an archived group `409`, and the 11th create in a minute `429`. |
| Removed member | After the leader removes a member through the real member route, that member, with their own login, gets `404` on the session, the list, and both attend routes, and an empty dashboard. The leader no longer counts them, but their row stays. |
| Edit, cancel, complete | The place rule against the new mode, an empty body, `403`, `404`, a cancelled session (`409`), an archived group (`409`). Cancel tells the members once. Complete works only after the start, and only once. |
| "I will attend" | Twice and back twice give the same result, the count follows, and replies close at the start, on a cancelled session, and in an archived group. |
| Attendance | The marks are saved on a completed session and can be fixed later. A scheduled session, a stranger in the list, a person twice, a member, and an empty list are refused. |
| Lists | Upcoming (a running session first, cancelled ones included), past (newest first), pages, an unknown `when` word, and an unknown key. The dashboard shows only scheduled, not ended sessions of the person's live groups. |
| My groups | Only active memberships in active and closed groups, the newest join first, `my_role`, `member_count`, `seats_left`, `next_session_at` (a cancelled session never counts), pages, and an unknown key. |

**Verify.** Run from `backend/`: `npx tsc --noEmit` (prints nothing), `npm run lint` (0 warnings and 0 errors), `npm test` (378 in 36 suites), and `npm run test:e2e` (130 in 10 suites, the output names `studycircle_test`). `git --no-pager diff package.json` shows no change.

## Known Limits of the Sessions

| Limit | Plain-English explanation |
|---|---|
| Editing a session tells nobody | The 7 notification types have no "session updated". Adding one needs a team decision. |
| No timed reminders | The dashboard list replaces them in the MVP. A reminder needs a timed job, which the plan leaves out. |
| A person who rejoins sees an old "I will attend" again | Their row on a future session stays when they leave (decision 10). The count hides it only while they are outside. |
| A session from the old seed with no length ends at its start | The length is required for new sessions. Only old seed rows can have none. |
| The rate limits count per address | A shared campus address shares one count. The same is true for every route. |
| `PUT /sessions/:id/attendance` sets the people in the list only | People who are not in the list keep their old mark. Send the full list to change everyone. |
| After a mark, `i_am_attending` is `true` even for "did not come" | A mark creates a row when the person had none, and any row counts as a reply. After "Mark as completed", the frontend shows the `attended` marks, not the "I will attend" button. |

---

# Part 17 — Group Posts and the "Members Can Post" Setting (ADDED)

**What problem this solves:** important notices (exam tips, a changed room, the reading for next week) get lost in a fast chat. Group posts stay in one place inside the group, and the leader can pin up to three of them on top. The leader decides whether members may post too. There is no global feed: a post belongs to exactly one group, and only its active members can see it.

> **Status (17 December 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors (on 139 files). `npm test` passes 414 tests in 39 suites. `npm run test:e2e` passes 143 tests in 11 suites, and the output names `studycircle_test`.

**Part 17 changed only one existing file: `app.module.ts`, which imports the new `PostsModule`.** It did not change the schema, any migration, `package.json`, or the groups code. The `leader_post_created` type already existed. The leader already switches `members_can_post` with `PATCH /groups/:id`, because `UpdateGroupDto` and `updateGroup()` already list that field (Part 12).

## Step 79 — The Post Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route paths | `POST` and `GET /groups/:id/posts`, `GET`, `PATCH`, and `DELETE /posts/:id`, `POST` and `DELETE /posts/:id/pin` | The same pattern as the sessions. A pin has its own route, so one route never needs two kinds of permission. |
| 2 | Editing | Only the author edits their own title and body, at any time. The leader cannot change someone else's words. | It gives posts the "update" part of the course CRUD. |
| 3 | Fields and limits | `body` is required, 1 to 2000 characters, plain text, trimmed. `title` is optional, up to 150. | The title column exists. Long material belongs in the files section. |
| 4 | Who deletes | The leader deletes any post. A member deletes their own. | The leader keeps the group clean. |
| 5 | How deleting works | A soft delete: `deleted_at` is set and the pin is taken off. The post never shows again. | Reports in week 10 can still point to it. |
| 6 | Pins | Only the leader pins, anyone's post. At most 3 per group, and a 4th gives `409`. Pinning a pinned post, or unpinning an unpinned one, changes nothing and is not an error. | A few pins keep the important notices on top. The count and the change run in one Serializable transaction, so two pins at once can never make 4. |
| 7 | List order | Pinned first, then the newest, with the id as a tie-break. One list with pages. | The pinned posts show at the top of page 1. |
| 8 | The reply shape | `id`, `group_id`, `title`, `body`, `is_pinned`, `author` (`id`, `name`), `author_role`, `can_edit`, `can_delete`, `created_at`, `updated_at`. No email. | The two `can` flags tell the frontend which buttons to show. The server still checks every action itself. |
| 9 | When `members_can_post` is off | New member posts give `403`. Older member posts stay, and their authors can still edit or delete them. The leader can always post. | Turning the setting off should not erase what members already wrote. |
| 10 | Who switches the setting | The leader, through the existing `PATCH /groups/:id` with `{ "members_can_post": true }` | It was already leader-only and tested. No new route was needed. |
| 11 | Posts of people who left or were suspended | Posts of a person who left or was removed stay, with their name, as group history, and their edit and delete rights end. Posts of suspended or deleted accounts are hidden everywhere. | A suspended or deleted account is hidden from every view (API shape, Section 7). |
| 12 | The notification | `leader_post_created` goes to every other active member, skips suspended and deleted accounts, and is saved in the same transaction as the post. The message is "New post from the leader in {group}: {title}", or the first 60 characters of the body when there is no title. Member posts, edits, pins, and deletes send nothing. | Fixed values file, B1: member posts send nothing, to avoid noise. |
| 13 | Archived and closed groups | An archived group gives `409` on every change. A closed group still allows posts. | The same rule as the sessions. |
| 14 | Rate limits | Create 10, edit 20, delete 20, pin and unpin 20 each per minute. Reads keep the default of 100. | Counted per address, like every route. |

## Step 80 — The Constants and the Input Shapes

| File | What it does |
|---|---|
| `src/posts/posts.constants.ts` (NEW) | The limits (body 1 to 2000, title 150, 3 pins, a 60-character preview) and the messages. |
| `src/posts/dto/create-post.dto.ts` (NEW) | `title` (optional, `null` when empty) and `body` (required, trimmed). `is_pinned` and `author_id` are refused as unknown keys. |
| `src/posts/dto/update-post.dto.ts` (NEW) | The edit body, separate from create. `title` may be cleared with `null`. `body` uses `@ValidateIf(wasSent)`, so it may be missing but never `null` or empty. |

| Constant | Text | Status |
|---|---|---|
| `POST_NOT_FOUND_MESSAGE` | `This post does not exist` | `404` |
| `MEMBERS_CANNOT_POST_MESSAGE` | `Only the group leader can post in this group` | `403` |
| `POST_AUTHOR_ONLY_MESSAGE` | `Only the author can edit this post` | `403` |
| `POST_DELETE_NOT_ALLOWED_MESSAGE` | `Only the author or the group leader can delete this post` | `403` |
| `PIN_LIMIT_MESSAGE` | `A group can have at most 3 pinned posts. Unpin one first` | `409` |
| `POST_GROUP_ARCHIVED_MESSAGE` | `Posts cannot be changed in an archived group` | `409` |

## Step 81 — The Posts Service, the Controller, and the Wiring

`src/posts/posts.service.ts` (NEW) holds every post rule.

| Method | What it does |
|---|---|
| `createPost(groupId, userId, dto)` | In `runSerializable`: the group must be live and the caller an active member (`404`). A member needs `members_can_post` (`403`). An archived group gives `409`. The post is saved with the author from the login and never pinned. A leader post saves `leader_post_created` for the other active members in the same transaction. |
| `listPosts(groupId, viewerId, dto)` | The group's list, pinned first, then the newest, with pages, outside a transaction (it reads the author's name). |
| `getPost(postId, viewerId)` | One post for an active member. |
| `updatePost(postId, userId, dto)` | Copies the two fields one by one. An empty body gives `400`. In `runSerializable`: only the author (`403`), never in an archived group (`409`). |
| `deletePost(postId, userId)` | In `runSerializable`: the author or the leader (`403` otherwise), never in an archived group. Sets `deleted_at` and `is_pinned = false`. Gives `{ id, deleted: true }`. |
| `pinPost(postId, userId)` and `unpinPost(postId, userId)` | In `runSerializable`: only the leader (`403`), never in an archived group. `pinPost` counts the visible pinned posts of the group and refuses a 4th (`409`). |

**One visibility rule.** Every read of a post uses the same filter object, `VISIBLE_AUTHOR` (`status = active` and `deleted_at` empty on the author), together with `deleted_at` empty on the post. So the list, the single post, the access check, and the pin count can never disagree about which posts exist.

**The access helpers.** `loadForMember()` reads a visible post with no linked fields, then the live group, then the caller's active membership. Every hidden case gives the same `404`. `loadForLeader()` adds the leader check (`403`) and the archived check (`409`).

| File | What it does |
|---|---|
| `src/posts/posts.controller.ts` (NEW, + spec) | `@Controller()` with no name, seven routes. The pin route uses `@HttpCode(HttpStatus.OK)`. |
| `src/posts/posts.module.ts` (NEW) | Imports `NotificationsModule`, lists the controller and the service. |
| `src/app.module.ts` (CHANGED) | Imports `PostsModule`. |

| Route | Success reply | Errors |
|---|---|---|
| `POST /groups/:id/posts` | `201`, the post | `400`, `401`, `403`, `404`, `409`, `429` (10 per minute) |
| `GET /groups/:id/posts` | `200`, one page of posts with `meta` | `400`, `401`, `404` |
| `GET /posts/:id` | `200`, the post | `401`, `404` |
| `PATCH /posts/:id` | `200`, the post | `400`, `401`, `403`, `404`, `409`, `429` (20) |
| `DELETE /posts/:id` | `200`, `{ id, deleted: true }` | `401`, `403`, `404`, `409`, `429` (20) |
| `POST /posts/:id/pin` | `200`, the post | `401`, `403`, `404`, `409`, `429` (20) |
| `DELETE /posts/:id/pin` | `200`, the post | `401`, `403`, `404`, `409`, `429` (20) |

## Step 82 — Tests and Verify Part 17

**Unit tests** (`npm test`): 414 tests in 39 suites. New files: `posts-dto.spec.ts`, `posts.service.spec.ts` (every rule, the notification payload and the 60-character preview, the `can` flags for the author, another member, and the leader, the soft delete that frees the pin, the 3-pin limit), and `posts.controller.spec.ts`.

**E2E tests** (`npm run test:e2e`): 143 tests in 11 suites. `test/posts.e2e-spec.ts` (NEW) holds 13 tests on the real test database:

| Group | What is proved |
|---|---|
| Login | All seven routes give `401` without a cookie. |
| Create | A leader post, its safe keys, the trimmed body, and `leader_post_created` for the active member only. The `members_can_post` switch on and off through `PATCH /groups/:id` (a member gets `403` there), a member post with no notification, and an old member post that stays editable after the switch goes off. The form rules, a stranger `404`, an archived group `409`, and the 11th create `429`. |
| Reading | Pinned first, then the newest, with pages and the right `can` flags. A deleted post never shows. A stranger gets `404`. Posts of a suspended account disappear. |
| Removed member | After the leader removes a member, that member, with their own login, gets `404` on the list, create, read, edit, and delete, even on their own post. The post stays for the group, with the author's name. |
| Edit and delete | Only the author edits (another member and the leader get `403`). The author and the leader delete. The rows stay with `deleted_at` set. An archived group refuses edit, delete, and pin, and shows no rights. |
| Pins | A member gets `403`. Three pins work, a 4th gives `409`, and a place is freed by unpinning or by deleting a pinned post. |

**Verify.** Run from `backend/`: `npx tsc --noEmit`, `npm run lint` (0 warnings and 0 errors), `npm test` (414 in 39 suites), and `npm run test:e2e` (143 in 11 suites). `git --no-pager diff package.json` shows no change.

## Known Limits of the Posts

| Limit | Plain-English explanation |
|---|---|
| Pinning or unpinning changes `updated_at` | Prisma updates that column on every change. The frontend shows `created_at` as the time a post was written. |
| No "edited" mark | The reply has `updated_at`, but a pin changes it too, so it cannot tell an edit apart. |
| Plain text only | No pictures and no files inside a post. Files have their own section (week 7). |
| Posts cannot be reported yet | Reports come in week 10. A soft-deleted post keeps its row for that. |
| A removed member's post keeps their name | It is group history. Only their rights end. |

---

# Part 18 — The Notification Bell (ADDED)

**What problem this solves:** a student in three groups cannot check every group by hand to see whether the leader answered, planned a session, or posted. The bell collects every notification in one list, the badge shows how many are new, and the student marks them as read. With Parts 16 and 17, all 7 notification types are now saved, so the bell covers the whole core journey.

> **Status (17 December 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors (on 145 files). `npm test` passes 425 tests in 41 suites. `npm run test:e2e` passes 149 tests in 12 suites, and the output names `studycircle_test`.

**Part 18 did not change the schema, any migration, `app.module.ts`, or `package.json`.** The `notifications` table and its `(user_id, read_at)` index already existed. `create()` and `createMany()` did not change.

## Step 83 — The Bell Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route paths | `GET /users/me/notifications`, `GET /users/me/notifications/unread-count`, `POST /notifications/:id/read`, `POST /users/me/notifications/read-all` | "My whole bell list" uses `me`. One notification uses its id, like every other action. |
| 2 | Mark all as read | Included. The reply is `{ "updated_count": 5 }`. | One click clears the badge. |
| 3 | A filter | An optional `?unread=true`. `false`, an empty value, or no value shows everything. | For a "show unread only" switch. |
| 4 | The reply shape | `id`, `type`, `group_id`, `group_title`, `message`, `related_id`, `is_read`, `read_at`, `created_at`. The four payload keys are copied out one by one. | The frontend reads every field in one place, and nothing extra stored in the JSON can reach the reply. |
| 5 | Marking one as read | Twice gives `200` and keeps the first `read_at`. Another person's notification gives the same `404` as an unknown id. | Nobody can find out which notification ids exist. |
| 6 | The unread count | `{ "unread_count": 12 }`, with no upper limit | The frontend shows "9+" above 9. |
| 7 | How the bell stays up to date | The frontend asks for the count every 60 seconds and after each page change | Live push can come later with the chat gateway. |
| 8 | Notifications about a group the person left | They stay. Opening the group gives the normal `404`. | They are the person's own history. |
| 9 | Old notifications | Kept, with no delete route | Paging keeps the list fast. A clean-up job can come later. |
| 10 | Where the code goes | A controller in the existing `notifications` module, and three read methods in the current `NotificationsService` | One service saves and reads notifications. |
| 11 | Rate limits | The list and the count keep the default of 100. Mark one 60, mark all 10 per minute. | 100 is plenty for one check every 60 seconds. A person may click through many notifications. |

## Step 84 — The Read Methods and the Controller

| File | What it does |
|---|---|
| `src/notifications/notifications.constants.ts` (NEW) | The two `unread` words and `NOTIFICATION_NOT_FOUND_MESSAGE` (`This notification does not exist`, `404`). |
| `src/notifications/dto/list-notifications.dto.ts` (NEW) | Extends `PaginationQueryDto` and adds `unread` (`true` or `false`, kept as text, because a value in the address is always text). |
| `src/notifications/notifications.service.ts` (CHANGED) | Adds `listMine()`, `countUnread()`, `markRead()`, and `markAllRead()`. |
| `src/notifications/notifications.controller.ts` (NEW, + spec) | `@Controller()` with no name, four routes. Both mark routes use `@HttpCode(HttpStatus.OK)`. |
| `src/notifications/notifications.module.ts` (CHANGED) | Lists the controller. Several modules import this module, and Nest creates a module only once, so the bell routes are added only once. |

| Method | What it does |
|---|---|
| `listMine(userId, dto)` | The person's own rows, the newest first (the id breaks ties), with pages. `?unread=true` adds `read_at IS NULL`. |
| `countUnread(userId)` | One count of the person's rows with an empty `read_at`. |
| `markRead(notificationId, userId)` | Finds the row by its id and the user id together (`404` otherwise). An unread row is changed with `updateMany` and `read_at: null` in the filter, so two clicks at once can never overwrite the first read time. |
| `markAllRead(userId)` | One `updateMany` over the person's unread rows. Rows that are already read keep their first time. |

**Reading the payload safely.** The payload column is JSON, so the database cannot promise its shape. `toNotificationView()` reads it only when it is a plain object, and `payloadNumber()` and `payloadText()` check the type of each of the four keys. A broken payload gives `null` fields and an empty message instead of breaking the whole list.

| Route | Success reply | Errors |
|---|---|---|
| `GET /users/me/notifications` | `200`, one page of notifications with `meta` | `400`, `401` |
| `GET /users/me/notifications/unread-count` | `200`, `{ unread_count }` | `401` |
| `POST /notifications/:id/read` | `200`, the notification | `401`, `404`, `429` (60 per minute) |
| `POST /users/me/notifications/read-all` | `200`, `{ updated_count }` | `401`, `429` (10) |

## Step 85 — Tests and Verify Part 18

**Unit tests** (`npm test`): 425 tests in 41 suites. New files: `notifications.controller.spec.ts` and `dto/notifications-dto.spec.ts`. `notifications.service.spec.ts` got 8 new tests (the list, the filter, the safe payload copy and a broken payload, the count, mark one, an already read row, the `404`, and mark all).

**E2E tests** (`npm run test:e2e`): 149 tests in 12 suites. `test/notifications.e2e-spec.ts` (NEW) holds 6 tests on the real test database:

| Group | What is proved |
|---|---|
| Login | All four routes give `401` without a cookie. |
| A real action | The leader creates a session through the real route. The member's badge shows 1, and the bell list shows `session_created` with the right message and `related_id`. The leader's badge stays at 0. |
| The list | Only the person's own rows, the newest first, pages, the unread filter, an extra payload key never sent, a bad filter word, and an unknown key. |
| Mark one | `is_read` and `read_at`, the same `read_at` on a second click, and the same `404` for another person's row, an unknown id, and a word as the id. The other person's row stays unread. |
| Mark all | Only the person's own unread rows change, the count comes back, and a second call changes 0. The 11th call in a minute gives `429`. |

**Verify.** Run from `backend/`: `npx tsc --noEmit`, `npm run lint` (0 warnings and 0 errors), `npm test` (425 in 41 suites), and `npm run test:e2e` (149 in 12 suites). `git --no-pager diff package.json` shows no change.

## Known Limits of the Bell

| Limit | Plain-English explanation |
|---|---|
| The bell is not live | The frontend asks every 60 seconds. Live push comes with the chat gateway. |
| Notifications are never deleted | A clean-up job (for example after 90 days) can come later. |
| A notification about a group the person left still shows | Opening the group gives the normal `404`. The frontend shows a plain message. |
| A notification cannot be marked as unread again | Not needed in the MVP. |

---

## Step 136 — Unread, Delete, and the Student of a Join Request

**What problem this solves:** a student can keep a notice for later, remove an old one, and see who is asking to join before opening the group.

| Route | Limit per minute | Result |
|---|---|---|
| `POST /api/v1/notifications/:id/unread` | 60 | The notification, unread again |
| `DELETE /api/v1/notifications/:id` | 60 | `{ "id": 5 }`. The row is removed for good |

A `join_request_received` row in the list now has `actor_id`, the student who asked. It is read from the join request, so the saved payload did not change.

Safety: every route looks for the id together with the logged-in user, so another person's notification gives the same `404` as an unknown id.

No migration. Changed (in `backend/src/notifications/`): `notifications.controller.ts`, `notifications.service.ts`.

---

## Step 142 — Member Counts, the Viewer's Day, and the Update Retry

**What problem this solves:** the number of members and the free seats on a group are right, and a student far from UTC can use today's date.

| Change | Rule |
|---|---|
| Who counts as a member | An active member row, and an account that is active and not deleted. One rule, `VISIBLE_MEMBER_WHERE` in `src/groups/visible-member.ts`, used by every count: group page, search, my groups, the "full" check, the size check, and the admin table |
| "Today" for exam dates | `resolveToday()` in `src/common/utils/viewer-today.ts`. Create, update, and search take an optional `today` (`YYYY-MM-DD`). It is used only when it is at most one day from the UTC day |
| `updateGroup` | Uses `runSerializable`, so a collision is tried again |

**Known limit:** a suspended member keeps the place in the group. A group can be over its size after the account is restored. `seats_left` then shows 0.

No migration and no new package.

---

## Final Folder Structure (After Group Routes) (ADDED)

This shows only what is **new or changed** after Part 12. Everything else stays as in the trees above. `package.json` did not change.

```text
backend/
├── src/
│   └── groups/
│       ├── groups.constants.ts           (NEW: text limits, size range 2 to 30, six messages)
│       ├── groups.module.ts              (CHANGED: lists GroupsController and GroupsService)
│       ├── groups.service.ts             (NEW: createGroup, getGroup, updateGroup, safe select, reply shape)
│       ├── groups.controller.ts          (NEW: POST /groups, GET /groups/:id, PATCH /groups/:id)
│       ├── groups.controller.spec.ts     (NEW: 3 tests)
│       └── dto/
│           ├── create-group.dto.ts       (NEW)
│           ├── update-group.dto.ts       (NEW)
│           └── groups-dto.spec.ts        (NEW: 11 tests)
└── test/
    └── groups.e2e-spec.ts                (NEW: 14 tests for the three group routes)
```

## Final Folder Structure (After Group Search) (ADDED)

This shows only what is **new or changed** after Part 13. Everything else stays as in the trees above. `package.json` did not change.

```text
studycircle-peer_study_group_finder/
├── screenshots/
│   └── postman_manual_api_testing/       (CHANGED: 9 new screenshots, tests 40 to 48)
└── backend/
    ├── src/
    │   ├── common/
    │   │   └── pagination/
    │   │       └── pagination-query.dto.ts   (NEW: the shared page and limit query keys)
    │   └── groups/
    │       ├── groups.constants.ts           (CHANGED: the exam range message)
    │       ├── groups.service.ts             (CHANGED: card select, card shape, searchGroups)
    │       ├── groups.service.spec.ts        (NEW: 17 tests for the search)
    │       ├── groups.controller.ts          (CHANGED: GET /groups)
    │       ├── groups.controller.spec.ts     (CHANGED: 1 new test)
    │       └── dto/
    │           ├── search-groups.dto.ts      (NEW: the search filters and sort)
    │           └── groups-dto.spec.ts        (CHANGED: 11 new tests)
    └── test/
        └── groups.e2e-spec.ts                (CHANGED: 5 new search tests, 4 routes in the no-cookie test)
```

## Final Folder Structure (After Join Requests) (ADDED)

This shows only what is **new or changed** after Part 14. Everything else stays as in the trees above. `package.json` did not change.

```text
studycircle-peer_study_group_finder/
├── screenshots/
│   └── postman_manual_api_testing/       (CHANGED: new screenshots, tests 49 to 60)
└── backend/
    ├── src/
    │   ├── app.module.ts                 (CHANGED: imports JoinRequestsModule)
    │   ├── common/
    │   │   └── database/
    │   │       ├── run-serializable.ts       (NEW: Serializable transaction with retry on P2034)
    │   │       └── run-serializable.spec.ts  (NEW: 9 tests)
    │   ├── notifications/
    │   │   ├── notifications.module.ts       (NEW: provides and exports the service)
    │   │   ├── notifications.service.ts      (NEW: saves one notification row, inside a transaction when given one)
    │   │   └── notifications.service.spec.ts (NEW: 3 tests)
    │   └── join-requests/
    │       ├── join-requests.constants.ts    (NEW: limits and five messages)
    │       ├── join-requests.module.ts       (NEW)
    │       ├── join-requests.controller.ts   (NEW: six routes)
    │       ├── join-requests.controller.spec.ts (NEW: 6 tests)
    │       ├── join-requests.service.ts      (NEW: send, cancel, two lists, approve, reject)
    │       ├── join-requests.service.spec.ts (NEW: 25 tests)
    │       └── dto/
    │           ├── send-join-request.dto.ts      (NEW)
    │           ├── reject-join-request.dto.ts    (NEW)
    │           └── join-requests-dto.spec.ts     (NEW: 10 tests)
    └── test/
        └── join-requests.e2e-spec.ts         (NEW: 18 tests for the six routes)
```

## Final Folder Structure (After Member Routes) (ADDED)

This shows only what is **new or changed** after Part 15. Everything else stays as in the trees above. `package.json` did not change.

```text
studycircle-peer_study_group_finder/
├── screenshots/
│   └── postman_manual_api_testing/       (CHANGED: new screenshots, tests 61 to 70)
└── backend/
    ├── src/
    │   ├── common/
    │   │   └── database/
    │   │       └── run-serializable.ts       (CHANGED: only the comment about the row lock)
    │   └── groups/
    │       ├── groups.constants.ts           (CHANGED: six new constants)
    │       ├── groups.module.ts              (CHANGED: NotificationsModule, two controllers, three providers, exports LeadershipService)
    │       ├── leadership.service.ts         (NEW: row lock, makeLeader, promoteNextLeader, archive)
    │       ├── leadership.service.spec.ts    (NEW)
    │       ├── group-members.service.ts      (NEW: member list, leave, remove, handover)
    │       ├── group-members.service.spec.ts (NEW)
    │       ├── group-members.controller.ts   (NEW: four routes)
    │       ├── group-members.controller.spec.ts (NEW)
    │       └── dto/
    │           ├── handover-leadership.dto.ts      (NEW)
    │           └── handover-leadership.dto.spec.ts (NEW)
    └── test/
        └── group-members.e2e-spec.ts         (NEW: 19 tests for the four routes)
```

## Final Folder Structure (After Sessions and My Groups) (ADDED)

This shows only what is **new or changed** after Part 16. Everything else stays as in the trees above. `package.json` did not change.

```text
backend/
├── src/
│   ├── notifications/
│   │   ├── notifications.service.ts      (CHANGED: createMany and the shared toJsonPayload)
│   │   └── notifications.service.spec.ts (CHANGED: 4 new tests)
│   ├── groups/
│   │   ├── groups.module.ts              (CHANGED: MyGroupsController and MyGroupsService)
│   │   ├── my-groups.service.ts          (NEW: the "my groups" list with next_session_at)
│   │   ├── my-groups.service.spec.ts     (NEW)
│   │   ├── my-groups.controller.ts       (NEW: GET /users/me/groups)
│   │   └── my-groups.controller.spec.ts  (NEW)
│   └── sessions/
│       ├── sessions.constants.ts         (NEW: limits, the zone pattern, the "when" words, messages)
│       ├── sessions.module.ts            (CHANGED: NotificationsModule, the controller, the service)
│       ├── sessions.service.ts           (NEW: every session rule, the raw SQL page query)
│       ├── sessions.service.spec.ts      (NEW)
│       ├── sessions.controller.ts        (NEW: ten routes)
│       ├── sessions.controller.spec.ts   (NEW)
│       └── dto/
│           ├── create-session.dto.ts       (NEW)
│           ├── update-session.dto.ts       (NEW)
│           ├── cancel-session.dto.ts       (NEW)
│           ├── mark-attendance.dto.ts      (NEW)
│           ├── list-group-sessions.dto.ts  (NEW)
│           └── sessions-dto.spec.ts        (NEW)
└── test/
    ├── sessions.e2e-spec.ts              (NEW: 23 tests for the ten routes)
    └── my-groups.e2e-spec.ts             (NEW: 3 tests)
```

## Final Folder Structure (After Group Posts) (ADDED)

This shows only what is **new or changed** after Part 17. `package.json` did not change.

```text
backend/
├── src/
│   ├── app.module.ts                     (CHANGED: imports PostsModule)
│   └── posts/
│       ├── posts.constants.ts            (NEW: limits, the 3-pin cap, messages)
│       ├── posts.module.ts               (NEW)
│       ├── posts.service.ts              (NEW: every post rule)
│       ├── posts.service.spec.ts         (NEW)
│       ├── posts.controller.ts           (NEW: seven routes)
│       ├── posts.controller.spec.ts      (NEW)
│       └── dto/
│           ├── create-post.dto.ts        (NEW)
│           ├── update-post.dto.ts        (NEW)
│           └── posts-dto.spec.ts         (NEW)
└── test/
    └── posts.e2e-spec.ts                 (NEW: 13 tests for the seven routes)
```

## Final Folder Structure (After the Notification Bell) (ADDED)

This shows only what is **new or changed** after Part 18. `package.json` did not change.

```text
backend/
├── src/
│   └── notifications/
│       ├── notifications.constants.ts       (NEW: the "unread" words and the 404 message)
│       ├── notifications.module.ts          (CHANGED: the controller)
│       ├── notifications.service.ts         (CHANGED: listMine, countUnread, markRead, markAllRead)
│       ├── notifications.service.spec.ts    (CHANGED: 8 new tests)
│       ├── notifications.controller.ts      (NEW: four routes)
│       ├── notifications.controller.spec.ts (NEW)
│       └── dto/
│           ├── list-notifications.dto.ts    (NEW)
│           └── notifications-dto.spec.ts    (NEW)
└── test/
    └── notifications.e2e-spec.ts            (NEW: 6 tests for the four routes)
```

## Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| `npm run lint` shows a `typescript(unbound-method)` warning in a test | A test passes a class method on its own, for example `DemoController.prototype.closed`, so the lint rule worries it may lose `this`. | If the method never uses `this`, write it as `name(this: void): void {}` (Part 12, Step 60). If it does use `this`, pass an arrow function instead. Keep the lint output at 0 warnings. |
| `POST /groups` gives `400`, `An in-person group needs a location` | `mode` is `in_person` and `location` is missing, empty, or only spaces. | Send a place, for example `"location": "Library room 2"`, or use `"mode": "online"`. |
| `POST /groups` or `PATCH /groups/:id` gives `400`, `The exam date cannot be in the past` | The date is before today (by the server's UTC clock). | Send today or a later day, or `null` for no exam date. An old date that did not change is accepted on edit. |
| `POST /groups` gives `400` with `exam_date must look like YYYY-MM-DD` | The date has a time part, slashes, or the day first. | Send only the day, for example `"exam_date": "2026-12-15"`. |
| `POST /groups` gives `404`, `This subject does not exist` or `This level does not exist` | The id is unknown, or the subject or level is hidden. | Pick an id from `GET /subjects` or `GET /levels`. |
| `PATCH /groups/:id` gives `403`, `Only the group leader can do this` | The person is a member or a stranger, not the leader. | Log in as the leader. The leader is read from `groups.leader_id`. |
| `PATCH /groups/:id` gives `409`, `The group already has more members than this size` | The new `max_size` is smaller than the number of active members (the leader counts too). | Pick a size at least as big as `member_count` on the group page. |
| DBeaver shows `joined_at` or `created_at` as `19:56 +06` when the real Dhaka time was 01:56 | A DBeaver display quirk with `timestamptz` columns. The stored value is right. | Compare with the API reply, which shows UTC (`...Z`). Leave the column out of report screenshots if it confuses readers. |
| `GET /groups/:id` gives `404` for a group that is in the database | The group is removed, deleted (`deleted_at` is filled), or archived and the person is not an active member. | Check `status`, `deleted_at`, and `group_members` in DBeaver. This is on purpose. |
| `POST /groups` gives `429` | More than 10 groups in one minute from one address. | Wait 60 seconds. The reply has a `Retry-After` header. |
| `GET /groups` gives `400`, `The first exam day cannot be after the last exam day` | `exam_from` is later than `exam_to`. | Swap the two days, or send only one of them. |
| `GET /groups` gives `400` with `property ... should not exist` | The address has a key the search does not list, for example `status`. | Use only `q`, `subject_id`, `level_id`, `mode`, `location`, `exam_from`, `exam_to`, `sort`, `page`, and `limit`. |
| `GET /groups` gives `400` for `subject_id` or `level_id` | The value is not a whole number from 1 to `MAX_INT_ID`, or the key was sent twice. | Send one plain number, for example `?subject_id=2`. Leave the key out for "any". |
| A group is in the database but not in `GET /groups` | It is not `active`, it is deleted, or its exam date has passed (by the server's UTC day). | Check `status`, `deleted_at`, and `exam_date` in DBeaver. This is on purpose. The group page (`GET /groups/:id`) still opens a closed group. |
| `GET /groups` gives `200` with `{ "data": [] }` | Nothing matches the filters, or the page is past the last page. | This is not an error. Check `meta.total`, and loosen the filters. |
| `DeprecationWarning: Calling client.query() when the client is already executing a query` in a test run | A query that asks for linked fields (like `subject` or `_count`) runs inside a transaction. Prisma 7 starts several small queries at once on the one transaction connection. | Read with linked fields outside a transaction, as the search does (Part 13, Step 61). To find the line, run `$env:NODE_OPTIONS="--trace-deprecation"` before the tests, then `$env:NODE_OPTIONS=""` after. |
| Postman says `Invalid protocol: get http:` | The word `GET` was pasted into the address box. | Keep `GET` in the dropdown and only the address in the box. |
| `POST /groups/:id/join-requests` gives `409`, `You already have a pending request for this group` | The student already has a pending request for this group. The partial unique index refused the second one (`P2002`). | This is the rule working. Cancel the old request (`POST /join-requests/:id/cancel`) or wait for the leader's answer. |
| `POST /groups/:id/join-requests` gives `409`, `You are already a member of this group` | The person is an active member, or the leader, of the group. | This is the rule working. A person who left or was removed may ask again. |
| `POST /groups/:id/join-requests` gives `404`, `This group does not exist` | The group is closed, archived, removed, deleted, or unknown. Only `active` groups take requests. | Check `status` and `deleted_at` in DBeaver. This is on purpose. |
| A join request route gives `409`, `This group is full` | The active members (the leader counts) have reached `max_size`. A group that is not `active` gives `This group is not open` instead. | Check `max_size`, the active member count in DBeaver. The leader can raise the size with `PATCH /groups/:id`, or reject the request. |
| Approve, reject, or cancel gives `409`, `This request has already been answered` | Only `pending` can change. Approved, rejected, and cancelled are final. | Check `status` in `join_requests`. The student can send a new request if nothing is pending. |
| Approve or reject gives `404`, `This join request does not exist` | The id is unknown, the person is not in the group, or the student's account is suspended or deleted. | Check the id, the login, and the student's `status` in DBeaver. |
| The leader's list or approve gives `403`, `Only the group leader can do this` | The person is a member of the group, but not its leader. | Log in as the leader. The leader is read from `groups.leader_id`. |
| Approve gives `409`, `The server was busy. Please try again` | Two transactions collided on the same group three times in a row. | Click again. The retry helper already tried 3 times. |
| Reject gives `400` and every `field` is `reason` | The reason is missing, shorter than 3 characters after trimming, longer than 500, or not text. | Send a real reason, for example `{ "reason": "We meet only in the evening" }`. |
| Sending a join request gives `429` | More than 10 sends in one minute from one address. Refused duplicates count too. | Wait 60 seconds. The reply has a `Retry-After` header. |
| The leader's list is empty, but a student asked | Only pending requests of active, not deleted students show. The request may be answered, or the student suspended. | Check `status` in `join_requests` and `users` in DBeaver. |
| A student does not see the reason on a request | The reason is shown only when the status is `rejected`. | Check that the request is rejected. This is on purpose. |
| Lint warns `typescript(require-array-sort-compare)` in a test | `.sort()` was used with no compare function. It compares numbers as text. | Use `.sort((a, b) => a - b)` for numbers, like `sortedStatuses` in the join requests e2e file. |
| A member route gives `404` for a group that exists | The person is not an active member. A person who left or was removed counts as a stranger. | Log in as an active member. This is on purpose. |
| Remove or handover gives `403`, `Only the group leader can do this` | The person is a member, but not the leader (`groups.leader_id`). After a handover, the old leader is a normal member. | Log in as the leader. |
| Remove or handover gives `404`, `This person is not an active member of this group` | The target never joined, left, was removed, or has a suspended or deleted account. | Pick a `user_id` from `GET /groups/:id/members`. |
| Remove gives `400`, `The leader cannot remove themselves. Use leave instead` | The leader sent their own id. | Use `POST /groups/:id/leave`. The auto-promote picks the next leader. |
| Remove or handover gives `409`, `Members cannot be changed in an archived group` | The group is `archived`. | This is on purpose. An archived group is history. |
| Handover gives `409`, `This group already has a leader. Please try again` | The one-leader index refused a second active leader (`P2002`). In real use, the two leader records were out of step. | Check `groups.leader_id` and the `leader` rows in `group_members` in DBeaver. They must match. Never drop the index. |
| The leader left, but nobody became the leader | Nobody else was an active member with an active account, so the group was archived. | Check `group_archived` in the reply. This is on purpose. |
| A leadership change seems to hang | Another transaction holds the same group row lock and has not finished, for example a paused debugger. | Finish or stop the other transaction. The lock ends with it. |
| Creating or editing a session gives `400` with `scheduled_at must be a date and time with a time zone` | The time has no zone at the end, for example `2026-12-20T18:00:00`. | Add the zone: `2026-12-20T18:00:00+06:00` for Bangladesh time, or a time in UTC ending with `Z`. |
| Creating a session gives `400`, `The session must start in the future` | The start is now or earlier. On an edit, the time was changed to a past time. | Pick a later time. Sending the old time again with an edit is fine. |
| Creating a session gives `400`, `An online session needs a meeting link`, or `An in-person session needs a location` | The place and link do not match the mode. | Online: send `meeting_link` (an `https://` address) and no `location`. In person: send `location` and no link. |
| Moving a session from online to a room gives `400`, `An in-person session cannot have a meeting link` | The old link is still saved. | Send `"meeting_link": null` in the same edit, together with `mode` and `location`. |
| A session route gives `409`, `This session is no longer scheduled` | The session is completed or cancelled. Both are final. | This is on purpose. Create a new session instead. |
| "Mark as completed" gives `409`, `A session can be marked as completed only after it starts` | The start time has not come yet. | Wait until the start time. To test by hand, move `scheduled_at` into the past in DBeaver first. |
| "I will attend" gives `409`, `Replies close when the session starts` | The start time has passed. | This is on purpose. The leader records who came after "Mark as completed". |
| Marking attendance gives `409`, `Attendance can be marked only after the session is completed` | The session is still `scheduled`. | Press "Mark as completed" first. |
| Marking attendance gives `400`, `Attendance can be marked only for members of this group` | The list names someone who is not an active member and never pressed "I will attend". | Pick the `user_id` values from `GET /groups/:id/members` or from `attendees` on the session page. |
| A session route gives `404`, `This session does not exist`, for a session in the database | The person is not an active member of its group (a stranger, or someone who left or was removed), or the group is removed or deleted. | Log in as an active member. This is on purpose. |
| A person is missing from `attendees` or `attending_count` although their row exists | They left or were removed, or their account is suspended or deleted. Only current active members are counted. | This is on purpose. The row stays as history. |
| The session list shows a running session under "upcoming" | "Upcoming" means "not ended yet" (start plus length). | This is on purpose. Use `?when=past` for ended sessions. |
| The dashboard (`GET /users/me/sessions/upcoming`) is empty, but a group has sessions | The sessions are cancelled or completed, have ended, belong to an archived group, or the person is not an active member there. | Check `status`, `scheduled_at`, `duration_minutes`, and `group_members` in DBeaver. |
| A post route gives `403`, `Only the group leader can post in this group` | The person is a member, and the group's `members_can_post` is off. | The leader turns it on with `PATCH /groups/:id` and `{ "members_can_post": true }`. |
| Editing a post gives `403`, `Only the author can edit this post` | Only the author edits, not even the leader. | The leader can delete the post instead. |
| Pinning gives `409`, `A group can have at most 3 pinned posts. Unpin one first` | Three visible posts of the group are already pinned. | Unpin one with `DELETE /posts/:id/pin`, or delete a pinned post. |
| A post is in the database but not in the list | `deleted_at` is filled (a soft delete), or the author's account is suspended or deleted. | Check `deleted_at` in `group_posts` and `status` in `users` in DBeaver. This is on purpose. |
| A post's `updated_at` changed, but nobody edited it | The post was pinned or unpinned. Prisma updates `updated_at` on every change. | Show `created_at` as the time a post was written. |
| `POST /notifications/:id/read` gives `404` for a notification in the database | It belongs to someone else. | Log in as its owner. This is on purpose, so nobody can find other people's notification ids. |
| The bell list has no notification for the person's own action | The person who acts is never told (for example, the leader who created a session). | This is on purpose. Log in as another member to see it. |
| A list route gives `400` with `property ... should not exist` | The address has a key that the route does not list. | Session list: `when`, `page`, `limit`. Bell list: `unread`, `page`, `limit`. Post list, "my groups", and the dashboard: `page` and `limit` only. |

## Quick Cheat Sheet

| Purpose | Command or action |
|---|---|
| Run only the group e2e tests | `npm run test:e2e -- groups.e2e-spec` |
| Create a group (Postman, logged in) | `POST http://localhost:3000/api/v1/groups` with `title`, `subject_id`, `description`, `mode`, `max_size` |
| See one group (Postman, logged in) | `GET http://localhost:3000/api/v1/groups/1` |
| Edit a group as its leader (Postman, logged in) | `PATCH http://localhost:3000/api/v1/groups/1` with only the fields that change |
| Run only the group service unit tests | `npm run test -- groups.service` |
| Run only the group DTO unit tests | `npm run test -- groups-dto` |
| Search groups (Postman, logged in) | `GET http://localhost:3000/api/v1/groups` |
| Search one subject, nearest exam first (Postman, logged in) | `GET http://localhost:3000/api/v1/groups?subject_id=2&sort=exam_soonest` |
| See the second page of 5 (Postman, logged in) | `GET http://localhost:3000/api/v1/groups?page=2&limit=5` |
| Run only the join request unit tests | `npm run test -- join-requests` |
| Run only the retry helper tests | `npm run test -- run-serializable` |
| Run only the notification tests | `npm run test -- notifications` |
| Run only the join request e2e tests | `npm run test:e2e -- join-requests` |
| Send a join request (Postman, logged in) | `POST http://localhost:3000/api/v1/groups/26/join-requests` with an optional `message` |
| See a group's pending requests as its leader (Postman) | `GET http://localhost:3000/api/v1/groups/26/join-requests` |
| See my own join requests (Postman) | `GET http://localhost:3000/api/v1/users/me/join-requests` |
| Approve, reject, or cancel a request (Postman) | `POST http://localhost:3000/api/v1/join-requests/40/approve`, `.../reject` with a `reason`, or `.../cancel` |
| Run only the member e2e tests | `npm run test:e2e -- group-members` |
| See a group's members (Postman, as a member) | `GET http://localhost:3000/api/v1/groups/26/members` |
| Leave a group (Postman) | `POST http://localhost:3000/api/v1/groups/26/leave` |
| Remove a member as the leader (Postman) | `DELETE http://localhost:3000/api/v1/groups/26/members/7` |
| Hand over leadership (Postman) | `POST http://localhost:3000/api/v1/groups/26/handover` with `{ "new_leader_id": 7 }` |
| Run only the session unit tests | `npm run test -- sessions` |
| Run only the session e2e tests | `npm run test:e2e -- sessions` |
| Plan a session as the leader (Postman) | `POST http://localhost:3000/api/v1/groups/26/sessions` with `title`, `scheduled_at` (with a zone), `duration_minutes`, `mode`, and a `meeting_link` or `location` |
| See a group's upcoming or past sessions (Postman, as a member) | `GET http://localhost:3000/api/v1/groups/26/sessions` or `...?when=past` |
| See one session with who is attending (Postman) | `GET http://localhost:3000/api/v1/sessions/40` |
| Edit, cancel, or complete a session as the leader (Postman) | `PATCH http://localhost:3000/api/v1/sessions/40`, `POST .../cancel` with an optional `cancel_reason`, or `POST .../complete` |
| Press or take back "I will attend" (Postman) | `POST` or `DELETE http://localhost:3000/api/v1/sessions/40/attend` |
| Mark who came as the leader (Postman) | `PUT http://localhost:3000/api/v1/sessions/40/attendance` with `{ "records": [{ "user_id": 3, "attended": true }] }` |
| See my upcoming sessions (Postman) | `GET http://localhost:3000/api/v1/users/me/sessions/upcoming` |
| See my own groups (Postman) | `GET http://localhost:3000/api/v1/users/me/groups` |
| Run only the my groups e2e tests | `npm run test:e2e -- my-groups` |
| Run only the post unit tests | `npm run test -- posts` |
| Run only the post e2e tests | `npm run test:e2e -- posts` |
| Write a post (Postman, as a member) | `POST http://localhost:3000/api/v1/groups/26/posts` with `body` and an optional `title` |
| See a group's posts (Postman, as a member) | `GET http://localhost:3000/api/v1/groups/26/posts` |
| Edit, delete, pin, or unpin a post (Postman) | `PATCH` or `DELETE http://localhost:3000/api/v1/posts/7`, `POST` or `DELETE .../pin` |
| Let members post, as the leader (Postman) | `PATCH http://localhost:3000/api/v1/groups/26` with `{ "members_can_post": true }` |
| Run only the notification e2e tests | `npm run test:e2e -- notifications` |
| See my bell list (Postman) | `GET http://localhost:3000/api/v1/users/me/notifications` or `...?unread=true` |
| See my unread count (Postman) | `GET http://localhost:3000/api/v1/users/me/notifications/unread-count` |
| Mark one or all as read (Postman) | `POST http://localhost:3000/api/v1/notifications/31/read` or `POST http://localhost:3000/api/v1/users/me/notifications/read-all` |

## Rules to Never Forget

- A group's leader always comes from the login cookie on create, and from `groups.leader_id` in the database on edit. Never accept a leader id in the body.
- The group row and the leader's `group_members` row are created in one transaction. Never create one without the other.
- Every change to a group's size runs in a Serializable transaction that counts the active members first.
- A removed group, a deleted group, and an archived group for a non-member all give the same `404` as an unknown id.
- Dates with no time (like `exam_date`) are received and sent as `YYYY-MM-DD` text, so no time zone can move the day.
- Every list route's query DTO extends `PaginationQueryDto`. Never add a number rule to `page` or `limit`. The paging helper fixes a bad value.
- Values in the address are always text. A number filter needs a `@Transform()` that turns plain digits into a number before `@IsInt()` runs. Never turn on automatic number conversion in the global validation pipe, because that would also let `"5"` through in JSON bodies.
- An empty filter value (`?mode=`) means "no filter", never an error.
- The search shows only `active`, not deleted groups whose exam has not passed. The past-exam rule lives inside the query, never in a timed job.
- Every sort ends with the `id` as a tie-break, so pages never repeat or skip a row.
- A search with no match gives `200` with an empty list. Never answer it with `404`.
- Never read linked fields (relations or `_count`) inside a transaction with Prisma 7 and `@prisma/adapter-pg`. Read them outside, like `getGroup()` and `searchGroups()`.
- Every database change that must keep a count or size rule runs through `runSerializable` (`src/common/database/run-serializable.ts`). Never write another retry loop. Never retry an error that is not `P2034`.
- Prisma has no built-in row lock, so a count-then-add rule uses the Serializable level with retry, not raw SQL.
- Never check "is there already a pending request?" in code before the insert. The partial unique index is the check. Catch `P2002` and give the exact message.
- Save a notification inside the same transaction as the action it reports: pass the transaction (`tx`) to `NotificationsService.create`. A failed action then leaves no notification behind.
- The notification payload has only the four known keys. Build it key by key. Never pass an object from a request.
- Only a `pending` join request can change. Approved, rejected, and cancelled are final. A new request is a new row.
- A person who rejoins reuses their old `group_members` row (`upsert`), with `joined_at` set to now. Never create a second row for the same person and group.
- Approve and reject answer a stranger with the request's `404`. A member who is not the leader gets `403`. The leader check runs before the "already answered" check.
- A student's join request reply never holds `reviewed_by`. The leader's list never holds an email. A suspended or deleted student is hidden from the leader's list.
- Read a finished request after its transaction ends, not inside it, so the `pg` driver never warns about parallel queries on one connection.
- In tests, sort numbers with a compare function.
- Part 14 routes: sending gives `201`, the action routes (approve, reject, cancel) give `200`, and sending is limited to 10 per minute.
- Every leadership change goes through `LeadershipService` and `runSerializable`, and locks the group row first. Never change `groups.leader_id` or a `leader` role anywhere else.
- Two raw queries are allowed in a feature, because Prisma has no option for them: the row lock in `leadership.service.ts`, and the page query of the session lists in `sessions.service.ts`, which needs the end time (start plus length). Use `$queryRaw` with backticks and `Prisma.sql` pieces, never `$queryRawUnsafe` with a value from a request, and cast a fixed word to its enum type (`::"GroupMemberStatus"`).
- The old leader always steps down to `member` before the new leader gets the `leader` role, in the same transaction as the `groups.leader_id` change.
- The auto-promote picks the oldest `joined_at`, then the lowest member id, and skips suspended and deleted accounts.
- Catch `P2002` from the one-leader index and give `LEADER_CONFLICT_MESSAGE`. Never drop or weaken the index.
- A member who leaves or is removed keeps their row as history. Never delete a `group_members` row.
- Every member-only check reads `status = active` on each request, so a removed member loses access at once. Never cache membership.
- Every session and post route checks the active membership on each request, so a removed member loses access to sessions and posts at once. A non-member always gets the same `404` as an unknown id.
- A time with a clock (like `scheduled_at`) must carry a time zone. Never accept a time with no zone, because the server clock is UTC.
- A meeting link must be an `https://` address. Never accept another protocol.
- Only a `scheduled` session can change. Completed and cancelled are final. Cancel is the "delete" of a session: never remove a session row.
- Counts and lists of people on a session include only current active members with an active account. Never delete a member's attendance rows when they leave.
- The current leader manages every session and post of the group. `created_by` and `author_id` decide nothing about rights, except that only the author edits a post.
- A notification for a whole group goes through `NotificationsService.createMany()` inside the action's transaction. The person who acted is never told.
- The bell routes take the user id only from `@CurrentUser()`. Another person's notification gives the same `404` as an unknown id.
- Mark a notification as read only with `read_at: null` in the filter, so the first read time is never overwritten.
- Every read of a post uses the shared `VISIBLE_AUTHOR` filter and `deleted_at` empty. Never write a second visibility rule.
- Deleting a post is a soft delete that also takes the pin off. Never hard delete a post.
- A pin count and the pin change run in one Serializable transaction. Never count pins outside the transaction that changes them.
- Member posts, edits, pins, and deletes send no notification. Only a leader post sends `leader_post_created`.
