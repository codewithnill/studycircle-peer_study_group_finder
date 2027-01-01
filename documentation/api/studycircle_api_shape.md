# StudyCircle — API Shape Rules

**What this file is for:** the one rulebook for how every API reply looks: addresses, reply shapes, errors, status codes, fields, and access rules.

**Last change (1 January 2027):** added the request id header (Section 5), the live chat room limit (Sections 6 and 10), the refused restore into a full group (Sections 6 and 8), dashboard days in UTC (Section 8), and the API docs page (Section 9). Before that (1 January 2027): added the reply headers (Section 5), who counts as a member, and the `today` value (Section 8). Before that (1 January 2027): `GET /admin/groups` takes an optional `q` search (Section 8). Before that (29 December 2026): added the chat list tools (search, pin, mute, mark as unread), the notification routes, the two link check routes, and the refusal of the same password on reset (Sections 6 and 8). Before that (29 December 2026), added password reset, password change, email change, and "remember me" (Sections 6, 7, and 8), and the messages inbox with its two live events (Sections 8 and 10). Before that (29 December 2026), added the two contact routes, their limits, and the `503` reply (Sections 6 and 8). Before that (29 December 2026), added the join question routes, their errors, the new join request body, and the retry of a commit conflict (Sections 3, 6, and 8). Before that (29 December 2026), the reports queue takes `status=all`, the admin groups list takes `flagged`, and activity rows have `target_name` (Section 8). Before that (28 December 2026), added the report, moderation, activity log, impact, and review routes with their errors, limits, and hidden fields (Sections 3, 4, 6, 7, 8, and 9). Earlier on the same day: added the dashboard graph route, the admin student routes, the subject search, the course code rules, and `created_at` on your own profile (Sections 6, 7, and 8). Before that (27 December 2026), the first admin routes were built: Section 8 has them, Section 7 lets the admin users table show emails, and Sections 4 and 6 list the admin lists and errors. Before that (26 December 2026), this file was renamed from `studycircle_api_shape_v6.md` and stopped using version numbers. The text below that names v1 to v7 is history.

**Written:** 8 November 2026 (v1)
**Revised:** 20 November 2026 (v6). The profile routes (tracker item 23) were built and checked. Three rules were added: an id in the address that can never be a row id gives `404` (Sections 5 and 6), a suspended or deleted person is hidden from every public view with the same `404` as an unknown id (Sections 6 and 7), and another person's role is not shown on a public profile (Section 7). Section 8 now lists the profile routes. No earlier rule changed. Small edit on 22 November 2026 (no rule changed, the version stays v6): the first list route, the group search `GET /api/v1/groups`, was built. The shared `PaginationQueryDto` now exists (Section 4, and open item 2 in Section 9 is closed). Section 4 now says how number filters and empty values in a query are read, and Section 8 lists the group routes. A second small edit on 22 November 2026 (no rule changed, the version stays v6): the six join request routes were built. Section 2 says that an action which changes an item gives the changed item. Section 3 notes that the duplicate pending request is now answered with its exact message. Section 6 says that action routes give `200`. Section 7 lists the join request fields that are never sent. Section 8 lists the join request routes. Open item 1 in Section 9 is half closed. A third small edit on 16 December 2026 (no rule changed, the version stays v6): the four member routes were built (the member list, leave, remove a member, and hand over leadership). Section 2 says that a membership action gives a small result object. Section 3 notes that a second active leader is answered with its exact message. Section 4 says why the member list has no pages. Sections 6, 7, and 8 list the new status codes, fields, and access rules. Open item 1 in Section 9 is closed. A fourth small edit on 22 December 2026 (no rule changed, the version stays v6): the real-time group chat was built. The cursor style in Section 4 is now built, with the shared cursor helper, and the big ids of the chat travel as text, as Section 5 already said. Section 5 adds the bigint id in the address. Sections 6, 7, and 8 list the new status codes, the hidden messages, and the chat access rules. The new Section 10 describes the live chat events, which follow the same reply shapes as the HTTP routes. Open item 3 in Section 9 is closed. Earlier revision on 19 November 2026 (v5). Two open items were closed: the `429` reply now has a plain sentence, and every top-level `message` now starts with a capital letter, including the auth messages. Section 3, rule 1 now says this. No other rule changed. Earlier revision on 19 November 2026 (v4). The code was checked against this file with 15 auth e2e tests. Three lines were changed on purpose to match the code: a suspended account gives `401`, not `403`; logout is a public route; and the `/api/v1` prefix now lives in `src/app.setup.ts`. No other rule changed. Earlier revision on 12 November 2026 (v3). The Step 5 code was run and checked. No rule was changed. This version updates the status line and adds a note about the address `/`. Small edit on 17 November 2026 (no rule changed, the version stays v3): the related files line now names the current files, the auth routes were checked against these rules, and one open item was added for the `429` message. Earlier revision on 11 November 2026 (v2): the shared code from Step 5 was written, and the small decisions made while writing it were added. No v1 rule was reversed. Some rules were made more exact. A fifth small edit on 23 December 2026 (no rule changed, the version stays v6): group files and the profile and cover photos were built. Sections 6, 7, 8, and 9 list them, and the new Section 11 holds their rules.
**Edited:** 25 December 2026 (the version stays v6): ZIP group files and the duplicate file `409` (Section 11).
**Edited:** 26 December 2026 (the version stays v6): the close, archive, and reopen routes, and the new `409` rules for closed and archived groups and ended sessions (Sections 2, 6, and 8).
**Scope:** Every REST route in the backend. This is a living document. If a rule changes, update this file, update the "Last change" line at its top, and add a row with the date to the change log (Section 12).

> **What this file is:** One rulebook for how every API reply looks from the outside. It has no code. The code in Step 5 and in every feature follows it.
> **If the code and this file disagree:** this file wins. Fix the code, or change this file on purpose.
> **Related files:** `studycircle_database_schema_mvp.md` (tables), `studycircle_fixed_values.md` (fixed words), `studycircle_mvp_3_month_plan.md` (roadmap), `backend_setups/nestjs/` (how the shared code, the auth layer, the profile routes, the group routes, the join request routes, the member routes, the chat, and the e2e tests are set up).
> **Status (28 December 2026):** The code that follows these rules is written and checked. 719 unit tests and 270 e2e tests pass (28 December). The dashboard graph, admin student, and subject search routes have unit tests only. The report, moderation, and review routes are checked by e2e tests. Postman tests 150 to 214 are written but not run yet. The e2e tests use the same app setup as the real server, so they check these rules from the outside: the prefix, the `data` wrapper, the three-key error shape, the snake_case to camelCase key change (`academic_year`), the refusal of an unknown field (`role`), the field names in `errors`, the auth status codes and messages, the `429` reply with its plain sentence and `Retry-After` header, and, since v6, the profile rules: a bad id in the address gives `404`, a suspended or deleted person's public profile gives the same `404` as an unknown id, and no reply shows another person's email or role. The group search (the first list route) is checked by e2e tests too: its page style, the `meta` block, an empty result, an unknown query key, and the number filters. The join request routes are checked by e2e tests on the real test database: the exact `409` for a second pending request, the `429` reply, the `403` and `404` permission replies, and the fact that no reply shows an email or `reviewed_by`. The member routes are checked by e2e tests on the real test database: the `404` for a non-member and for a removed member with their own login, the `403` for a member who is not the leader, the one-leader index broken through a real request (`409` with its exact message), and the fact that no member list shows an email. The chat is checked by e2e tests over real socket connections on the real test database: the origin rule, the login check on connect and on every event, the three-key error replies of every event, the message id as text, the cursor pages of the history with `next_cursor` as text, a refused `before_id`, the `404` for a non-member and for a removed member on their own open connection, the `409` in an archived group, the `429` of the message rate limit, and the fact that no event or reply shows an email. The group routes and the search were also checked by hand in Postman (tests 30 to 48), the join request routes in tests 49 to 60, the member routes in tests 61 to 70, the chat in tests 100 to 116, and the group status rules in tests 139 to 149. If a test shows that a rule here does not work, fix the code, or change this file on purpose.

---

## 1. Base Path

Every route starts with `/api/v1`.

Example: `GET /api/v1/groups`

Why: the version in the path lets us add a `v2` later without breaking old clients. The 3-month plan asks for a versioned API.

The prefix is set once, in one place: the `configureApp()` function in `src/app.setup.ts`. Both `main.ts` and the e2e tests call that function, so the tests see the same prefix as the real server. Controllers do not repeat it.

> **Note:** only addresses that start with `/api/v1` use the reply shapes in this file. A request to `/` never reaches the Nest router, so Express answers it with its own plain "Cannot GET /" page. This is harmless, because the frontend never calls `/`.

---

## 2. Success Replies

Every successful reply is wrapped in `data`. The frontend always reads the same place.

**One item:**

```json
{ "data": { "id": 12, "title": "Beginner Data Structures", "max_size": 8, "exam_date": "2026-12-15" } }
```

**A list** (adds a `meta` block, see Section 4):

```json
{
  "data": [ { "id": 12, "title": "Beginner Data Structures" } ],
  "meta": { "page": 1, "limit": 10, "total": 87, "total_pages": 9 }
}
```

**An action with nothing to send back** (for example logout, or removing a subject of interest): status `200` with

```json
{ "data": null }
```

**An action that changes an item** (for example approve, reject, or cancel a join request, or close, archive, or reopen a group): status `200` with the changed item in `data`, so the frontend can show the new state without asking again. It does not send `null`.

**A membership action** (leave a group, remove a member, hand over leadership): status `200` with a small result object in `data` that says what changed, for example `{ "group_id": 26, "my_status": "left", "new_leader_id": 2, "group_archived": false }` after a leave. The frontend uses it to show who leads now, without asking again. It does not send `null`.

**Files:** a file download is not JSON. It is sent as an attachment (see the safe upload rules in the 3-month plan, Section 4). It is not wrapped in `data`. Errors on the download route still use the error shape below.

---

## 3. Error Replies

Every error has the same three keys. `errors` is a list. It is filled only for bad form input. For every other error it is an empty list.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "email must be a valid email" }
  ]
}
```

A non-form error looks like this:

```json
{
  "status_code": 409,
  "message": "You already have a pending request for this group",
  "errors": []
}
```

Rules:
1. `message` is short and written for a person. It is safe to show on screen. It is a plain sentence that starts with a capital letter, never a code or class name (for example "Too many requests. Please try again later", not "ThrottlerException: Too Many Requests"). Field messages inside `errors` are different: they start with the snake_case field name (rule 4), so they start with a lowercase letter.
2. **SAFETY:** an error never shows a stack trace, a SQL error, a file path, or the database link. A raw database error (like `23505`) must be turned into a friendly message first.
3. **SAFETY:** the login error never says which part was wrong. Use one message for both a wrong email and a wrong password. The code uses "Email or password is not correct". A suspended or deleted account gets the same message.
4. **Field names in `errors`** are written in snake_case, the same as the client sent them. A field inside another object is joined with a dot, for example `address.street_name`. The words inside `message` use the same snake_case name.
5. **Unknown fields:** a request body or query that has a field the route does not list is refused with `400`. This stops someone from sneaking in a field like `role`. Example:

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "role", "message": "property role should not exist" }
  ]
}
```

6. **Broken JSON** in the request body gives `400` with the message "The request could not be understood".
7. **Server problems:** every `5xx` reply says "Something went wrong on our side". The real details go only to the server log, never to the client.
8. **Known database errors** are turned into friendly replies by default:

| Database code | Status | Message |
|---|---|---|
| `P2002` (a unique rule was broken) | `409` | This value is already in use |
| `P2003` (a foreign key rule was broken) | `409` | This item is still linked to other data |
| `P2025` (the row does not exist) | `404` | Not found |
| `P2034` (two transactions collided) | `409` | The server was busy. Please try again |
| Any other code | `500` | Something went wrong on our side |

A service should still catch the cases it knows well (for example a second pending join request) and give an exact message, like the 409 example above. The table above is only the safety net. The join request service does this: it catches `P2002` from the partial unique index and answers with the exact message "You already have a pending request for this group". The group members service does the same for the one-leader index: a `P2002` there is answered with `409` and the exact message "This group already has a leader. Please try again". A `P2034` from a Serializable transaction is retried up to 3 times by a shared helper. A collision inside a raw query (the group row lock) arrives as `P2010`, and the helper treats it the same way. So does a write conflict that is reported only at commit time (`DriverAdapterError` with `TransactionWriteConflict`). Only when the last try also collides does the reply become the `409` above.

---

## 4. Pagination

**Page style** (used by search, the join request lists, users table, groups table, the admin subject and level lists, the groups of one student, the reports queue, the admin activity log, notifications):

| Item | Rule |
|---|---|
| Query names | `page` and `limit` (for example `?page=2&limit=10`) |
| Default `limit` | **10** |
| Maximum `limit` | **50**. A bigger number is cut down to 50. |
| Smallest `page` | 1. A smaller number becomes 1. |
| Biggest `page` | 1,000,000. A bigger number is cut down. This stops a silly number from causing a server error. |
| Bad input | A `limit` below 1 or not a number uses the default (10). A `page` that is not a number uses 1. A repeated value (`?page=1&page=2`) counts as "not a number". |
| Past the last page | The reply has an empty `data` list and the same `meta`. It is not an error. |
| `meta` keys | `page`, `limit`, `total`, `total_pages` |

How the DTO treats them: a list route lists `page` and `limit` in its DTO with `@IsOptional()` only, and no number rule. The pagination helper cleans the values. This is needed because unknown fields are refused (Section 3, rule 5), and because a bad number must be fixed, not refused. The shared `PaginationQueryDto` (`src/common/pagination/pagination-query.dto.ts`) holds both keys. A list route's own query DTO extends it, for example `SearchGroupsDto extends PaginationQueryDto`. A list route with no other filter, like the join request lists, uses `PaginationQueryDto` itself.

**Other values in a query (filters and sorts):**

| Item | Rule |
|---|---|
| Number filters (like `subject_id=5`) | Every value in the address arrives as text. Plain digits are turned into a number, then checked as usual. A word, a decimal, a negative number, a repeated key, or a number above the largest id gives `400` with the field named. A JSON body is different: there, `"5"` written as text is refused. |
| Empty values (like `?mode=`) | An empty value means "no filter", not an error. A search box with only spaces counts as empty too. |
| Fixed choices (like `mode`, `sort`) | Only the listed words are allowed. Anything else gives `400`. |
| No result | Not an error. The reply is `200` with an empty `data` list and `total` 0. |

**Cursor style** (used only by chat history, because chat grows fast and new messages keep arriving):

| Item | Rule |
|---|---|
| Query names | `before_id` and `limit` (load messages older than this id) |
| Default `limit` | 30 |
| Maximum `limit` | 50 |
| `meta` keys | `limit`, `next_cursor` |
| `next_cursor` | A **string** (a message id, which is a bigint), like `"9007"` |
| End of history | `next_cursor` is `null` |

**Built (22 December 2026)** in `src/common/pagination/cursor.ts`, with the shared query shape `CursorQueryDto` in `src/common/pagination/cursor-query.dto.ts`. Any later list that grows fast reuses both.

| Item | Rule |
|---|---|
| Bad `limit` | Fixed, not refused, like the page style: a missing or bad value uses the default (30), and a bigger number is cut down to 50. |
| Bad `before_id` | Refused with `400` and the field named (`before_id must be an id written as digits, like 9007`). It must be plain digits, with no sign and no leading zero, inside the range of a bigint column. A repeated key counts as bad. A wrong cursor is a bug in the caller, and quietly ignoring it would show the wrong items. |
| Unknown keys | Refused with `400`, as Section 3, rule 5 says. Only `before_id` and `limit` are allowed. |
| How the end is found | The server reads one row more than the page holds. When that extra row exists, `next_cursor` is the oldest id on the page. Otherwise it is `null`. |
| Order in the chat history | The newest page comes first, and inside one page the messages are oldest first, so the frontend shows a page top to bottom as it is and puts older pages above it. |
| The reply | `{ "data": [ ... ], "meta": { "limit": 30, "next_cursor": "9007" } }` |

Never return a full table in one reply.

**One list with no pages:** the member list of a group (`GET /api/v1/groups/12/members`) is sent whole, with no `meta` block, because a group holds at most 30 people (`max_size` 2 to 30). It is one group's members, never a full table.

---

## 5. Naming and Format Rules

| Rule | Choice | Why |
|---|---|---|
| JSON keys | `snake_case` (`max_size`, `exam_date`) | Matches the database, the schema file, the fixed values file, and the notification payload keys. |
| Fixed values (enums) | Exact words from `studycircle_fixed_values.md` (`in_person`, `join_request_approved`) | One spelling everywhere. |
| Dates and times | UTC text with milliseconds, like `2026-11-08T10:00:00.000Z` | The frontend shows local time. JavaScript always writes the milliseconds. |
| `exam_date` | Plain date, like `2026-12-15` | The schema stores it as a date only. The global helper cannot tell a date-only field from a date-and-time field, so **each reply shape** (the DTO or serializer of a group) formats `exam_date` as a plain date. |
| IDs | Whole numbers | Decided in week 1 (integer IDs). |
| IDs in the address | A route id (like the `12` in `/users/12/profile`) must be a whole number from 1 to 2,147,483,647 (the largest value of an integer column). Anything else (a word, a decimal, zero, a negative number, a bigger number) gives `404` with the route's own message. | A bad id can never point to a row, so "not found" is the honest answer, and it stops a too-large number from reaching the database and causing a `500`. The check is `ParseIdPipe` (Section 9). |
| Big IDs in the address | A bigint id (like the `9007` in `/messages/9007`) must be a whole number from 1 to 9,223,372,036,854,775,807 (the largest value of a bigint column). Anything else gives `404` with the route's own message. | The same reason as the row above. The check is `ParseBigIdPipe` (Section 9). It gives a real bigint, because a normal JavaScript number cannot hold every bigint id exactly. |
| Big IDs | `messages.id`, `reports.target_id`, `admin_actions.target_id` (all bigint) and the chat `next_cursor` are sent as **strings**, like `"9007"` | JSON cannot carry a bigint safely. The response interceptor does this. Feature code does not. |
| Route names | Plural nouns. Things inside a group sit under the group. | Easy to guess. Example: `/api/v1/groups/12/members`. |
| Actions that are not simple create/read/update/delete | A verb at the end of the route. Example: `POST /api/v1/join-requests/5/approve` | Clear and simple. |
| Route words | lowercase, with a hyphen between words (`join-requests`) | Keeps URLs tidy. |

**How snake_case works with the code:** Prisma and TypeScript use camelCase inside the code (`maxSize`). Small global helpers (built once in Step 5) do the change at the edge of the API:
1. Replies are changed from camelCase to snake_case by the response interceptor, before they are sent.
2. Incoming body and query values are changed from snake_case to camelCase by a global pipe, before the validation pipe runs. Route parameters (like the `12` in `/groups/12`) are not changed.
3. Dates, file bytes, and streams are never touched. Only key names change, never values.
4. **SAFETY:** keys named `__proto__`, `constructor`, or `prototype` are dropped from incoming data. This stops an attack called prototype pollution.
5. **Rule for controllers:** always take the whole body or query as one DTO object, like `@Body() dto` and `@Query() dto`. Never pick one key by name, like `@Query('max_size')`. This way the key change and the validation always run on the whole object.

No feature code should change key names by hand.

**Headers on every reply:** every API reply has `Cache-Control: private, no-store`, errors too, so a browser keeps no copy of private data. The `X-Powered-By` header is turned off. Both are set in `configureApp()`.

**The request id:** every API reply also has `X-Request-Id`, a new random id for each request. The same id is in the server log line, so a problem can be traced. An id sent by the caller is ignored. The frontend is allowed to read this header.

**The request log:** one line per request with the method, path, status, time taken, and request id. **SAFETY:** the query string is cut off, and passwords, cookies, tokens, and request bodies are never logged.

---

## 6. Status Codes

| Code | When to use it |
|---|---|
| `200` | Success (read, update, action). The action routes of a join request (approve, reject, cancel) give `200`, because they act on an item that already exists. Leave, remove a member (a `DELETE`), and hand over leadership give `200` too. Removing a member does not delete the row, so it is never `204`. Deleting a chat message (a soft delete) gives `200` with `{ "id": "9007", "deleted": true }`. |
| `201` | Something was created (register, create group, send join request, send a report, write a review) |
| `400` | Bad input (validation failed, a field the route does not list, or broken JSON). Also an action that makes no sense for the caller: the leader removing themselves, or handing leadership to themselves. An admin change with no fields, a course code with a small letter, and an unknown dashboard `range` are `400` too. So are reporting yourself or your own content, a resolve action that does not fit the kind of report, and a review edit with nothing to change. |
| `401` | Not logged in, the login has expired, or the account is suspended or deleted. A suspended account gets the same reply as "not logged in" on purpose, so a stranger cannot tell the cases apart. |
| `403` | Logged in, but not allowed (for example a student who is not the leader tries to edit a group, or a student calls an admin route). Also suspending or deleting an admin account, and reviewing a session that the person leads, joined too late for, or was marked absent from |
| `404` | Not found. **Also used when a non-member asks for a group's private data** (chat, posts, files, members-only lists). We do not say "it exists but you cannot see it." **Also used** when an id in the address can never be a row id (Section 5), and when someone asks for the public profile of a suspended or deleted person: the reply is the same as for an unknown id. |
| `409` | Conflict (a duplicate pending join request, the group is full, the person is already a member, a join request that was already answered, a member change in an archived group, a chat message sent or deleted in an archived group, a second active leader refused by the database, approving in a group that is not open, editing an archived group, editing a session that has ended, a new session or a new session time in a closed group, a group status change that is not allowed, a subject or level name that already exists, a course code that another subject uses, a second open report on the same thing, a closed report, an account or group that is already in the asked state, a review of a session that is not completed, a second review of one session, a review change in an archived group, restoring an account while one of its groups is full) |
| `413` | The upload is too big (a group file over 10 MB, or a photo over 5 MB) |
| `400`, `409` (join questions) | `400`: an unanswered question, or an answer that is not part of the request. `409`: the questions have changed |
| `503` | An email could not be sent (contact, or the confirm link of an email change). The message stays generic, as in Section 3, rule 7. |
| `400`, `409` (account) | `400`: a link that is unknown, used, or expired, a wrong current password, or a new password or email that equals the current one. `409`: the new email is already registered |
| `409` (chat list) | A fourth pinned chat, or "mark as unread" on a chat with no message |
| `429` | Too many requests (rate limit hit). The chat has its own message limit: 10 messages, and 30 join or leave events, per person in any 10 seconds (Section 10). |
| `500` | Server problem. The message stays generic. |

**Decision (8 November 2026):** non-members get `404`, not `403`, for private group data. This is safer, because it does not confirm that a private group exists. The cost is that it is a little harder to debug. When debugging, check the server log, not the reply.

---

## 7. Fields That Are Never Sent

| Never sent | Why |
|---|---|
| `password_hash` | Never leaves the server. |
| `token_hash` (refresh, password reset, and email change tokens) | Never leaves the server. |
| Another person's `email` | Emails are never shown to other users. This includes the student's details in the leader's list of join requests, which show only `id`, `name`, `department`, and `academic_year`. **One exception:** the admin users table (`GET /admin/users`) shows emails, so the admin can find an account. No other admin route shows an email. |
| `user_id` and the writer's name on a **review**, when the reader is the leader or the admin | The leader must not see who wrote a review (decided in week 1). |
| `stored_name` of a file | The random server name stays private. Downloads go through the membership check route. |
| `avatar_path` and `cover_path` | The names of the photo files stay private. Profile replies send `avatar_url` and `cover_url`, or `null`. |
| `deleted_at` rows | Soft-deleted rows are filtered out and never shown. |
| A suspended person, in any public view | A suspended account is hidden like a deleted one. Its public profile gives the same `404` as an unknown id, so nobody can tell that the account exists. The leader's list of join requests also leaves out requests of a suspended or deleted student. The member list of a group leaves out suspended and deleted members too, and a handover to such a person gives the same `404` as a stranger. |
| Another person's `email` in the member list | The member list shows only `user_id`, `name`, `department`, `academic_year`, `role` (the role inside the group), and `joined_at`. |
| Another person's `role` | A public profile shows no role, so a stranger cannot find the admin account. A person's own profile may show their own role. |
| Hidden subjects (`is_active = false`) | A subject hidden by the admin is not shown on any profile, and adding it gives `404`, the same as an unknown subject. A hidden subject or level cannot be picked for a new group. Old groups keep it. Only the admin lists show hidden rows. |
| Comments of reviews, and any review id or date, in admin replies and in the leader's review list | The admin sees averages and counts only. The leader sees stars and comments only, so nobody can be matched to a review. A member sees only their own review. |
| Who reported something | The reported person never sees a report. Only the admin sees the name of the reporter. |
| Private items of a group in a report | An item the reporter cannot see gives the same `404` as a missing one. The admin sees only the reported item. |
| `reviewed_by` of a join request | The student already knows the leader from the group page. The student's view of a request never holds the leader's id. |
| `review_note` of a join request that is not rejected | The student sees the leader's reason only on a rejected request. |
| Chat messages of a suspended or deleted account | Hidden from the history and refused on delete with the same `404` as an unknown id, the same rule as posts. Messages of a person who left or was removed stay visible, with their name. |
| A token, a password hash, or an email in any chat event | The login travels only in the HttpOnly cookie of the socket handshake. A chat message shows only the author's `id` and `name`. |

**How to enforce it:** every route sends its reply through a response shape (a DTO or serializer) that lists only the safe fields. Never send a raw Prisma object.

---

## 8. Who Can Call What (Reminder)

The shape of the reply does not decide access. The server checks every request.

1. Public routes: register, login, refresh, logout, and the three email link routes of rule 17. Logout is public on purpose, so a person can log out even after the access token has expired. The health check `GET /api/v1` is public too, and so is the visitor contact route `POST /contact` (rule 16).
2. Student routes: need a valid login. The report route (item 13) and the review routes (item 14) are for the `student` role only, so the admin gets `403`.
3. Leader routes: need a valid login **and** to be the active leader of that group (checked in the service, not only in a guard).
4. Admin routes: need a valid login **and** the `admin` role. Logged out gives `401`, and a student gets `403` with `You do not have permission to do this`. See the table below this list.
5. Group space routes (chat, posts, files, members list): need an **active** member of that group. A removed member loses access at once.
6. Profile routes: need a valid login. The routes that change data use `me` in the address (`PATCH /users/me`, `POST /users/me/subjects`, `DELETE /users/me/subjects/5`) and never a user id, so a person can only change their own profile. The user id always comes from the login cookie. Any logged-in person may read another person's public profile (`GET /users/12/profile`). The reply of your own profile also has `created_at`, the day the account was made. A public profile does not.
7. Group routes: need a valid login. Any logged-in person may search groups (`GET /groups`) and open a group page (`GET /groups/12`). Search shows only active groups whose exam date has not passed. Only the leader may change a group (`PATCH /groups/12`), as rule 3 says. An archived group cannot be changed (`409`). Only the leader may close, archive, or reopen it (`POST /groups/12/close`, `/archive`, `/reopen`, no body). A member who is not the leader gets `403`, and a non-member gets `404`.
8. Join request routes: need a valid login. Any logged-in student may send a request to an active group (`POST /groups/12/join-requests`) and may list or cancel only their own requests (`GET /users/me/join-requests`, `POST /join-requests/5/cancel`). The student id always comes from the login cookie. Only the leader of the group may list its pending requests (`GET /groups/12/join-requests`) and approve or reject them (`POST /join-requests/5/approve`, `POST /join-requests/5/reject`). On these leader routes, a member who is not the leader gets `403`, and a non-member gets `404`. Only a `pending` request can change.
9. Member routes: need a valid login. Only an active member may read the member list (`GET /groups/12/members`) and leave (`POST /groups/12/leave`). Only the leader may remove a member (`DELETE /groups/12/members/7`) and hand over leadership (`POST /groups/12/handover` with `{ "new_leader_id": 7 }`). A member who is not the leader gets `403`, and a non-member gets `404`, including a person who left or was removed. A removed member loses access at once, because every check reads the member row on each request. When the leader leaves, the longest-standing active member becomes the leader in the same transaction, and when nobody is left, the group is archived. A group always has exactly one active leader while people are inside it.
10. Chat routes and the chat gateway: need a valid login. Only an active member may join a group's live room, send a message, and read the history (`GET /groups/12/messages`). A non-member gets `404`, including a person who left or was removed. A removed member loses access at once: every open connection of that person leaves the group room and gets the `removed_from_group` event, and the history route reads the member row on each request. Only the author or the leader may delete a message (`DELETE /messages/9007`). Another member gets `403`. An archived group can be read, but it takes no new messages and no deletes (`409`). The global HTTP guards do not run on socket events, so the gateway checks the login on connect and on every event itself (Section 10).
11. Group file routes: need a valid login and an active membership. The uploader or the leader may delete a file. A non-member or removed member gets `404`.
12. Photo routes: need a valid login. A person changes only their own photos (`me` in the address). Any logged-in person may view a photo. A suspended or deleted account's photos give `404`.
13. Report route: `POST /reports` (`target_type`, `target_id`, `reason`, optional `details` up to 1000 characters, required when the reason is `other`). Limit: 10 per 10 minutes. A student can report only what they can see: an active student, a group that is not removed (an archived one only by its members), and a message, post, or file of a group where they are an active member. Success is `201` with the report. Errors: `400` `You cannot report yourself or your own content`, `404` `What you are reporting does not exist`, `409` `You already reported this, and an admin has not answered yet`.
14. Review routes: need an active membership, or the reply is `404`. `POST /sessions/12/reviews` (`rating` 1 to 5, optional `comment` up to 500, 10 per minute, `201`), `GET /sessions/12/reviews`, and `PATCH /reviews/5` (20 per minute, `200`). Only a `completed` session takes reviews, from a member who joined before the session time and was not marked absent. The current leader and the creator of the session cannot review it. The leader's `GET` gives `session_id`, `average_rating`, `review_count`, and `reviews` (`rating`, `comment`). A member's `GET` gives `session_id` and `my_review` (`null` before they write one). A review is never deleted. An archived group is read only.

15. Join question routes: need a valid login. `GET /groups/12/join-questions` is for the leader, or a student who can ask to join right now. A member who is not the leader gets `403`. A closed, archived, or unknown group gives `404`, a full group `409` `This group is full`, and a pending request `409` `You already have a pending request for this group`. The leader sets the list with `questions` (up to 5 texts, 5 to 200 characters) in `POST /groups` and `PATCH /groups/12`; leaving it out changes nothing, and `[]` removes all. `POST /groups/12/join-requests` takes `{ "answers": [{ "question_id": 1, "answer": "..." }] }`, one for each question. `message` is refused. Errors: `409` `The questions have changed. Please reload`, `400` `Please answer every question. Reload the page if the questions changed`. `PATCH /join-requests/5/answers` (`{ "answers": [{ "id": 9, "answer": "..." }] }`, 10 per minute, `200`) is for the student of a pending request only. Errors: `400` `This answer is not part of this request`, `404` `This join request does not exist`, `409` `This request has already been answered`. The student view and the leader view of a request hold `answers` (`id`, `question`, `answer`).

16. Contact routes: `POST /contact` is public (`name` 2 to 100, `email`, `subject` 3 to 150, `message` 1 to 1000). `POST /contact/me` is for the `student` role (`subject`, `message`), and the name and email come from the login, so sending them gives `400`. A logged-out person gets `401` there, and the admin `403`. Success is `200` with `{ "data": null }`. Each route allows 3 calls in 10 minutes. A hidden field, `fax`, catches bots: when it is filled, the reply is the same success and nothing is sent. When the email cannot be sent, the reply is `503` with `Something went wrong on our side`.

17. Account routes, all under `/auth`, all answering `200`. `POST /auth/forgot-password` (public, `email`, 3 calls in 10 minutes) always gives `{ "data": null }`, so nobody learns which emails exist. A link is mailed only for a live, active account. `POST /auth/reset-password` (public, `token`, `password`, 5 in 10 minutes) ends every login of the person. `POST /auth/change-password` (login, `current_password`, `new_password`, 5 in 10 minutes) ends every other login and sets new cookies for this device. `POST /auth/change-email` (login, `new_email`, `current_password`, 3 in 10 minutes) mails a link to the new address and a notice to the old one. `POST /auth/confirm-email-change` (public, `token`, 5 in 10 minutes) changes the address, ends every login, and clears the cookies. New passwords follow the register rules. A reset with the current password is refused (`400`, field `password`), and the link stays usable. `POST /auth/reset-password/check` and `POST /auth/confirm-email-change/check` (public, `token`, 20 in 10 minutes) only say whether a link still works: `200` with `null`, or `400`. They do not use up the link. A link works once, for 30 minutes. An access token on another device can still work for up to 15 minutes. Messages: `This link is not valid or has expired. Please ask for a new one`, `The current password is not correct` (`400`, not `401`), `The new password must be different from the current one`, `The new email must be different from the current one`, `This email is already registered` (`409`).

18. Remember me: `POST /auth/login` takes an optional `remember_me` (`true` or `false`, missing means `false`). With `true` the login cookies stay after the browser closes, and the refresh token works for 7 days. Otherwise the cookies end with the browser, and the refresh token works for 1 day. Refresh and password change keep the choice.

19. Inbox routes: need a valid login. `GET /users/me/inbox` (`page`, `limit`) lists the person's active and closed groups. The optional `search` (up to 100 characters) looks in the group name. Pinned chats come first, then the newest message, and groups with no message last. Each row has `group_id`, `title`, `status`, `last_message` (`id`, `body`, `created_at`, `author` with `id` and `name`, or `null`), and `unread_count`. `GET /users/me/inbox/unread-count` gives `{ "unread_count": 3 }`. `POST /groups/12/messages/read` (no body, `200` with `group_id` and `unread_count` 0) marks the chat as read, for an active member only, else `404`. Unread means a visible message of another person, written after the member joined and after the last read one. Each row also has `my_role`, `is_muted`, and `is_pinned`. A muted chat does not count in the header number. `POST /groups/12/messages/unread` marks a chat as unread. `GET`, `POST`, and `DELETE /groups/12/mute` read, set, and remove the mute. `POST` and `DELETE /groups/12/pin` set and remove the pin, at most 3 (`You can pin up to 3 chats. Unpin one first`). All need an active member, else `404`, and answer `200`.

20. Notification routes: need a valid login, and work only on the person's own notifications, else `404`. `GET /users/me/notifications` (`page`, `limit`, optional `unread=true`) and `GET /users/me/notifications/unread-count`. A `join_request_received` row also has `actor_id`, the student who asked. `POST /notifications/5/read` and `POST /notifications/5/unread` (60 per minute, `200` with the notification), `DELETE /notifications/5` (60 per minute, `200` with `id`), and `POST /users/me/notifications/read-all` (10 per minute, `200` with `updated_count`).

21. Member counts: `member_count`, `seats_left`, the "This group is full" check, and the size check count only active members whose account is active and not deleted, the same people as the member list. `seats_left` is never below 0.

22. The viewer's day: `POST /groups` and `PATCH /groups/12` (body) and `GET /groups` (query) take an optional `today` (`YYYY-MM-DD`). It decides whether an exam date has passed. It is used only when it is at most one day from the UTC day, otherwise the UTC day is used. A wrong shape gives `400` on the field `today`.

**Admin routes.** Limits per minute: 60 for reads, 20 for changes.

| Route | Success |
|---|---|
| `GET /admin/dashboard` | `200` with `total_users`, `active_groups`, `sessions_this_week`, `open_reports`. The week runs from Sunday 00:00 UTC |
| `GET /admin/dashboard/trends` (`range`: `1m`, `3m`, or `12m`, default `12m`) | `200` with `range`, `bucket`, `totals`, `points`, `group_status`, `top_subjects`. Days, weeks, and months are counted in UTC |
| `GET /admin/users` (`page`, `limit`, `q`, `role`, `status`) | `200`, newest first, with `meta` |
| `GET /admin/users/12` | `200` with the person's details, `subjects`, `stats`, and `attendance_by_month`. No email |
| `GET /admin/users/12/groups` (`page`, `limit`) | `200`, newest joined first, with `meta` |
| `GET /admin/groups` (`page`, `limit`, `q`, `status`, `subject_id`, `flagged`: `true` or `false`) | `200`, newest first, with `meta`. `q` (at most 255 characters) searches the title, the topic, and the leader's name, capitals ignored |
| `GET /admin/subjects` (`page`, `limit`, `q`) | `200` with `meta`, hidden rows included. `q` searches the name, category, and course code, capitals ignored |
| `GET /admin/levels` (`page`, `limit`) | `200` with `meta`, hidden rows included |
| `POST /admin/subjects` (`name`, optional `category`, `course_code`) | `201` with the subject |
| `POST /admin/levels` (`name`, `description`, optional `sort_order`) | `201` with the level |
| `PATCH /admin/subjects/5`, `PATCH /admin/levels/2` (only what changes, `is_active` hides or shows) | `200` with the changed row |
| `GET /admin/reports` (`page`, `limit`, `status` default `open`, `all` for every status, `target_type`, `reason`) | `200`, oldest first, with `meta` |
| `GET /admin/reports/3` | `200` with the report, the reporter, and the reported item (`target`) |
| `POST /admin/reports/3/resolve` (`action`: `none`, `remove_content`, `suspend_user`, or `remove_group`, and `note`) | `200` with `id`, `status`, `action`, `closed_report_ids` |
| `POST /admin/reports/3/dismiss` (`note`) | `200` with `id`, `status` |
| `POST /admin/users/12/suspend` (`reason`), `POST /admin/users/12/unsuspend` | `200` with `id`, `status`. Unsuspend gives `409` when a group of this person is full (the message names the groups), and the account stays suspended. A group never goes over its size |
| `DELETE /admin/users/12` (`reason`) | `200` with `id`, `deleted` |
| `POST /admin/groups/12/remove` (`reason`), `POST /admin/groups/12/restore` | `200` with `id`, `status` |
| `POST /admin/groups/12/flag` (`reason`), `POST /admin/groups/12/unflag` | `200` with `id`, `is_flagged` |
| `GET /admin/actions` (`page`, `limit`, `action`, `target_type`) | `200`, newest first, with `meta`. Each row has `target_name` (text, or `null`) |
| `GET /admin/impact` | `200` with `first_join`, `reply_rate`, `repeat_groups`, `reviews` |
| `GET /admin/groups/12/reviews` | `200` with `group_id`, `average_rating`, `review_count` |
| `GET /admin/groups/12/join-questions` | `200` with `id` and `question`, in order. View only |

`target_name` is a user name, a group, post, or file title, "Message by" and the writer's name, or a subject or level name. It never holds message text or an email.

A `note` and a `reason` have 1 to 500 characters. Resolving a report also closes the other open reports on the same thing. Suspending and deleting end every saved login and every chat connection, and a group the person leads passes to the longest-standing member. Removing a group sends `removed_from_group` to every connection in its chat room. A delete cannot be undone.

| Status | Moderation message |
|---|---|
| `400` | `This action cannot be used on this kind of report` |
| `403` | `An admin account cannot be suspended or deleted` |
| `404` | `This report does not exist`, `This profile does not exist`, or `This group does not exist` |
| `409` | `This report is already closed` |
| `409` | `This account is already suspended` or `This account is not suspended` |
| `409` | `This group is already removed`, `This group is not removed`, `This group is already flagged`, or `This group is not flagged` |

A subject or level is never deleted. Duplicate names are refused, capitals ignored. Every real change writes one `admin_actions` row in the same transaction.

The student routes give `404` with `This profile does not exist` for an unknown or deleted person. A suspended person is shown to the admin, with no photo addresses. This is the one view that shows a suspended person.

| Status | Course code message |
|---|---|
| `400` | `Use capital letters in the course code, for example CSC3215.` (under `course_code` in `errors`) |
| `409` | `A subject with this course code already exists, for example CSC3240 is used by Operating Systems.` (the real code and name) |

---

## 9. How This Is Enforced in Code (Step 5)

| Piece | Job | Where |
|---|---|---|
| Global prefix `api/v1` | Sets the base path. | `src/app.setup.ts` (only here, inside `configureApp()`, which `main.ts` and the e2e tests call) |
| Snake-to-camel pipe | Changes incoming body and query keys to camelCase. It runs **before** the validation pipe. | `src/common/pipes/snake-to-camel.pipe.ts` |
| Validation pipe | Checks every input with class-validator. Removes unknown fields and refuses them with `400`. Builds the `errors` list with snake_case names. | `src/common/pipes/validation-pipe.factory.ts` |
| Response interceptor | Wraps every success reply in `data`, adds `meta` for lists, turns bigint into strings, turns dates into UTC text, changes keys to snake_case, and skips file downloads. | `src/common/interceptors/response.interceptor.ts` |
| Exception filter | Turns every error into the error shape in Section 3. Hides real details of server problems. | `src/common/filters/all-exceptions.filter.ts` |
| Case converter | The helper that changes key spelling in both directions. | `src/common/utils/case-converter.ts` |
| Pagination helper | Reads `page` and `limit`, applies the default and maximum, and builds `meta`. | `src/common/pagination/pagination.ts` |
| Shared page query DTO | Lists `page` and `limit` as allowed query keys. Every list route's query DTO extends it. | `src/common/pagination/pagination-query.dto.ts` |
| Fixed-word constants | The fixed `varchar` lists from `studycircle_fixed_values.md`, Part B. | `src/common/constants/` |
| Safe id pipe | Checks an id in the address (Section 5) and gives `404` with the route's message when it can never be a row id. It runs after the global pipes, which have already turned the text into a number. | `src/common/pipes/parse-id.pipe.ts` |
| Serializable retry helper | Runs database work in a Serializable transaction and runs it again after a collision (`P2034`, or a write conflict inside a raw query), up to 3 tries. Approve and reject use it, so a group can never go over its size. Leave, remove, and handover use it too. | `src/common/database/run-serializable.ts` |
| Leadership service | Locks the group row (`FOR UPDATE`) during a member change, changes `groups.leader_id` and both member roles together, and runs the auto-promote. The admin code uses it too, when a leader is suspended or deleted. | `src/groups/leadership.service.ts` |
| Cursor helper and cursor query DTO | Reads `before_id` and `limit`, reads one extra row, and builds `meta` with `next_cursor` as text (Section 4). The response interceptor sends a cursor page as `data` and `meta`. | `src/common/pagination/cursor.ts`, `src/common/pagination/cursor-query.dto.ts` |
| Safe bigint id pipe | Checks a bigint id in the address (Section 5) and gives `404` with the route's message when it can never be a row id. | `src/common/pipes/parse-big-id.pipe.ts` |
| Storage service | Saves, opens, and removes private files under random names. Group files and photos both use it. | `src/storage/storage.service.ts` |
| File content and name checks | Check the real content of an upload and clean its name. | `src/files/file-content.ts`, `src/files/file-name.ts` |
| Photo cleaner | Turns a PNG or JPEG into a fixed-size JPEG without hidden data. | `src/users/photos/photo-image.ts` |
| Chat adapter | Lets only `FRONTEND_URL` open a socket connection (a missing `Origin` is refused too), turns off the served client script, and caps one packet at 64 KB. It is set in `configureApp()` with the same origin as CORS. | `src/chat/chat-io.adapter.ts` |
| Chat payload reader and error replies | Do the jobs of the snake-to-camel pipe, the validation pipe, and the exception filter for socket events, with the same key spelling, the same `errors` list, and the same three keys. | `src/chat/chat-payload.ts`, `src/chat/chat-errors.ts` |

**Open items to confirm after testing:**
1. Prisma error codes with the PostgreSQL adapter. Break each of the two partial indexes with a real request and check which code comes back. The table in Section 3, rule 8 is the expected result. **Half closed (22 November 2026):** the pending-request index was broken with a real request. The database gave `P2002`, and the join request service answered `409` with the exact message "You already have a pending request for this group". **Closed (16 December 2026):** the one-leader index was broken with a real handover request, after the two leader records were pushed out of step by hand. The database gave `P2002`, and the group members service answered `409` with the exact message "This group already has a leader. Please try again". Nothing was saved.
2. **Closed (22 November 2026).** The shared `PaginationQueryDto` was built with the group search, the first list route (Section 4).
3. **Closed (22 December 2026).** The cursor helper was built with the chat history (Section 4).
4. **Closed (19 November 2026).** The `429` reply from the rate limit had the message `ThrottlerException: Too Many Requests`. The exception filter now gives every `429` the plain sentence "Too many requests. Please try again later", with an empty `errors` list. The `Retry-After` header (for example `60`) is still sent, because the filter never touches headers. A unit test and an e2e test check both.
5. The auth messages were checked in Postman on 17 November 2026 and again by the auth e2e tests on 19 November 2026. They follow the error shape: `409` for a duplicate email, `400` with `property role should not exist`, one general `401` for every login failure, and `401` for a suspended account. **Closed (19 November 2026):** they started with a lowercase letter. They now start with a capital letter, to match Section 3, rule 1: "Email or password is not correct", "Please log in to continue", "The session is not valid. Please log in again", and "This email is already registered".

**The API docs page.** Swagger UI (a web page that lists every route and lets you try it) is at `http://localhost:3000/api/docs`, and the same list as data is at `/api/docs-json`. There is no `/api/v1` prefix. The texts are in `src/docs/`. A new route gets its entry in `src/docs/api-routes.ts`.

**SAFETY:** the page is on only when `SWAGGER_ENABLED` is `"true"` and `NODE_ENV` is not `production`. Use it only on your own computer.

---

## 10. Live Chat Events (Socket.IO)

The live chat is not a REST route, but it follows the same reply rules. Socket events do not pass through the global pipes, the response interceptor, or the exception filter, so the chat code builds the same shapes itself.

| Item | Rule |
|---|---|
| Address | `http://localhost:3000/chat` (the Socket.IO namespace `/chat`, client version 4). There is no `/api/v1` prefix, because it is not a REST route. |
| Who may connect | Only from `FRONTEND_URL` (the `Origin` header must match exactly, and a missing one is refused), and only with a valid HttpOnly `access_token` cookie of an active account. |
| A refused connection | `connect_error` with the message `Please log in to continue` and `data` holding `{ "status_code": 401, "message": "...", "errors": [] }`. A wrong origin is refused before the login is read. |
| Keys | snake_case, the same as the REST replies (Section 5). |
| Message ids | Text, like `"9007"`, because they are bigint (Section 5). |
| Times | UTC text with milliseconds (Section 5). |
| A reply to a client event (an "ack") | Success: `{ "data": ... }`. An error: the three keys of Section 3, with the same sentences as the HTTP routes (for example `404` with `This group does not exist`). Unknown keys are refused with `400` and `property ... should not exist`. |
| The login on an open connection | Checked again on every event (the token expiry and the account state). A `401` closes the connection. At the token's expiry time the server sends `session_expired` and closes the connection, and the frontend refreshes the login over HTTP and connects again. |

**Client events** (each one may pass an ack function as its last argument):

| Event | Data | Success reply |
|---|---|---|
| `join_group` | `{ "group_id": 26 }` | `{ "data": { "group_id": 26 } }` |
| `leave_group` | `{ "group_id": 26 }` | `{ "data": { "group_id": 26 } }` |
| `send_message` | `{ "group_id": 26, "body": "Hi" }` (1 to 2,000 characters after trimming) | `{ "data": <the message> }` |

**Server events:**

| Event | Who gets it | Data |
|---|---|---|
| `new_message` | Every connection in the group room, the sender's too | `{ "id": "9007", "group_id": 26, "body": "Hi", "author": { "id": 2, "name": "Anika Rahman" }, "created_at": "2026-12-22T13:20:00.000Z" }` |
| `message_deleted` | Every connection in the group room | `{ "id": "9007", "group_id": 26 }` |
| `removed_from_group` | Every connection of the removed person, or of everyone in the room when an admin removes the group | `{ "group_id": 26 }` |
| `inbox_message` | Every connection of every active member of the group, also with no chat open, the sender's too | `{ "group_id": 26, "group_title": "DBMS Final", "message": <the message> }` |
| `inbox_changed` | The reader's own connections after "mark as read", or every active member after a deleted message | `{ "group_id": 26 }` |
| `session_expired` | One connection whose token ran out | `{ "status_code": 401, "message": "Please log in to continue", "errors": [] }` |

A message in the history (`GET /groups/12/messages`) has exactly the same keys as `new_message`, so the frontend shows both with one piece of code.

**The message rate limit:** 10 `send_message` attempts per person in any 10 seconds, counted by user id, refused attempts included. The 11th gets `{ "status_code": 429, "message": "Too many requests. Please try again later", "errors": [] }`, and the connection stays open.

**The room event limit:** 30 `join_group` and `leave_group` attempts together per person in any 10 seconds. The 31st gets the same `429` reply, and the connection stays open.

---

## 11. Files and Photos

**Uploads** are `form-data`, not JSON. The file is in the field `file`. Keys are still `snake_case`.

| Route | Success |
|---|---|
| `POST /groups/12/files` (`file`, optional `title` up to 150, `description` up to 500) | `201` with the file |
| `GET /groups/12/files` | `200`, newest first, pages with `meta` |
| `GET /files/5/download` | `200`, the file itself as an attachment |
| `DELETE /files/5` | `200` with `{ "data": { "id": 5, "deleted": true } }` |
| `PUT /users/me/avatar`, `PUT /users/me/cover` | `200` with `avatar_url` or `cover_url` |
| `DELETE /users/me/avatar`, `DELETE /users/me/cover` | `200` with `{ "data": null }` |
| `GET /users/12/avatar`, `GET /users/12/cover` | `200`, a JPEG picture |

**A file in a reply:** `id`, `group_id`, `title`, `description`, `original_name`, `mime_type`, `size_bytes`, `uploader` (`id`, `name`), `can_delete`, `created_at`.

**Errors**

| Status | Message |
|---|---|
| `400` | Please choose a file to upload |
| `400` | The file is empty |
| `400` | Only PDF, PNG, JPEG, DOCX, PPTX, TXT and ZIP files are allowed |
| `400` | This ZIP file is damaged or cannot be read |
| `400` | ZIP files with a password are not allowed |
| `400` | A ZIP file cannot hold another ZIP or archive |
| `400` | A ZIP file cannot hold programs or scripts |
| `400` | The file content does not match its name ending |
| `403` | Only the uploader or the group leader can delete this file |
| `404` | This file does not exist |
| `409` | Files cannot be changed in an archived group |
| `409` | This file is already in this group as "name of that file" |
| `400` | Please choose a photo to upload |
| `400` | Only PNG and JPEG photos are allowed |
| `400` | This photo could not be read. It may be damaged or too large in pixels |
| `404` | This photo does not exist |
| `413` | File too large |

**Limits per minute:** 10 file uploads, 20 file deletes, 5 uploads for each photo route, 300 photo views.

**Headers:** downloads and photos are sent with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`.

---

## 12. Change Log

| Version | Date | Change |
|---|---|---|
| v1 | 8 November 2026 | First version. Base path `/api/v1`, snake_case keys, default `limit` 10, maximum 50, `404` for non-members. |
| v2 | 11 November 2026 | Added `admin_actions.target_id` and chat `next_cursor` to the string IDs. Dates now written with milliseconds. `exam_date` is formatted by each reply shape. Added pagination input rules (bad values, biggest page, past the last page) and the DTO rule for `page` and `limit`. Added error rules: snake_case field names, unknown fields give `400`, broken JSON gives `400`, `5xx` messages are generic, and the database error table. Added the controller rule (whole DTO, never one key by name), the prototype pollution note, and the file locations in Section 9. |
| v3 | 12 November 2026 | The Step 5 code was run and checked. No rule changed. Updated the status line. Added a note in Section 1 that `/` is answered by Express with a plain page and is not in the error shape. The related file is now `nestjs_setup_v4.md`. |
| v4 | 19 November 2026 | Matched three lines to the code on purpose. A suspended account is now listed under `401`, not `403` (Section 6). Logout and `GET /api/v1` are listed as public routes (Section 8). The prefix now lives in `src/app.setup.ts` (Sections 1 and 9). Section 3, rule 3 names the real login message. The status line now says which rules the auth e2e tests check. The related file is now `nestjs_setup_v9.md`. |
| v5 | 19 November 2026 | Closed open items 4 and 5 in Section 9: the `429` reply now says "Too many requests. Please try again later", and the auth messages start with a capital letter. Section 3, rule 1 now says that every top-level `message` is a plain sentence with a capital first letter, and that field messages start with the field name. Section 3, rule 3 shows the new login message. The related file is now `nestjs_setup_v10.md`. |
| v6 | 20 November 2026 | Added three rules from the profile routes (tracker item 23): an id in the address that is not a whole number from 1 to 2,147,483,647 gives `404` (Sections 5 and 6), a suspended or deleted person is hidden from public views with the same `404` as an unknown id, and a public profile shows no role and no hidden subject (Section 7). Section 8 lists the profile routes and the `me` rule. Section 9 lists the safe id pipe. The status line now says 163 unit tests and 44 e2e tests. The related file is now `nestjs_setup_v11.md`. |
| (none) | 26 December 2026 | Renamed the file to `studycircle_api_shape.md` and stopped using version numbers. No API rule changed. New rows show only the date. |
| (none) | 27 December 2026 | Added the admin routes (Section 8), the one email exception for the admin users table (Section 7), and the admin `400` and `409` cases (Section 6). |
| (none) | 28 December 2026 | Added the dashboard graph route, the admin student routes, the subject search, the course code rules, and `created_at` on your own profile (Sections 6, 7, and 8). |
| (none) | 28 December 2026 | Added the report, moderation, activity log, impact, and review routes, their errors and limits, the hidden review and report fields, and the retry of a raw query collision (Sections 3, 4, 6, 7, 8, 9, and 10). |
| (none) | 29 December 2026 | Added `status=all` to the reports queue, the `flagged` filter to the admin groups list, and `target_name` to the activity log (Section 8). |
| (none) | 29 December 2026 | Added the join question routes and errors, the new join request body, the admin view route, and the commit conflict retry (Sections 3, 6, and 8). |
| (none) | 29 December 2026 | Added the two contact routes, their limits, and the `503` reply (Sections 6 and 8). |
| (none) | 29 December 2026 | Added the account routes, "remember me", the inbox routes, and the two inbox events (Sections 6, 7, 8, and 10). |
| (none) | 29 December 2026 | Added the chat list tools, the notification routes, the link check routes, and the same password refusal (Sections 6 and 8). |
| (none) | 1 January 2027 | Added the `q` search of `GET /admin/groups` (Section 8). |
| (none) | 1 January 2027 | Added the reply headers, the member counting rule, and the `today` value (Sections 5 and 8). |
| (none) | 1 January 2027 | Added the request id header and the request log, the chat room event limit, the refused restore into a full group, dashboard days in UTC, and the API docs page (Sections 5, 6, 8, 9, and 10). |
