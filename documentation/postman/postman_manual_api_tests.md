# StudyCircle — Postman Manual API Tests

**Tests done up to:** test 149, on 26 December 2026.
**Next test number:** 150.

## 1. What This File Is

This is one living file. It does two jobs.

1. **A guide to repeat the tests.** Every test has a number, what it is for, the method and URL, the JSON body, the manual steps, the expected reply, and the cleanup SQL. Use it when you want to run a test again.
2. **A record of the tests.** The log in Section 6 shows which tests were done and on which day. When more tests are done, add them to the log and keep counting. Do not start again from 01.

The file has no version number. It changes only by adding tests and dates.

## 2. How to Use This File in Any Chat

Use this section when a new chat must continue the API tests.

**What to attach to the new chat:**
1. This file (`postman_manual_api_tests.md`).
2. The newest `studycircle_api_shape_v6.md` (the reply rules), or a newer one.
3. `studycircle_database_schema_mvp_v5.md` and `studycircle_fixed_values.md`.
4. The setup files in `documentation/backend_setups/` (the `postgresql`, `prisma`, and `nestjs` folders).

**Rules for the chat (Claude):**
1. Read the log in Section 6. Find the highest test number. Continue from the next number.
2. Give **one test at a time**. For each test, give only the method and URL, the JSON body, the manual steps, and the expected output. Wait for the person to paste the real output. Then check it against the expected output.
3. Never ask for or show real tokens, token hashes, cookie values, `.env` content, or real passwords. Only the throwaway demo passwords in Section 5 may appear.
4. Do not start a new test if the last one gave a surprise. Find out why first.
5. When a test is finished, follow Section 3.

## 3. When a Test Is Finished

After each test, the person takes a screenshot and saves it in `screenshots/postman_manual_api_testing/`. This file never lists screenshot names or commit messages. It refers to each test only by its number.

**Check every screenshot before it is saved:**
1. No cookie token values, no `.env` content, no real password.
2. The Postman helper bars ("Fix 401", "Add tests", "Change method") are closed. Click **Decline**.
3. The status code and the reply are both visible.

**After the test:** the chat adds the test to Section 6 (log) and Section 7 (details), and updates the two lines at the top of this file ("Tests done up to" and "Next test number").

## 4. Before You Start

1. Start the backend: open the terminal in `backend/` and run `npm run start:dev`. It must show `Found 0 errors`.
2. The base address is `http://localhost:3000/api/v1`. Every URL below starts with it.
3. In Postman, keep **No Environment** selected. Cookies are saved by Postman for `localhost`. Send the requests in the same Postman window, so the cookies are kept.
4. The seed data must exist. If it does not, run `npm run seed` in `backend/`. This wipes the development database first.
5. The access cookie lives **15 minutes**. If a protected route (like `me`) gives `401` after a break, log in again first.
6. Login and register allow **5 calls per minute** per address. Refresh allows 20. Sending a join request allows 10. Leaving a group and handing over leadership allow 10 each. Removing a member allows 20. Creating a session allows 10, editing one 20, cancelling and completing 10 each, "I will attend" and taking it back 30 each, and marking attendance 10. Creating a post allows 10, and editing, deleting, pinning, and unpinning 20 each. Marking one notification as read allows 60, and marking all 10. Deleting a chat message allows 20. Uploading a group file allows 10, deleting a file 20, each photo upload route 5, and viewing photos 300. The live chat allows 10 messages per person in any 10 seconds. If a call gives `429`, wait 60 seconds, or restart the backend (the counts are in memory and reset when the server restarts).
7. Postman shows helper bars ("Fix 401 Unauthorized error", "Add tests", "Change method to POST"). They are not part of the project. Click **Decline**. Do not "fix" the project because of them.
8. A `GET` request should have no body. If you reuse a `POST` tab for a `GET` request, clear the body.
9. The live chat (tests 100 to 116) uses a **Socket.IO** request at `http://localhost:3000/chat`, not a normal request. Postman does not send its cookie jar with it. The round 9 notes in Section 7 say how to set it up safely.

## 5. Demo Data Used by the Tests

| Item | Value | Notes |
|---|---|---|
| Postman test account | `postman01@studycircle.test`, id `34` | Made by test 01. Password `Postman@123`. Role `student`. In round 5 it is the student who is not in group 26 (tests 55 to 60). In round 6 it joins group 26 and is then removed (tests 61 to 69). In round 7 it joins again (request E), sees a session, and is removed again in test 95 (tests 93, 95, 98, and 71). In round 9 it is the non-member of test 106. |
| Seed student | `student01@studycircle.test` | Made by the seed script. Password `Student@12345`. Name "Anika Rahman" (checked on 17 November 2026). Seed ids start at 2 for the first student. The leader of group 26 (she hands it to Rafi in test 65 and gets it back by the auto-promote in test 70). |
| Second seed student | `student02@studycircle.test`, id `3` | Made by the seed script. Password `Student@12345`. Name "Rafi Sarker" (checked on 20 November 2026). Used as "another person" in tests 24, 25, 34, 35, and 37, as the student who asks to join in round 5, and as the leader for tests 68 to 70 in round 6. In round 7 he joins again (request F) and is the member for tests 81 to 89, 91, and 92. In round 9 he is the second chat member (tests 103, 111, and 112), and the leader removes him in test 113, so his row is `removed`. |
| Demo group | id `26`, "Trees and graphs exam prep" | Made by test 30 on 22 November 2026, with Anika Rahman (id 2) as leader. Edited by test 36. A new run of test 30 makes a group with a new id. **After round 6 it has 1 active member,** Anika, who is the leader, and `max_size` 8. Rafi's row is `left` and `postman01`'s row is `removed`. Both rows stay as history. **After round 7 it has 2 active members** (Anika as the leader and Rafi), `members_can_post` true, and `postman01` `removed` again. **After round 9 it has 1 active member** (Anika, the leader), `status` active, and Rafi `removed`. |
| Round 7 items | Requests E `125` and F `126`, sessions S1 `56` and S2 `57`, posts P1 `27` and P2 `28`, notification `22` | Made in round 7 on 17 December 2026. S1 ends `completed` with the marks of test 97, S2 `cancelled`, P1 pinned, and P2 soft deleted. A new run makes new ids. Write each one down when it is made. |
| Round 9 items | Messages M1 `335` and M2 `338`, Rafi's message `336`, and the rate limit messages `339` to `348` | Made in round 9 on 22 December 2026, all in group 26. `336` is soft deleted (test 112). A new run makes new ids. Write each one down when it is made. |
| File test accounts | `file.leader@example.com` (id `41`), `file.member@example.com` (id `43`), `file.outsider@example.com` | Made in round 10. Password `Correct-horse-9` for all three (throwaway demo value). |
| Round 10 items | Group `27` "File Test Group", file `1`, join requests `127` and `128` | Made in round 10 on 23 December 2026. A new run makes new ids. |
| Round 11 items | Groups `66`, `67`, `68`, sessions `79` and `80`, join requests `169`, `170`, `171` | Made in round 11 on 26 December 2026. `66` and `68` end `archived`, and `67` ends `closed` with `169` still `pending`. A new run makes new ids. |
| Seed admin | `admin@studycircle.test` | Password is `SEED_ADMIN_PASSWORD` from `backend/.env`. Never write it here. |
| Unknown email | `nobody99@studycircle.test` | Has no account. Used in test 06. |
| Wrong password | `WrongPass@999` | A throwaway value for the wrong-password tests. |

All passwords above except the admin one are throwaway demo values. They are safe to show in an image.

**Ids change.** The `postman01` account had id 32, and then id 34, because ids are never reused after a delete. Do not expect a fixed id in the reply. Check that the field exists and that the other fields look right. The same is true for join request ids. In round 5 they are called **A**, **B**, and **C** (see Section 7). Write each one down when it is made.

**What the replies look like (checked on 17 November 2026):**

| Reply | Shape |
|---|---|
| Register success (`201`) | `data` with `id`, `name`, `department`, `academic_year`, `bio`, `role`. No email, no hash. |
| Login success and `me` (`200`) | `data` with the same fields, plus the person's own `email`. No token text. |
| Action with nothing to return (`200`) | `{ "data": null }` |
| Own profile (`200`) | `data` with `id`, `name`, `department`, `academic_year`, `bio`, `subjects` (a list of `id` and `name`), the person's own `email`, and `role`. Checked on 20 November 2026. |
| Public profile (`200`) | `data` with `id`, `name`, `department`, `academic_year`, `bio`, `subjects`. No email, no role. Checked on 20 November 2026. |
| Group page (`200` or `201`) | `data` with `id`, `title`, `topic`, `description`, `exam_date` (`YYYY-MM-DD` or null), `mode`, `location`, `max_size`, `member_count`, `seats_left`, `status`, `members_can_post`, `created_at`, `subject` and `leader` (each `id` and `name`), `level` (`id` and `name`, or null), and `my_role` (`leader`, `member`, or null). No emails. Checked on 22 November 2026. |
| Group search (`200`) | `data` is a list of group cards, and `meta` has `page`, `limit`, `total`, `total_pages`. Each card has `id`, `title`, `topic`, `exam_date` (`YYYY-MM-DD` or null), `mode`, `location`, `max_size`, `member_count`, `seats_left`, `created_at`, `subject` and `leader` (each `id` and `name`), and `level` (`id` and `name`, or null). No `description`, no `status`, no `my_role`, no emails. Checked on 22 November 2026. |
| Join request, student view (`201` or `200`) | `data` with `id`, `group_id`, `group_title`, `status`, `message`, `review_note` (filled only for a rejected request), `reviewed_at`, `created_at`. No `reviewed_by`, no email. Used by send, cancel, and the student's own list (which adds a `meta` block). Checked on 22 November 2026. |
| Join request, leader view (`200`) | `data` with `id`, `status`, `message`, `review_note`, `reviewed_at`, `created_at`, and `student` (`id`, `name`, `department`, `academic_year`). No email. Used by the group's list (which adds a `meta` block), approve, and reject. Checked on 22 November 2026. |
| Member list (`200`) | `data` is a list. Each person has `user_id`, `name`, `department`, `academic_year`, `role` (`leader` or `member`), and `joined_at`. The leader comes first, then the oldest member. No `meta` block (a group holds at most 30 people), no email. Checked on 16 December 2026. |
| Leave a group (`200`) | `data` with `group_id`, `my_status` (`left`), `new_leader_id` (the auto-promoted leader, or null), and `group_archived` (true when nobody was left). Checked on 16 December 2026. |
| Remove a member (`200`) | `data` with `group_id`, `user_id`, and `status` (`removed`). Checked on 16 December 2026. |
| Hand over leadership (`200`) | `data` with `group_id`, `leader_id`, and `previous_leader_id`. Checked on 16 December 2026. |
| Session (`201` or `200`) | `data` with `id`, `group_id`, `group_title`, `title`, `topic`, `description`, `scheduled_at` (UTC), `duration_minutes`, `ends_at` (worked out), `mode`, `location`, `meeting_link`, `status`, `cancel_reason`, `attending_count`, `i_am_attending`, `created_at`, `updated_at`. The session page adds `attendees` (`user_id`, `name`, `attended`). Lists have no `attendees` and add a `meta` block. No `created_by`, no email. Checked on 17 December 2026. |
| "I will attend" (`200`) | `data` with `session_id`, `i_am_attending`, `attending_count`. Checked on 17 December 2026. |
| My groups (`200`) | `data` is a list of cards with `id`, `title`, `subject`, `level`, `mode`, `exam_date`, `status`, `max_size`, `member_count`, `seats_left`, `my_role`, `joined_at`, `next_session_at`, and `meta`. Checked on 17 December 2026. |
| Post (`201` or `200`) | `data` with `id`, `group_id`, `title`, `body`, `is_pinned`, `author` (`id`, `name`), `author_role`, `can_edit`, `can_delete`, `created_at`, `updated_at`. Delete gives `{ id, deleted: true }`. No email. Checked on 17 December 2026. |
| Notification (`200`) | `data` with `id`, `type`, `group_id`, `group_title`, `message`, `related_id`, `is_read`, `read_at`, `created_at`. The list adds `meta`. The badge gives `{ unread_count }`, and mark all gives `{ updated_count }`. No `user_id`, no raw payload. Checked on 17 December 2026. |
| Chat message (`200`, a live event, or an ack) | `id` (text, like `"335"`), `group_id`, `body`, `author` (`id`, `name`), `created_at`. The history list adds `meta` with `limit` and `next_cursor` (text, or null at the end). The ack of a socket event is `{ "data": ... }` or the error shape below. Delete gives `{ id, deleted: true }`. No email. Checked on 22 December 2026. |
| Group file (`201` or `200`) | `data` with `id`, `group_id`, `title`, `description`, `original_name`, `mime_type`, `size_bytes`, `uploader` (`id`, `name`), `can_delete`, `created_at`. The list adds `meta`. Delete gives `{ id, deleted }`. |
| Photo upload (`200`) | `data` with `avatar_url` or `cover_url`. |
| Any error | `status_code`, `message`, `errors` (a list, empty unless it is a form error) |

## 6. Test Log

| # | Test | Result | Date done |
|---|---|---|---|
| 01 | Register success | `201`, safe fields only | 17 November 2026 |
| 02 | Register with a duplicate email | `409` | 17 November 2026 |
| 03 | Register with an extra `role` field | `400` | 17 November 2026 |
| 04 | Register with a short password | `400` | 17 November 2026 |
| 05 | Login with a wrong password | `401` | 17 November 2026 |
| 06 | Login with an unknown email | `401`, same message as 05 | 17 November 2026 |
| 07 | Login success | `200`, own data, two cookies | 17 November 2026 |
| 08 | `me` while logged in | `200` | 17 November 2026 |
| 09 | Refresh success | `200`, `{ "data": null }` | 17 November 2026 |
| 10 | Refresh with an old (used) token | `401` | 17 November 2026 |
| 11 | Logout | `200`, `{ "data": null }` | 17 November 2026 |
| 12 | `me` after logout | `401` | 17 November 2026 |
| 13 | Refresh with a cancelled token | `401` | 17 November 2026 |
| 14 | Login as the seed student | `200` | 17 November 2026 |
| 15 | `me` with a suspended account | `401` at once | 17 November 2026 |
| 16 | Login with a suspended account | `401`, same message as 05 | 17 November 2026 |
| 17 | DBeaver: refresh token hashes | 64 hex characters, cancelled rows flagged | 17 November 2026 |
| 18 | DBeaver: password hashes | bcrypt, `$2b$`, length 60 | 17 November 2026 |
| 19 | Login rate limit | `429`, `Retry-After: 60` | 17 November 2026 |
| 20 | Own profile | `200`, own email and subjects | 20 November 2026 |
| 21 | Edit own profile | `200`, bio saved without outer spaces | 20 November 2026 |
| 22 | Edit with an extra `role` field | `400`, nothing saved | 20 November 2026 |
| 23 | Edit with a bad `academic_year` | `400`, the field is named | 20 November 2026 |
| 24 | Public profile of another student | `200`, no email, no role | 20 November 2026 |
| 25 | Public profile of a suspended student | `404` | 20 November 2026 |
| 26 | Add a subject | `201` | 20 November 2026 |
| 27 | Add the same subject again | `409` | 20 November 2026 |
| 28 | Remove a subject | `200`, `{ "data": null }` | 20 November 2026 |
| 29 | Own profile without a login | `401` | 20 November 2026 |
| 30 | Create a group | `201`, `my_role: "leader"`, `seats_left: 4` | 22 November 2026 |
| 31 | Create an in-person group with no location | `400` | 22 November 2026 |
| 32 | Create a group with a past exam date | `400` | 22 November 2026 |
| 33 | Create a group with an extra `leader_id` field | `400`, the field is named | 22 November 2026 |
| 34 | Another student views the group | `200`, `my_role: null`, no email | 22 November 2026 |
| 35 | View an unknown group | `404` | 22 November 2026 |
| 36 | The leader edits the group | `200`, title trimmed, `seats_left: 7` | 22 November 2026 |
| 37 | A student who is not the leader edits the group | `403`, nothing changed | 22 November 2026 |
| 38 | Edit with an empty body | `400` | 22 November 2026 |
| 39 | DBeaver: the group and its one leader row | 1 row, `role = leader` | 22 November 2026 |
| 40 | Search groups with no filters | `200`, 10 cards, newest first, `total` 13 | 22 November 2026 |
| 41 | Search groups, page 2 | `200`, the last 3 cards, `page` 2 | 22 November 2026 |
| 42 | Search groups by subject | `200`, 3 Algorithms cards | 22 November 2026 |
| 43 | Search groups by nearest exam first | `200`, nearest exam first, no exam date last | 22 November 2026 |
| 44 | Search with no matching group | `200`, empty `data`, `total` 0 | 22 November 2026 |
| 45 | Search with an exam range that ends before it starts | `400` | 22 November 2026 |
| 46 | Search with a bad subject id | `400`, the field is named | 22 November 2026 |
| 47 | Search with an unknown query key | `400`, the key is named | 22 November 2026 |
| 48 | Search without a login | `401` | 22 November 2026 |
| 49 | Send a join request | `201`, `pending`, message trimmed, no `reviewed_by` | 22 November 2026 |
| 50 | Send the same join request again | `409`, the pending-request index refuses it | 22 November 2026 |
| 51 | The leader lists the pending requests | `200`, student name, department, and year, no email | 22 November 2026 |
| 52 | A member who is not the leader lists the requests | `403` | 22 November 2026 |
| 53 | A student lists their own requests | `200`, newest first, no `reviewed_by` | 22 November 2026 |
| 54 | The leader approves a request (transaction success) | `200`, DBeaver: member added, request approved, notification saved | 22 November 2026 |
| 55 | The leader approves in a full group (rollback) | `409`, DBeaver: every row unchanged | 22 November 2026 |
| 56 | The leader rejects with a reason | `200`, reason saved without outer spaces | 22 November 2026 |
| 57 | The leader rejects with no reason | `400`, every field in `errors` is `reason` | 22 November 2026 |
| 58 | A student cancels their own request | `200`, `cancelled` | 22 November 2026 |
| 59 | A student who is not in the group tries to approve | `404` | 22 November 2026 |
| 60 | Join request rate limit | `429`, `Retry-After` | 22 November 2026 |
| 61 | A stranger lists the members | `404`, same reply as an unknown group | 16 December 2026 |
| 62 | An active member lists the members | `200`, leader first, 6 safe keys, no email | 16 December 2026 |
| 63 | The leader hands leadership to herself | `400` | 16 December 2026 |
| 64 | The leader tries to remove herself | `400` | 16 December 2026 |
| 65 | The leader hands over leadership | `200`, DBeaver: one leader, `leader_id` matches, `became_leader` saved | 16 December 2026 |
| 66 | A second active leader through a real request | `409`, the one-leader index refuses it, DBeaver: every row unchanged | 16 December 2026 |
| 67 | A member who is not the leader tries a handover | `403` | 16 December 2026 |
| 68 | The leader removes a member | `200`, DBeaver: row `removed` with `removed_by` | 16 December 2026 |
| 69 | The removed member lists the members with their own login | `404` at once | 16 December 2026 |
| 70 | The leader leaves (auto-promote) | `200`, DBeaver: next member is the one leader, `became_leader` saved | 16 December 2026 |
| 71 | A stranger lists the sessions of a group | `404`, same reply as an unknown group | 17 December 2026 |
| 72 | The leader creates a session with a Bangladesh time | `201`, `scheduled_at` in UTC, `ends_at` worked out | 17 December 2026 |
| 73 | Create a session with no time zone | `400`, the field is `scheduled_at` | 17 December 2026 |
| 74 | Create an online session with a location | `400` | 17 December 2026 |
| 75 | DBeaver: the `session_created` notifications | 2 rows, none for the leader | 17 December 2026 |
| 76 | "Mark as completed" before the start | `409` | 17 December 2026 |
| 77 | The leader edits a session | `200`, description trimmed, `ends_at` follows the length | 17 December 2026 |
| 78 | The leader cancels a session with a reason | `200`, `cancelled`, reason trimmed | 17 December 2026 |
| 79 | The leader writes a post | `201`, body trimmed, `author_role: "leader"`, no email | 17 December 2026 |
| 80 | The leader pins a post | `200`, `is_pinned: true` | 17 December 2026 |
| 81 | A member presses "I will attend" | `200`, `attending_count: 1` | 17 December 2026 |
| 82 | A member's upcoming sessions (the dashboard list) | `200`, the cancelled session left out | 17 December 2026 |
| 83 | A member who is not the leader tries to cancel | `403` | 17 December 2026 |
| 84 | A member posts while "members can post" is off | `403` | 17 December 2026 |
| 85 | A member's notification list (the bell) | `200`, newest first, 9 safe keys, no email | 17 December 2026 |
| 86 | The unread count for the badge | `200`, `unread_count: 7` | 17 December 2026 |
| 87 | Mark one notification as read | `200`, `is_read: true`, `read_at` filled | 17 December 2026 |
| 88 | Mark all notifications as read | `200`, `updated_count: 6` | 17 December 2026 |
| 89 | A member's own groups (the home page list) | `200`, newest join first, `next_session_at` | 17 December 2026 |
| 90 | The leader lets members post | `200`, `members_can_post: true` | 17 December 2026 |
| 91 | A member posts while "members can post" is on | `201`, `author_role: "member"` | 17 December 2026 |
| 92 | A member edits someone else's post | `403` | 17 December 2026 |
| 93 | Mark someone else's notification as read | `404`, same reply as an unknown id | 17 December 2026 |
| 94 | The leader deletes a member's post (soft delete) | `200`, DBeaver: row kept with `deleted_at` | 17 December 2026 |
| 95 | The leader removes a member | `200`, `removed` | 17 December 2026 |
| 96 | "Mark as completed" after the start | `200`, `completed` | 17 December 2026 |
| 97 | The leader marks who came | `200`, both marks saved, `attending_count: 2` | 17 December 2026 |
| 98 | The removed member reads a session with their own login | `404` at once | 17 December 2026 |
| 99 | Register with a weak but long password | `400`, one `password` error with the strength message, no account | 18 December 2026 |
| 100 | An active member connects to the chat | Connected, listening to 4 events | 22 December 2026 |
| 101 | The member joins group 26 | `{ "data": { "group_id": 26 } }` | 22 December 2026 |
| 102 | The member sends a message | Saved, body trimmed, id as text, no email, also received as `new_message` | 22 December 2026 |
| 103 | A second member receives the message live | `new_message` on Rafi's open connection, author Anika | 22 December 2026 |
| 104 | Connecting without a login cookie | Refused, `Please log in to continue` | 22 December 2026 |
| 105 | Connecting without the frontend origin | Refused, handshake `400 Bad Request` | 22 December 2026 |
| 106 | A non-member tries to join | `404`, same reply as an unknown group | 22 December 2026 |
| 107 | Sending a blank message | `400`, one `body` error | 22 December 2026 |
| 108 | The 11th message in 10 seconds | 10 saved, then `429`, still connected | 22 December 2026 |
| 109 | Reading the history (first page) | `200`, 5 messages oldest first, `next_cursor` as text | 22 December 2026 |
| 110 | History with a bad `before_id` | `400`, one `before_id` error | 22 December 2026 |
| 111 | Another member tries to delete a message | `403` | 22 December 2026 |
| 112 | The author deletes their own message | `200`, live `message_deleted` in the other tab | 22 December 2026 |
| 113 | The leader removes a member while the member's connection is open | `removed_from_group`, then `404` on send, still connected | 22 December 2026 |
| 114 | The removed member reads the history with their own login | `404` at once | 22 December 2026 |
| 115 | Sending in an archived group | `409` | 22 December 2026 |
| 116 | DBeaver: the soft-deleted message row | Row kept with `deleted_at`, the other row untouched | 22 December 2026 |
| 117 | A member uploads a group file | `201`, the file with `can_delete` true | 23 December 2026 |
| 118 | List the group files | `200`, one file and `meta` | 23 December 2026 |
| 119 | Download a group file | `200`, sent as an attachment | 23 December 2026 |
| 120 | A blocked file type | `400` | 23 December 2026 |
| 121 | A text file named as a picture | `400`, content does not match | 23 December 2026 |
| 122 | A file over 10 MB | `413` | 23 December 2026 |
| 123 | A non-member lists the files | `404` | 23 December 2026 |
| 124 | A removed member downloads a file | `404` | 23 December 2026 |
| 125 | A member deletes the leader's file | `403` | 23 December 2026 |
| 126 | The leader deletes a file | `200`, `deleted` true | 23 December 2026 |
| 127 | Upload in an archived group | `409` | 23 December 2026 |
| 128 | Group file upload rate limit | `429` | 23 December 2026 |
| 129 | Upload a profile photo | `200` with `avatar_url` | 23 December 2026 |
| 130 | Another person views the photo | `200`, a picture | 23 December 2026 |
| 131 | Upload a cover photo | `200` with `cover_url` | 23 December 2026 |
| 132 | The profile shows both photo addresses | `200` | 23 December 2026 |
| 133 | A photo with a blocked type | `400` | 23 December 2026 |
| 134 | A photo over 5 MB | `413` | 23 December 2026 |
| 135 | Remove the profile photo | `200`, `data` null | 23 December 2026 |
| 136 | View a removed photo | `404` | 23 December 2026 |
| 137 | Photo of a suspended account | `404` | 23 December 2026 |
| 138 | Photo upload rate limit | `429` | 23 December 2026 |
| 139 | Edit an archived group | `409` | 26 December 2026 |
| 140 | Edit a session that has ended | `409` | 26 December 2026 |
| 141 | Approve in a closed group | `409`, not open | 26 December 2026 |
| 142 | Approve in a full group | `409`, full | 26 December 2026 |
| 143 | Close a group | `200`, `closed` | 26 December 2026 |
| 144 | A member gets the status notification | `200` | 26 December 2026 |
| 145 | New session in a closed group | `409` | 26 December 2026 |
| 146 | Reopen a group | `200`, `active` | 26 December 2026 |
| 147 | Archive a group | `200`, `archived` | 26 December 2026 |
| 148 | Reopen an archived group | `409` | 26 December 2026 |
| 149 | A member tries to close a group | `403` | 26 December 2026 |

**Rounds:**

| Round | Date | Tests | Notes |
|---|---|---|---|
| 1 | 17 November 2026 | 01 to 19 | Backend authentication (register, login, me, refresh, logout, suspension, rate limit). All passed. The images of that day show the messages of that time: lowercase auth messages and the `429` text `ThrottlerException: Too Many Requests`. Both were changed on 19 November 2026 (Section 7 shows the new text). |
| 2 | 20 November 2026 | 20 to 29 | Profile routes (own profile, edit, refused fields, public profile, suspended profile, subjects of interest, no login). All passed. Demo data was put back afterwards and checked in DBeaver. |
| 3 | 22 November 2026 | 30 to 39 | Group routes (create, the location and past-date rules, a refused extra field, view by another student, unknown id, leader edit, edit by a non-leader, empty edit, the leader row in DBeaver). All passed. The tests were run in the order 30 to 35, then 37, then 36, 38, and 39, to save one login. Group 26 stays in the development database as demo data. The `409` size case needs more members, so it is covered only by the e2e tests. |
| 4 | 22 November 2026 | 40 to 48 | Group search (no filters, page 2, subject filter, nearest exam sort, no match, bad exam range, bad subject id, unknown key, no login). All passed. Nothing was changed in the database. Test 48 ends with a logout. |
| 5 | 22 November 2026 | 49 to 60 | Join requests (send, a second pending request refused by the real index, the leader's list, a member refused, the student's own list, approve with the DBeaver rows, the full-group rollback with the DBeaver rows, reject with and without a reason, cancel, a stranger refused, the rate limit). All passed. The tests were run in a different order than their numbers (see Section 7). Rafi Sarker stays a member of group 26, and its `max_size` is back to 8. |
| 6 | 16 December 2026 | 61 to 70 | Leaving, removing, handing over, and the auto-promote (member list for a stranger and a member, handover to oneself, removing oneself, handover with the DBeaver rows, the one-leader index broken with a real request and the DBeaver rollback, handover by a member, removal with the DBeaver row, the removed member checked with their own login, the leader leaves with the DBeaver rows). All passed. The tests run in number order. Group 26 ends with Anika as the leader and the only active member. The leave and remove rate limits and the race between a handover and a "leader leaves" are covered by the e2e tests only. |
| 7 | 17 December 2026 | 71 to 98 | Study sessions, the dashboard and "my groups" lists, group posts, and the notification bell (a stranger refused, a session with a Bangladesh time, no time zone refused, the place rule, the notifications in DBeaver, completing too early, edit, cancel, a leader post and its pin, "I will attend", the dashboard, a member refused on cancel and on posting, the bell list, the badge, mark one and mark all, my groups, the "members can post" switch, a member post, editing another person's post, another person's notification, the soft delete with the DBeaver rows, a removal, completing after the start, the attendance marks, and the removed member checked with their own login). All passed. Test 71 ran last, after test 98. Test 96 first gave `409`, because a start time written in DBeaver with `now()` was read 6 hours late by the app. This found the time zone problem, which was fixed the same day (see the note on time zones in Section 7). The rate limits, the 3-pin limit, and an archived group are covered by the e2e tests only. |
| 8 | 18 December 2026 | 99 | The password strength rule for register (a weak but long password). Passed. The not-allowed character case and the strong password with spaces are covered by the e2e tests only. |
| 9 | 22 December 2026 | 100 to 116 | The real-time group chat (connect, join, send, live delivery to a second member, no login and no origin refused, a non-member refused, a blank message, the message rate limit, the history in cursor pages and a bad cursor, a delete refused for another member, the author's soft delete with the live event, a removed member cut off on their own open connection and refused on the history, an archived group, and the soft-deleted row in DBeaver). All passed. The tests ran in a different order than their numbers (see Section 7). Postman does not send its cookie jar with Socket.IO, so the login cookie was sent from a Postman global variable, which was deleted after the round. The first try of test 103 showed Rafi as the author, because that tab had connected again after Rafi's login, which proves the server takes the sender from the login. A wrong (not missing) origin, a suspended account on an open connection, the token expiry, and the leaver with no event are covered by the e2e and unit tests only. Group 26 ends with Anika as the only active member. |
| 10 | 23 December 2026 | 117 to 138 | Group files (upload, list, download, blocked types, size limit, access, delete, archived group, rate limit) and profile and cover photos (upload, view, profile addresses, refused uploads, remove, suspended account, rate limit). |
| 11 | 26 December 2026 | 139 to 149 | Group rule fixes and closing a group (archived edit, ended session edit, not open and full messages, close with the DBeaver rows, the notification, a session in a closed group, reopen, archive, a refused move, a member refused). All passed. |

## 7. Test Details

The tests of round 1 depend on each other. Run them in order the first time. After that, each test says what it needs. The tests of round 2 (20 to 29) also run in order, because tests 27 and 28 use the subject added in test 26. The tests of round 3 (30 to 39) use the group made in test 30. Run 34, 35, and 37 while logged in as the second seed student, then log back in as `student01` for 36, 38, and 39. The tests of round 4 (40 to 48) only read data. Run 40 to 47 logged in as `student01`. Test 48 logs out first.

**The tests of round 5 (49 to 60) use group 26 and three accounts, and they are not run in number order.** The order below saves logins, because login allows only 5 calls per minute. Steps marked "setup" have no number and need no image.

| Step | Logged in as | What to do |
|---|---|---|
| 1 | Rafi (`student02`) | Test 49, test 50, test 53 |
| 2 | `postman01` | Setup: send a join request to group 26 (request **B**) |
| 3 | Anika (`student01`) | Test 51, test 54 |
| 4 | Anika | Setup: set the size of group 26 to 2 |
| 5 | Anika | Test 55, test 57, test 56 |
| 6 | Anika | Setup: set the size of group 26 back to 8 |
| 7 | Rafi | Test 52 |
| 8 | `postman01` | Setup: send a new join request (request **C**). Then test 59, test 58, test 60 |

Request **A** is the one Rafi sends in test 49. Request **B** is the first one `postman01` sends (step 2). Request **C** is the second one `postman01` sends (step 8). Replace `A`, `B`, and `C` in the addresses and the SQL with the real ids.

**The tests of round 6 (61 to 70) use group 26 and the same three accounts, and they run in number order.** Steps marked "setup" have no number and need no image.

| Step | Logged in as | What to do |
|---|---|---|
| 1 | `postman01` | Test 61. Setup: send a join request to group 26 (request **D**) |
| 2 | Anika (`student01`) | Setup: approve request D. Then test 62, test 63, test 64, test 65, test 66 |
| 3 | `postman01` | Test 67 |
| 4 | Rafi (`student02`) | Test 68 |
| 5 | `postman01` | Test 69 |
| 6 | Rafi | Test 70 |

Request **D** is the one `postman01` sends in step 1. Replace `D` in the address with the real id. Login allows 5 calls per minute, so wait 60 seconds if a login gives `429`.

**The tests of round 7 (71 to 98) use group 26 and the same three accounts, and they run in number order, except test 71, which ran last.** Steps marked "setup" have no number and need no image.

| Step | Logged in as | What to do |
|---|---|---|
| 1 | `postman01` | Setup: send a join request to group 26 (request **E**) |
| 2 | Rafi (`student02`) | Setup: send a join request to group 26 (request **F**) |
| 3 | Anika (`student01`) | Setup: approve E and F. Then tests 72 to 80 (test 78 starts with a setup step that creates S2) |
| 4 | Rafi | Tests 81 to 89 |
| 5 | Anika | Test 90 |
| 6 | Rafi | Tests 91 and 92 |
| 7 | `postman01` | Test 93 |
| 8 | Anika | Tests 94 to 97 |
| 9 | `postman01` | Test 98, then test 71 |

Replace `E`, `F`, `S1`, `S2`, `P1`, `P2`, and the notification id in the addresses with the real ids. The access cookie lives 15 minutes: a sudden `401` means "log in again", not a bug.

**The tests of round 9 (100 to 116) use group 26, the same three accounts, and the live chat. They were run in the order of the table below.** Steps marked "setup" have no number and need no image.

**How the live chat is opened in Postman.** A chat test uses a **Socket.IO** request, not a normal HTTP request.
1. In the left sidebar, click the **+** next to the filter box, move the mouse over **Request** (do not click it), and click **Socket.IO** in the second list.
2. Address: `http://localhost:3000/chat`.
3. **Settings** tab: **Client version** `v4`, **Handshake path** `/socket.io`.
4. **Headers** tab: `Origin` = `http://localhost:3001`, and `Cookie` = `{{chat_cookie}}` (see below).
5. **Events** tab: add `new_message`, `removed_from_group`, `message_deleted`, and `session_expired`, each with **Listen** switched on (blue).
6. **Message** tab: write the event data in the big box, choose **JSON** at its bottom left, tick **Ack** at its bottom right, type the event name in the box next to **Ack**, and click the **Send** button at the far right of that bar.
7. Save each chat tab in the collection with a name (`Anika chat`, `Rafi chat`, `Postman chat`), so the tabs are never mixed up. A copy made with **Duplicate** in the left sidebar keeps the headers, events, and settings, but not the message settings.

**Why the cookie needs a variable.** Postman does not send its cookie jar with a Socket.IO request, so a connection with no `Cookie` header gives `Please log in to continue` (test 104). A post-response script on the login request copies the cookie into a Postman global variable, and the Socket.IO request sends the variable. The screen only shows the name `{{chat_cookie}}`, never the value. In the login request, open **Scripts**, then **After response**, and paste:

```javascript
// copy the login cookie into a postman global variable, so the socket.io tab can send it
const token = pm.cookies.get('access_token');
if (token) {
  pm.globals.set('chat_cookie', 'access_token=' + token);
}
```

**Safety:** after a successful connection, Postman lists the sent **Request Headers** under the "Connected" line, and that list holds the real cookie value. Fold it closed with its **▾** before every image. Never open the **Headers** tab of a request or the **Cookies** window in an image.

**One tab, one person.** An open connection keeps the person it connected as, even after a new login. A new login changes `{{chat_cookie}}`, so after a new login, never click **Connect** on a tab that belongs to someone else. The access cookie lives 15 minutes: the server closes an older connection by itself (`session_expired`), and the person must log in again before **Connect**.

| Step | Logged in as | What to do |
|---|---|---|
| 1 | Anika (`student01`) | Setup: add the script to the login request and log in. Test 104 (the first connection, before the `Cookie` header was added) |
| 2 | Anika | Setup: add the `Cookie` header. Tests 100, 101, 102 in the `Anika chat` tab |
| 3 | Rafi (`student02`) | Test 105 (a new Socket.IO tab before its headers were set). Setup: set up the `Rafi chat` tab, connect, and join group 26 |
| 4 | Anika | Setup: connect the `Anika chat` tab again and join group 26. Test 103 (Anika sends, the image is of the `Rafi chat` tab) |
| 5 | `postman01` | Test 106 in the `Postman chat` tab |
| 6 | Anika | Tests 107 and 108 in the `Anika chat` tab, then tests 109 and 110 in a new HTTP tab |
| 7 | Rafi | Tests 111 and 112 (HTTP), with the `Anika chat` tab still open |
| 8 | Rafi, then Anika | Setup: connect the `Rafi chat` tab again and join group 26. Then log in as Anika. Test 113 |
| 9 | Rafi | Test 114 (HTTP) |
| 10 | Anika | Test 115 (with the archive and the restore SQL), then test 116 in DBeaver |
| 11 | none | Cleanup: delete the `chat_cookie` global variable and empty the login script (see "Clean up the chat setup in Postman" below) |

Replace `M1`, `M2`, and the other message ids with the real ids. Write each one down when it is made.

**Time zones in DBeaver (found and fixed on 17 December 2026).** The development database runs on `Asia/Dhaka` time, and Prisma sends times without their zone. Until 17 December 2026 the app connection used the database's zone, so every stored time was 6 hours early and was read back 6 hours late. Every API reply was right, but DBeaver showed the stored times 6 hours early, and a time written with `now()` was read 6 hours late (this made test 96 give `409` at first). Since the fix, every app connection runs on UTC, and the old rows of the development database were moved 6 hours forward once. DBeaver and the API now agree. Write times in DBeaver with plain `now()`, or with a full time and its zone. The images of rounds 1 to 7 that show DBeaver times were taken before the fix, so those times are 6 hours early.

**Search results change with time.** Search hides a group once its exam date has passed. The expected lists in tests 40 to 43 were right on 22 November 2026. After 24 November, group 2 drops out, after 26 November group 8, and so on. Check the rules (order, no past exam, the `meta` numbers that fit the list), not the exact ids. After round 5, group 26 had 2 active members. After round 6 it has 1 again (Anika), so it shows `member_count` 1 and `seats_left` 7 in the search and on its page. In test 34, Rafi left in test 70, so his `my_role` is `null` again.

**Message wording.** On 19 November 2026 every auth message got a capital first letter, and the `429` message became a plain sentence. The expected replies below show the new text. Images 01 to 19 were saved on 17 November 2026, so they show the old lowercase text. They still prove the same behaviour.

### Cleanup SQL (DBeaver, database `studycircle`)

Run these in DBeaver, connected to the `studycircle` database (not `studycircle_test`).

**Archive group 27** (before test 127). Use your own group id:

```sql
UPDATE groups SET status = 'archived' WHERE id = 27;
```

**Put group 27 back to active** (after test 127):

```sql
UPDATE groups SET status = 'active' WHERE id = 27;
```

**Suspend the file leader** (before test 137):

```sql
UPDATE users SET status = 'suspended' WHERE email = 'file.leader@example.com';
```

**Restore the file leader** (after test 137):

```sql
UPDATE users SET status = 'active' WHERE email = 'file.leader@example.com';
```

**Delete the Postman test account** (use this before test 01 if the account already exists). Its refresh tokens are deleted with it, because that foreign key uses `Cascade`:

```sql
DELETE FROM users WHERE email = 'postman01@studycircle.test';
```

**Suspend the seed student** (before tests 15 and 16):

```sql
UPDATE users SET status = 'suspended' WHERE email = 'student01@studycircle.test';
```

**Restore the seed student** (always do this after tests 15 and 16, because the demo uses this account):

```sql
UPDATE users SET status = 'active' WHERE email = 'student01@studycircle.test';
```

**Suspend the second seed student** (before test 25):

```sql
UPDATE users SET status = 'suspended' WHERE id = 3;
```

**Restore the second seed student** (always do this right after the image of test 25):

```sql
UPDATE users SET status = 'active' WHERE id = 3;
```

**Check the two seed students after round 2.** Both must be `active`. `student01` (id 2) must have `bio` NULL and 3 subjects, and id 3 must have 3 subjects:

```sql
SELECT u.id, u.name, u.status, u.bio, (SELECT COUNT(*) FROM user_subjects us WHERE us.user_id = u.id) AS subject_count FROM users u WHERE u.id IN (2, 3) ORDER BY u.id;
```

**Check group 26 before round 5.** It must show `max_size` 8, `status` active, and `active_members` 1:

```sql
SELECT g.id, g.title, g.max_size, g.status, (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id AND gm.status = 'active') AS active_members FROM groups g WHERE g.id = 26;
```

**Cancel the pending requests of group 26 after test 60** (call 1 of test 60 leaves one pending request):

```sql
UPDATE join_requests SET status = 'cancelled', updated_at = now() WHERE group_id = 26 AND status = 'pending';
```

**Put group 26 back to one member after round 5 (optional).** This removes Rafi's member row. His requests stay in the table as history:

```sql
DELETE FROM group_members WHERE group_id = 26 AND user_id = 3;
```

**Check group 26 before round 6.** It must show `leader_id` 2, `max_size` 8, `status` active, and `active_members` 2 (Anika and Rafi). Use the same query as "Check group 26 before round 5", with `g.leader_id` added:

```sql
SELECT g.id, g.title, g.leader_id, g.max_size, g.status, (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id AND gm.status = 'active') AS active_members FROM groups g WHERE g.id = 26;
```

**Check group 26 before round 7.** It must show `leader_id` 2, `max_size` 8, `status` active, `members_can_post` false, and `active_members` 1:

```sql
SELECT g.id, g.title, g.leader_id, g.max_size, g.status, g.members_can_post, (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id AND gm.status = 'active') AS active_members FROM groups g WHERE g.id = 26;
```

**Move S1 into the past** (before test 96). Replace `56` with the id of S1:

```sql
UPDATE study_sessions SET scheduled_at = now() - interval '3 hours', updated_at = now() WHERE id = 56;
```

(In round 7 this ran before the time zone fix, so it used `now() AT TIME ZONE 'UTC'` instead. Since the fix, plain `now()` is right, and the old form would be 6 hours early.)

**Undo the made-up bug of test 66** (always run this right after the image of test 66):

```sql
UPDATE groups SET leader_id = 3, updated_at = now() WHERE id = 26;
```

**Archive group 26** (before test 115):

```sql
UPDATE groups SET status = 'archived', updated_at = now() WHERE id = 26;
```

**Put group 26 back to active** (always run this right after the image of test 115):

```sql
UPDATE groups SET status = 'active', updated_at = now() WHERE id = 26;
```

**Check the chat messages of group 26 after round 9.** The query shows no emails:

```sql
SELECT id, user_id, body, deleted_at IS NOT NULL AS is_deleted FROM messages WHERE group_id = 26 ORDER BY id;
```

**Clean up the chat setup in Postman** (after round 9, not SQL):
1. At the bottom right of the Postman window, click **Globals**, move the mouse over `chat_cookie`, click its trash can icon, and save.
2. In the login request, open **Scripts**, then **After response**, empty the box, and save the request with **Ctrl + S**.
The saved chat tabs can stay. Their `Cookie` header holds only the name `{{chat_cookie}}`.

---

### Test 01 — Register success

**What it is for:** shows that a new person can make an account, and that the reply holds only safe fields (no email, no password hash).

**Before:** the account `postman01@studycircle.test` must not exist. If it does, run the delete SQL above.

```text
POST http://localhost:3000/api/v1/auth/register
```

Body (raw, JSON):

```json
{
  "name": "Postman One",
  "email": "postman01@studycircle.test",
  "password": "Postman@123",
  "department": "CSE",
  "academic_year": 2
}
```

**Expected:** status `201 Created`. `data` has `id`, `name`, `department`, `academic_year`, `bio` (null), and `role` (`student`). No `email`, no `password_hash`, no cookies.

**Edit next time:** to make a second test account, change `name` and `email` (for example `postman02@studycircle.test`).

---

### Test 02 — Register with a duplicate email

**What it is for:** shows that the same email cannot be used twice.

**Before:** test 01 must have been done (the account exists).

```text
POST http://localhost:3000/api/v1/auth/register
```

Body: the same as test 01.

**Expected:** status `409 Conflict`. The reply is:

```json
{
  "status_code": 409,
  "message": "This email is already registered",
  "errors": []
}
```

No `data` key.

---

### Test 03 — Register with an extra `role` field

**What it is for:** shows that nobody can make themselves an admin at register time. A field that the route does not list is refused.

```text
POST http://localhost:3000/api/v1/auth/register
```

Body (use a new email, so the extra field is the only problem):

```json
{
  "name": "Postman Two",
  "email": "postman02@studycircle.test",
  "password": "Postman@123",
  "department": "CSE",
  "academic_year": 2,
  "role": "admin"
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "role", "message": "property role should not exist" }
  ]
}
```

No account is created.

---

### Test 04 — Register with a short password

**What it is for:** shows that the password must be at least 8 characters.

```text
POST http://localhost:3000/api/v1/auth/register
```

Body (use a new email):

```json
{
  "name": "Postman Three",
  "email": "postman03@studycircle.test",
  "password": "Ab@12",
  "department": "CSE",
  "academic_year": 2
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "password", "message": "password must be longer than or equal to 8 characters" }
  ]
}
```

No account is created. `Ab@12` meets every other password rule on purpose (an uppercase letter, a lowercase letter, a number, and a symbol), so the length message is the only one. Since 18 December 2026 register also checks the password strength (test 99).

**Note:** tests 01 to 04 are 4 register calls. The register limit is 5 per minute. Do not send more than 5 in one minute.

---

### Test 05 — Login with a wrong password

**What it is for:** shows that a wrong password gives a general message that does not say which part was wrong.

```text
POST http://localhost:3000/api/v1/auth/login
```

Body (the email is real, the password is wrong):

```json
{
  "email": "postman01@studycircle.test",
  "password": "WrongPass@999"
}
```

**Expected:** status `401 Unauthorized`.

```json
{
  "status_code": 401,
  "message": "Email or password is not correct",
  "errors": []
}
```

No `data` key. The Cookies tab stays empty (no cookie is set).

---

### Test 06 — Login with an unknown email

**What it is for:** shows that an email with no account gets exactly the same reply as a wrong password. A stranger cannot find out which emails have an account.

```text
POST http://localhost:3000/api/v1/auth/login
```

Body:

```json
{
  "email": "nobody99@studycircle.test",
  "password": "WrongPass@999"
}
```

**Expected:** status `401`. The reply is exactly the same as test 05, with the message `Email or password is not correct`. No cookies.

---

### Test 07 — Login success

**What it is for:** shows that login gives the person's own data, with no token in the JSON, and that the tokens are set as two HttpOnly cookies.

```text
POST http://localhost:3000/api/v1/auth/login
```

Body:

```json
{
  "email": "postman01@studycircle.test",
  "password": "Postman@123"
}
```

**Expected:** status `200 OK`. `data` has `id`, `name`, `department`, `academic_year`, `bio`, `role`, and the person's own `email`. No `password_hash`, no `token_hash`, no token text.

**Manual check (cookies):** open the **Cookies** tab for `localhost`. It must list two cookies:
1. `access_token`: path `/`, marked HttpOnly.
2. `refresh_token`: path `/api/v1/auth`, marked HttpOnly.

**Safety:** the cookie values are real tokens. Do not capture the values in an image. Show only the JSON reply.

---

### Test 08 — `me` while logged in

**What it is for:** shows that a logged-in person can read their own data, and that the login cookie works.

**Before:** do test 07 first, in the same Postman window. The access cookie lives 15 minutes. If it has expired, log in again.

```text
GET http://localhost:3000/api/v1/auth/me
```

Body: none.

**Expected:** status `200 OK`, and `data` has the same own data as the login reply. No token text, no hash.

**If it gives `401`:** the cookie expired or was not kept. Log in again (test 07), then send `me` in the same window.

---

### Test 09 — Refresh success

**What it is for:** shows that a valid refresh cookie gives a new pair of cookies, and the reply has no token text.

**Before:** be logged in (test 07).

**Manual step (save the old cookie for test 10):** before you send the refresh, open the Cookies tab for `localhost`, click the `refresh_token` cookie, and copy its **full text** (it holds the name, value, path, and expiry). Keep it in a private note. Never paste it in a chat, a file, or Git.

```text
POST http://localhost:3000/api/v1/auth/refresh
```

Body: none.

**Expected:** status `200 OK`, and the reply is:

```json
{
  "data": null
}
```

**Manual check:** the Cookies tab still shows two cookies, and their values are now different from before. Do not show the values.

---

### Test 10 — Refresh with an old (used) token

**What it is for:** shows that a refresh token works only once. When a used token is sent again, the server refuses it and cancels all refresh tokens of that person.

**Before:** test 09 is done, and you have the old full cookie text from the private note.

**Manual steps:**
1. Open the Cookies tab for `localhost` and click the `refresh_token` cookie to edit it.
2. Select everything in the text box and paste the saved old text over it.
3. Check that the text still starts with `refresh_token=`, has `Path=/api/v1/auth`, and has an `Expires` date in the future.
4. Click **Save**.

```text
POST http://localhost:3000/api/v1/auth/refresh
```

Body: none.

**Expected:** status `401 Unauthorized`.

```json
{
  "status_code": 401,
  "message": "The session is not valid. Please log in again",
  "errors": []
}
```

No `data` key, no token text. All refresh tokens of this person are now cancelled. Log in again before the next test.

---

### Test 11 — Logout

**What it is for:** shows that logout clears the cookies and cancels the refresh token.

**Before:** log in again (test 07 body). Then, **before** the logout, copy the current `refresh_token` full cookie text into a private note. Test 13 needs it.

```text
POST http://localhost:3000/api/v1/auth/logout
```

Body: none.

**Expected:** status `200 OK`, and the reply is:

```json
{
  "data": null
}
```

**Manual check:** the Cookies tab no longer lists `access_token` and `refresh_token` for `localhost`.

---

### Test 12 — `me` after logout

**What it is for:** shows that the route is locked again after logout.

```text
GET http://localhost:3000/api/v1/auth/me
```

Body: none.

**Expected:** status `401 Unauthorized`.

```json
{
  "status_code": 401,
  "message": "Please log in to continue",
  "errors": []
}
```

No `data` key. If it gives `200`, stop: the access cookie was not removed.

---

### Test 13 — Refresh with a cancelled token

**What it is for:** shows that the refresh token cancelled at logout cannot be used again.

**Before:** you have the full cookie text saved before the logout (test 11).

**Manual steps:**
1. Open the Cookies tab for `localhost`. Add or edit the `refresh_token` cookie.
2. Paste the saved full text. It must start with `refresh_token=` and have `Path=/api/v1/auth`.
3. Check that the `Expires` date is in the future, then click **Save**.

```text
POST http://localhost:3000/api/v1/auth/refresh
```

Body: none.

**Expected:** status `401`, with the message `The session is not valid. Please log in again`, the three keys, and no `data`.

**Tip:** if the Cookies tab has no add option, put the cookie in a `Cookie` header on the request instead. Remove the header afterwards.

---

### Test 14 — Login as the seed student

**What it is for:** shows that the demo accounts made by the seed script work with the real login code.

```text
POST http://localhost:3000/api/v1/auth/login
```

Body:

```json
{
  "email": "student01@studycircle.test",
  "password": "Student@12345"
}
```

**Expected:** status `200 OK`. `data` has the seed student's own data (name "Anika Rahman" on 17 November 2026) and `role` `student`. No hash, no token text. Two new cookies are set. Keep the cookies for test 15.

---

### Test 15 — `me` with a suspended account

**What it is for:** shows that a suspension works at once. The guard reads the account status from the database on every request, even if the access token has not expired.

**Before:** log in as `student01` (test 14). Send `me` once and check that it gives `200`. If you took a break, log in again first, because the access cookie lives 15 minutes.

**Step 1, DBeaver** (`studycircle`):

```sql
UPDATE users SET status = 'suspended' WHERE email = 'student01@studycircle.test';
```

**Step 2, Postman,** right after the SQL, with the same cookies:

```text
GET http://localhost:3000/api/v1/auth/me
```

Body: none.

**Expected:** status `401`, with the message `Please log in to continue`. It is the same message as "not logged in", on purpose.

Do **not** restore the account yet. Test 16 needs it suspended.

---

### Test 16 — Login with a suspended account

**What it is for:** shows that a suspended person gets the same general `401` as a wrong password, so the reply does not show that the account exists.

**Before:** `student01` is still suspended (test 15).

```text
POST http://localhost:3000/api/v1/auth/login
```

Body (the password is correct):

```json
{
  "email": "student01@studycircle.test",
  "password": "Student@12345"
}
```

**Expected:** status `401`, with the message `Email or password is not correct`. No `data`, no cookies.

**Cleanup (after the image):** restore the account in DBeaver. If you restore it before the image, the login would succeed with `200`.

```sql
UPDATE users SET status = 'active' WHERE email = 'student01@studycircle.test';
```

---

### Test 17 — DBeaver: refresh token hashes

**What it is for:** shows that only 64-character hashes of refresh tokens are stored, never the raw cookie value, and that cancelled tokens are flagged.

**Run in DBeaver** (`studycircle`). The query never selects `token_hash`, so no hash can show in the image:

```sql
SELECT id, user_id, length(token_hash) AS hash_length, token_hash ~ '^[0-9a-f]{64}$' AS is_64_hex, revoked_at IS NOT NULL AS is_revoked, expires_at, created_at FROM refresh_tokens ORDER BY id DESC LIMIT 10;
```

**Expected:**
1. `hash_length` is `64` and `is_64_hex` is true on every row.
2. Rows for the `postman01` account (cancelled by the reuse in test 10, the logout in test 11, and the reuse in test 13) show `is_revoked` as true.
3. The newest rows of `student01` show `is_revoked` as false, because they were never logged out.

---

### Test 18 — DBeaver: password hashes

**What it is for:** shows that passwords are stored as bcrypt hashes, both for an account made by the register code and for an account made by the seed script.

**Run in DBeaver** (`studycircle`). The query shows only the start of the hash:

```sql
SELECT id, email, left(password_hash, 4) AS hash_start, length(password_hash) AS hash_length, password_hash LIKE '$2b$%' AS is_bcrypt FROM users WHERE email IN ('postman01@studycircle.test', 'student01@studycircle.test') ORDER BY id;
```

**Expected:** 2 rows. `hash_start` is `$2b$`, `hash_length` is `60`, and `is_bcrypt` is true on both rows. No full hash is shown.

---

### Test 19 — Login rate limit

**What it is for:** shows that too many login tries in one minute are blocked, so passwords cannot be guessed quickly.

**Before:** wait 60 seconds, so earlier login calls are no longer counted. (Or restart the backend, because the counts are in memory.)

```text
POST http://localhost:3000/api/v1/auth/login
```

Body (the same each time):

```json
{
  "email": "postman01@studycircle.test",
  "password": "WrongPass@999"
}
```

**Manual steps:** click **Send** 6 times, one after the other, as fast as you can. Calls 1 to 5 give `401`. Call 6 gives `429`.

**Expected on the `429` call:** status `429 Too Many Requests`.

```json
{
  "status_code": 429,
  "message": "Too many requests. Please try again later",
  "errors": []
}
```

**Manual check:** in the response **Headers** tab, `Retry-After` is `60`.

**Message change (19 November 2026):** the message used to be the class name `ThrottlerException: Too Many Requests`. Since then, the exception filter sends the plain sentence shown above. Image 19 was saved before the change, so it still shows the old text.

---

### Test 20 — Own profile

**What it is for:** shows that a logged-in person can read their own full profile, with their own email and subjects. The reply has no password hash, no account status, and no token.

**Before:** log in as `student01` with the body of test 14, in the same Postman window.

```text
GET http://localhost:3000/api/v1/users/me/profile
```

Body: none.

**Expected:** status `200 OK`. On 20 November 2026 the reply was:

```json
{
  "data": {
    "id": 2,
    "name": "Anika Rahman",
    "department": "Physics",
    "academic_year": 2,
    "bio": null,
    "subjects": [
      { "id": 3, "name": "Database Systems" },
      { "id": 11, "name": "Microeconomics" },
      { "id": 8, "name": "Physics I" }
    ],
    "email": "student01@studycircle.test",
    "role": "student"
  }
}
```

The subjects are sorted by name. No `password_hash`, no `status`, no token text.

**Manual step:** write down the `bio` value. Test 29 puts it back.

---

### Test 21 — Edit own profile

**What it is for:** shows that a person can change their own profile, and that the outer spaces of a text are removed before it is saved.

**Before:** logged in as `student01` (test 20).

```text
PATCH http://localhost:3000/api/v1/users/me
```

Body (raw, JSON). The spaces at both ends are there on purpose:

```json
{
  "bio": "  Testing the profile route  "
}
```

**Expected:** status `200 OK`. The reply is the full own profile (the same shape as test 20), with `"bio": "Testing the profile route"` and no spaces at the ends. Every other field is unchanged.

---

### Test 22 — Edit with an extra `role` field

**What it is for:** shows that nobody can make themselves an admin through the profile edit. The whole request is refused, so even the valid part is not saved.

**Before:** logged in as `student01`.

```text
PATCH http://localhost:3000/api/v1/users/me
```

Body (raw, JSON):

```json
{
  "bio": "Should not be saved",
  "role": "admin"
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "role", "message": "property role should not exist" }
  ]
}
```

**Manual check:** send `GET /users/me/profile`. The `bio` must still be `Testing the profile route`, not `Should not be saved`. (Checked on 20 November 2026.)

---

### Test 23 — Edit with a bad `academic_year`

**What it is for:** shows that the year must be a whole number from 1 to 6, and that the error names the field in snake_case.

**Before:** logged in as `student01`.

```text
PATCH http://localhost:3000/api/v1/users/me
```

Body (raw, JSON):

```json
{
  "academic_year": 7
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "academic_year", "message": "academic_year must not be greater than 6" }
  ]
}
```

---

### Test 24 — Public profile of another student

**What it is for:** shows what a leader will see when a student asks to join a group. The public profile has no email and no role.

**Before:** logged in as `student01`. The second seed student (id `3`) is `active`.

```text
GET http://localhost:3000/api/v1/users/3/profile
```

Body: none.

**Expected:** status `200 OK`. The keys are exactly `id`, `name`, `department`, `academic_year`, `bio`, `subjects`. On 20 November 2026 the reply was:

```json
{
  "data": {
    "id": 3,
    "name": "Rafi Sarker",
    "department": "Mathematics",
    "academic_year": 1,
    "bio": "Retaking a course and want steady practice.",
    "subjects": [
      { "id": 5, "name": "Calculus I" },
      { "id": 9, "name": "Digital Logic Design" },
      { "id": 12, "name": "Technical Writing" }
    ]
  }
}
```

No `email`, no `role`, no `status`, no `password_hash`.

---

### Test 25 — Public profile of a suspended student

**What it is for:** shows that a suspended account never appears in a public view. The reply is the same `404` as an unknown id, so nobody can tell that the account exists.

**Before:** logged in as `student01`. Suspend the second seed student with the SQL in "Cleanup SQL" above.

```text
GET http://localhost:3000/api/v1/users/3/profile
```

Body: none.

**Expected:** status `404 Not Found`.

```json
{
  "status_code": 404,
  "message": "This profile does not exist",
  "errors": []
}
```

**Cleanup (right after the image):** restore the second seed student with the SQL above, then send the test 24 request again. It must give `200`.

---

### Test 26 — Add a subject

**What it is for:** shows that a student can add a subject of interest. The reply is the added subject with only its id and name.

**Before:** logged in as `student01`. Pick an active subject that is not in her list. On 20 November 2026 subject `5` ("Calculus I") was free.

```text
POST http://localhost:3000/api/v1/users/me/subjects
```

Body (raw, JSON):

```json
{
  "subject_id": 5
}
```

**Expected:** status `201 Created`.

```json
{
  "data": {
    "id": 5,
    "name": "Calculus I"
  }
}
```

---

### Test 27 — Add the same subject again

**What it is for:** shows that the same subject cannot be added twice, with a clear message instead of a database error.

**Before:** test 26 is done.

```text
POST http://localhost:3000/api/v1/users/me/subjects
```

Body: the same as test 26.

**Expected:** status `409 Conflict`.

```json
{
  "status_code": 409,
  "message": "This subject is already in your list",
  "errors": []
}
```

---

### Test 28 — Remove a subject

**What it is for:** shows that a student can remove a subject from their own list. This also puts the list back to the seed state.

**Before:** test 26 is done (subject `5` is in the list).

```text
DELETE http://localhost:3000/api/v1/users/me/subjects/5
```

Body: none.

**Expected:** status `200 OK`.

```json
{
  "data": null
}
```

---

### Test 29 — Own profile without a login

**What it is for:** shows that the profile routes are locked. Without a login cookie, the reply is `401` with no profile data.

**Before:**
1. Logged in as `student01`. Put the bio back to the value written down in test 20 (it was `null` on 20 November 2026): `PATCH http://localhost:3000/api/v1/users/me` with the body `{ "bio": null }`. Expect `200`.
2. Send `GET /users/me/profile` and check that it matches test 20 again.
3. Log out: `POST http://localhost:3000/api/v1/auth/logout`, body none. Expect `200` with `{ "data": null }`.

```text
GET http://localhost:3000/api/v1/users/me/profile
```

Body: none.

**Expected:** status `401 Unauthorized`.

```json
{
  "status_code": 401,
  "message": "Please log in to continue",
  "errors": []
}
```

**Cleanup:** run the "Check the two seed students after round 2" query in DBeaver. Both rows must match the expected values.

---

### Test 30 — Create a group

**What it is for:** shows that a student can create a study group and becomes its leader at once. The reply is the group page, with seats left worked out and no emails.

**Before:** log in as `student01` with the body of test 14, in the same Postman window. Send `GET http://localhost:3000/api/v1/subjects` and `GET http://localhost:3000/api/v1/levels`, and pick one active id from each. On 22 November 2026 subject `2` ("Algorithms") and level `2` ("Intermediate") were used.

```text
POST http://localhost:3000/api/v1/groups
```

Body (raw, JSON). Use an exam date in the future:

```json
{
  "title": "Data Structures exam prep",
  "subject_id": 2,
  "level_id": 2,
  "description": "Weekly practice with past papers.",
  "exam_date": "2026-12-20",
  "mode": "online",
  "max_size": 5
}
```

**Expected:** status `201 Created`. On 22 November 2026 the reply was:

```json
{
  "data": {
    "id": 26,
    "title": "Data Structures exam prep",
    "topic": null,
    "description": "Weekly practice with past papers.",
    "exam_date": "2026-12-20",
    "mode": "online",
    "location": null,
    "max_size": 5,
    "member_count": 1,
    "seats_left": 4,
    "status": "active",
    "members_can_post": false,
    "created_at": "2026-11-21T19:56:21.926Z",
    "subject": { "id": 2, "name": "Algorithms" },
    "level": { "id": 2, "name": "Intermediate" },
    "leader": { "id": 2, "name": "Anika Rahman" },
    "my_role": "leader"
  }
}
```

`created_at` is in UTC. 19:56 UTC on 21 November is 01:56 on 22 November in Dhaka. The leader has no email. **Write down the group `id`.** Tests 34 to 39 use it.

---

### Test 31 — Create an in-person group with no location

**What it is for:** shows that an in-person group must say where it meets.

**Before:** logged in as `student01`.

```text
POST http://localhost:3000/api/v1/groups
```

Body (raw, JSON):

```json
{
  "title": "Calculus study circle",
  "subject_id": 2,
  "description": "We meet on campus to solve problems together.",
  "mode": "in_person",
  "max_size": 4
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "An in-person group needs a location",
  "errors": []
}
```

No group is created, because the check runs before anything is saved.

---

### Test 32 — Create a group with a past exam date

**What it is for:** shows that a new group cannot have an exam date that has already passed, because search would hide it at once.

**Before:** logged in as `student01`.

```text
POST http://localhost:3000/api/v1/groups
```

Body (raw, JSON):

```json
{
  "title": "Old exam revision",
  "subject_id": 2,
  "description": "Revision for an exam that already happened.",
  "exam_date": "2025-06-01",
  "mode": "online",
  "max_size": 4
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "The exam date cannot be in the past",
  "errors": []
}
```

---

### Test 33 — Create a group with an extra `leader_id` field

**What it is for:** shows that nobody can choose the leader by hand. The leader is always the logged-in person.

**Before:** logged in as `student01`.

```text
POST http://localhost:3000/api/v1/groups
```

Body (raw, JSON):

```json
{
  "title": "Sneaky group",
  "subject_id": 2,
  "description": "Trying to choose the leader by hand.",
  "mode": "online",
  "max_size": 4,
  "leader_id": 1
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "leader_id", "message": "property leader_id should not exist" }
  ]
}
```

No group is created.

---

### Test 34 — Another student views the group

**What it is for:** shows what a student sees before asking to join: the group page with no role and no email.

**Before:** log in as the second seed student. A new login replaces the cookie, so Postman becomes this student:

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student02@studycircle.test", "password": "Student@12345" }
```

Expect `200` with the name "Rafi Sarker".

```text
GET http://localhost:3000/api/v1/groups/26
```

Body: none. (Use the id from test 30.)

**Expected:** status `200 OK`. The same group page as test 30, with `"my_role": null`, `"seats_left": 4`, and `"leader": { "id": 2, "name": "Anika Rahman" }`. No email anywhere. (After round 5, Rafi is a member of group 26, so a new run shows `"my_role": "member"`.)

---

### Test 35 — View an unknown group

**What it is for:** shows that an unknown group id gives a clean `404`. A removed, deleted, or archived group gives the same reply.

**Before:** logged in as the second seed student (test 34).

```text
GET http://localhost:3000/api/v1/groups/99999
```

Body: none.

**Expected:** status `404 Not Found`.

```json
{
  "status_code": 404,
  "message": "This group does not exist",
  "errors": []
}
```

---

### Test 36 — The leader edits the group

**What it is for:** shows that the leader can change the group, that outer spaces are removed, and that seats left follows the new size.

**Before:** log back in as `student01` with the body of test 14. Expect `200` with the name "Anika Rahman".

```text
PATCH http://localhost:3000/api/v1/groups/26
```

Body (raw, JSON). The spaces around the title are there on purpose:

```json
{ "title": "  Trees and graphs exam prep  ", "max_size": 8 }
```

**Expected:** status `200 OK`. The full group page, with `"title": "Trees and graphs exam prep"` (no spaces at the ends), `"max_size": 8`, `"seats_left": 7`, and `"my_role": "leader"`. Every other field is unchanged.

---

### Test 37 — A student who is not the leader edits the group

**What it is for:** shows that only the leader can change a group. Another student can see it, but gets `403` when they try to change it.

**Before:** logged in as the second seed student (run this right after test 35, before logging back in as `student01`).

```text
PATCH http://localhost:3000/api/v1/groups/26
```

Body (raw, JSON):

```json
{ "title": "Taken over by Rafi" }
```

**Expected:** status `403 Forbidden`.

```json
{
  "status_code": 403,
  "message": "Only the group leader can do this",
  "errors": []
}
```

The title does not change.

---

### Test 38 — Edit with an empty body

**What it is for:** shows that an empty change is refused with a plain sentence, because it is most likely a form mistake.

**Before:** logged in as `student01` (test 36).

```text
PATCH http://localhost:3000/api/v1/groups/26
```

Body (raw, JSON):

```json
{}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Send at least one field to change",
  "errors": []
}
```

---

### Test 39 — DBeaver: the group and its one leader row

**What it is for:** shows that the group row and the leader's member row were saved together, and that the group has exactly one member, the leader.

**Run in DBeaver** (`studycircle`). The query shows no emails:

```sql
SELECT g.id AS group_id, g.title, g.leader_id, g.max_size, g.status AS group_status,
       gm.user_id, gm.role, gm.status AS member_status, gm.joined_at
FROM groups g
JOIN group_members gm ON gm.group_id = g.id
WHERE g.id = 26;
```

**Expected:** exactly 1 row: `group_id` 26, `title` "Trees and graphs exam prep", `leader_id` 2, `max_size` 8, `group_status` `active`, `user_id` 2, `role` `leader`, `member_status` `active`. (This was true on 22 November 2026, before round 5. After round 5 there is a second row for Rafi, unless the optional cleanup SQL was run.)

**Manual step:** widen the columns before saving the image, so the full title and the column names show.

**Note:** DBeaver may show `joined_at` as `19:56:21 +06`. This was not a display quirk: before the fix of 17 December 2026, the stored value was 6 hours early, because the app connection ran on Dhaka time (see the note on time zones at the start of Section 7). Since the fix and the one-time repair, DBeaver shows `01:56:21 +06`, the same moment as `created_at` in test 30 (19:56 UTC).

**Cleanup:** none. Group 26 stays as demo data. `npm run seed` removes it, because the seed wipes the development database.

---

### Test 40 — Search groups with no filters

**What it is for:** shows that a logged-in student gets the first page of open groups as small cards, with a `meta` block for paging. A card has no description, no status, and no email.

**Before:** log in as `student01` with the body of test 14, in the same Postman window. Expect `200` with the name "Anika Rahman".

```text
GET http://localhost:3000/api/v1/groups
```

Body: none.

**Expected:** status `200 OK`. On 22 November 2026:
1. `data` has 10 cards, newest first by `created_at`. The first card is group 26, "Trees and graphs exam prep", with `seats_left` 7.
2. No card has `description`, `status`, `is_flagged`, or any `email`.
3. No card has an `exam_date` before today.
4. Full groups still show, with `seats_left` 0 (groups 2 and 8).
5. `meta` is `{ "page": 1, "limit": 10, "total": 13, "total_pages": 2 }`.

---

### Test 41 — Search groups, page 2

**What it is for:** shows that paging works. Page 2 holds the rest of the groups, and `meta` says which page it is.

**Before:** logged in as `student01` (test 40).

```text
GET http://localhost:3000/api/v1/groups?page=2
```

Body: none.

**Expected:** status `200 OK`. On 22 November 2026, `data` had exactly 3 cards: groups 12, 4, and 15. None of them is on page 1, and all are older than the last card of page 1. `meta` is `{ "page": 2, "limit": 10, "total": 13, "total_pages": 2 }`.

---

### Test 42 — Search groups by subject

**What it is for:** shows that the subject filter works, and that `subject_id=2`, which arrives as text in the address, is turned into a number and accepted.

**Before:** logged in as `student01`.

```text
GET http://localhost:3000/api/v1/groups?subject_id=2
```

Body: none.

**Expected:** status `200 OK`. On 22 November 2026, `data` had exactly 3 cards, newest first: groups 26, 14, and 2. Every card has `"subject": { "id": 2, "name": "Algorithms" }`. `meta` is `{ "page": 1, "limit": 10, "total": 3, "total_pages": 1 }`.

**Tip:** the address box holds only the address. If `GET` is pasted into it too, Postman shows "Invalid protocol" and sends nothing.

---

### Test 43 — Search groups by nearest exam first

**What it is for:** shows the "exam soonest" sort. The nearest exam comes first. Groups with no exam date go to the end. `limit=20` puts every group on one page, so the end of the list can be checked.

**Before:** logged in as `student01`.

```text
GET http://localhost:3000/api/v1/groups?sort=exam_soonest&limit=20
```

Body: none.

**Expected:** status `200 OK`. On 22 November 2026 the order was:

| # | Group id | `exam_date` |
|---|---|---|
| 1 | 2 | 2026-11-24 |
| 2 | 8 | 2026-11-26 |
| 3 | 14 | 2026-11-29 |
| 4 | 3 | 2026-12-01 |
| 5 | 12 | 2026-12-03 |
| 6 | 6 | 2026-12-07 |
| 7 | 18 | 2026-12-10 |
| 8 | 9 | 2026-12-13 |
| 9 | 26 | 2026-12-20 |
| 10 | 15 | 2026-12-22 |
| 11 | 4 | null |
| 12 | 10 | null |
| 13 | 16 | null |

Groups with the same exam date (or no date) come with the smallest id first. `meta` is `{ "page": 1, "limit": 20, "total": 13, "total_pages": 1 }`.

---

### Test 44 — Search with no matching group

**What it is for:** shows that a search that finds nothing gives a normal `200` with an empty list, not an error. The frontend shows the "Create your own group" button in this case.

**Before:** logged in as `student01`.

```text
GET http://localhost:3000/api/v1/groups?q=quantum
```

Body: none. (No seed group has "quantum" in its title or topic.)

**Expected:** status `200 OK`.

```json
{
  "data": [],
  "meta": { "page": 1, "limit": 10, "total": 0, "total_pages": 0 }
}
```

No `status_code`, `message`, or `errors` keys.

---

### Test 45 — Search with an exam range that ends before it starts

**What it is for:** shows that an exam range that could never match (the first day after the last day) is refused with a plain sentence.

**Before:** logged in as `student01`.

```text
GET http://localhost:3000/api/v1/groups?exam_from=2026-12-20&exam_to=2026-12-01
```

Body: none.

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "The first exam day cannot be after the last exam day",
  "errors": []
}
```

---

### Test 46 — Search with a bad subject id

**What it is for:** shows that a filter value that can never be an id is refused, and that the error names the field in snake_case.

**Before:** logged in as `student01`.

```text
GET http://localhost:3000/api/v1/groups?subject_id=abc
```

Body: none.

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "subject_id", "message": "subject_id must not be greater than 2147483647" },
    { "field": "subject_id", "message": "subject_id must not be less than 1" },
    { "field": "subject_id", "message": "subject_id must be an integer number" }
  ]
}
```

The three messages may come in a different order. Every `field` is `subject_id`, never `subjectId`.

---

### Test 47 — Search with an unknown query key

**What it is for:** shows that the search refuses any key it does not list, so nobody can add a key like `status` to see closed or removed groups.

**Before:** logged in as `student01`.

```text
GET http://localhost:3000/api/v1/groups?status=removed
```

Body: none.

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "status", "message": "property status should not exist" }
  ]
}
```

---

### Test 48 — Search without a login

**What it is for:** shows that the search is locked. Only logged-in students can see the groups.

**Before:** log out: `POST http://localhost:3000/api/v1/auth/logout`, body none. Expect `200` with `{ "data": null }`.

```text
GET http://localhost:3000/api/v1/groups
```

Body: none.

**Expected:** status `401 Unauthorized`.

```json
{
  "status_code": 401,
  "message": "Please log in to continue",
  "errors": []
}
```

No `data` key.

---

### Test 49 — Send a join request

**What it is for:** shows that a student can ask to join a group with a short message. The reply is the student's own view of the request, with no leader id and no email.

**Before:** check group 26 with the "Check group 26 before round 5" query above (`max_size` 8, 1 active member). Log in as the second seed student (test 34 body), and expect `200` with the name "Rafi Sarker". Rafi must not be a member of group 26 and must have no pending request for it.

```text
POST http://localhost:3000/api/v1/groups/26/join-requests
```

Body (raw, JSON). The spaces around the message are there on purpose:

```json
{
  "message": "  I am in the same section and need help with trees  "
}
```

**Expected:** status `201 Created`. The reply has exactly these keys, in this shape:

```json
{
  "data": {
    "id": 110,
    "group_id": 26,
    "group_title": "Trees and graphs exam prep",
    "status": "pending",
    "message": "I am in the same section and need help with trees",
    "review_note": null,
    "reviewed_at": null,
    "created_at": "2026-11-22T17:30:00.000Z"
  }
}
```

1. The `id` is a new number. Right after a fresh seed (109 requests) it is `110`. **Write it down: this is request A.**
2. The message has no spaces at the start or end.
3. There is no `reviewed_by`, no `user_id`, and no email.
4. `created_at` is in UTC, 6 hours behind Dhaka.

The leader gets a `join_request_received` notification row (checked in test 54's DBeaver query only for the student, and by the e2e tests for the leader).

---

### Test 50 — Send the same join request again

**What it is for:** shows that a student cannot have two pending requests for one group. The database refuses the second one with its partial unique index, and the API turns the database error into a clear `409`.

**Before:** test 49 is done, and Rafi is still logged in.

```text
POST http://localhost:3000/api/v1/groups/26/join-requests
```

Body (raw, JSON):

```json
{
  "message": "Sending the same request again"
}
```

**Expected:** status `409 Conflict`.

```json
{
  "status_code": 409,
  "message": "You already have a pending request for this group",
  "errors": []
}
```

No `data` key. Nothing extra is saved. Request A is still the only request.

---

### Test 51 — The leader lists the pending requests

**What it is for:** shows what a leader sees before deciding. Each pending request comes with the student's name, department, and year, and never an email.

**Before:** the setup step 2 of round 5 is done: `postman01` sent a request to group 26 (request B). Log in as `student01` (test 14 body), and expect `200` with the name "Anika Rahman".

```text
GET http://localhost:3000/api/v1/groups/26/join-requests
```

Body: none.

**Expected:** status `200 OK`.
1. `data` has 2 items, oldest first: request A (Rafi), then request B (Postman One).
2. Each item has `id`, `status` (`pending`), `message`, `review_note`, `reviewed_at`, `created_at`, and `student`.
3. `student` has only `id`, `name`, `department`, and `academic_year`. For Rafi it is `{ "id": 3, "name": "Rafi Sarker", "department": "Mathematics", "academic_year": 1 }`. There is no email.
4. `meta` is `{ "page": 1, "limit": 10, "total": 2, "total_pages": 1 }`.

---

### Test 52 — A member who is not the leader lists the requests

**What it is for:** shows that only the leader can read the requests. A member may see the group, so the honest answer is `403`.

**Before:** tests 54 to 56 are done, so Rafi is a member of group 26. Log in as the second seed student (test 34 body).

```text
GET http://localhost:3000/api/v1/groups/26/join-requests
```

Body: none.

**Expected:** status `403 Forbidden`.

```json
{
  "status_code": 403,
  "message": "Only the group leader can do this",
  "errors": []
}
```

(A student who is not in the group at all gets `404` with the message `This group does not exist`, so a stranger cannot confirm what the group holds.)

---

### Test 53 — A student lists their own requests

**What it is for:** shows that a student can see the state of their own requests, newest first, and that the reply never shows the leader's id.

**Before:** test 49 is done, and Rafi is still logged in.

```text
GET http://localhost:3000/api/v1/users/me/join-requests
```

Body: none.

**Expected:** status `200 OK`.
1. The first item is request A: `status` `pending`, `group_id` 26, `group_title` "Trees and graphs exam prep", `review_note` null.
2. Older seed requests of Rafi may follow. That is normal, because the list is newest first.
3. Every item has exactly these keys: `id`, `group_id`, `group_title`, `status`, `message`, `review_note`, `reviewed_at`, `created_at`. There is no `reviewed_by`.
4. `meta` has `page` 1 and `limit` 10. `total` depends on the seed.

---

### Test 54 — The leader approves a request (transaction success)

**What it is for:** shows the multi-table transaction that approving a request runs. It counts the members, checks `max_size`, adds the member, updates the request, and saves the student's notification. Either all of it is saved or none of it is.

**Before:** logged in as `student01` (test 51). Requests A and B are both pending.

```text
POST http://localhost:3000/api/v1/join-requests/A/approve
```

Replace `A` with the real id. Body: none.

**Expected:** status `200 OK`. The leader view of request A, with `status` `approved`, `reviewed_at` filled, `review_note` null, and `student` Rafi.

**Manual step (DBeaver, query 1).** Replace `A_ID` and `B_ID` with the real ids:

```sql
SELECT jr.id AS request_id, jr.user_id AS student_id, jr.status AS request_status, jr.reviewed_at IS NOT NULL AS is_reviewed, g.max_size, (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = jr.group_id AND gm.status = 'active') AS active_members, (SELECT COUNT(*) FROM notifications n WHERE n.user_id = jr.user_id AND n.type = 'join_request_approved') AS approved_notifications FROM join_requests jr JOIN groups g ON g.id = jr.group_id WHERE jr.id IN (A_ID, B_ID) ORDER BY jr.id;
```

**Expected:**
1. Row A: `student_id` 3, `request_status` `approved`, `is_reviewed` true, `max_size` 8, `active_members` 2, `approved_notifications` 1.
2. Row B: `request_status` `pending`, `is_reviewed` false, `active_members` 2, `approved_notifications` 0.

**Manual step (DBeaver, query 2):**

```sql
SELECT id, group_id, user_id, role, status, joined_at FROM group_members WHERE group_id = 26 ORDER BY id;
```

**Expected:** 2 rows. Anika (user 2) is `leader` and `active`. Rafi (user 3) is `member` and `active`.

---

### Test 55 — The leader approves in a full group (rollback)

**What it is for:** shows the rollback. When the group is full, the transaction stops at the size check, and nothing is saved: no member row, no changed request, no notification.

**Before:** test 54 is done. Make the group full: as `student01`, send `PATCH http://localhost:3000/api/v1/groups/26` with the body `{ "max_size": 2 }`. Expect `200` with `member_count` 2 and `seats_left` 0. (Anika and Rafi are 2 active members, so the size is allowed.)

```text
POST http://localhost:3000/api/v1/join-requests/B/approve
```

Replace `B` with the real id. Body: none.

**Expected:** status `409 Conflict`.

```json
{
  "status_code": 409,
  "message": "This group is full",
  "errors": []
}
```

**Manual step (DBeaver):** run query 1 and query 2 of test 54 again, with the same ids. **Expected:**
1. Row A is still `approved`.
2. Row B is still `pending`, and `is_reviewed` is false.
3. `max_size` is 2 and `active_members` is 2 on both rows.
4. `approved_notifications` is 0 for row B.
5. Query 2 still shows exactly the same 2 rows. There is no row for `postman01`. That is the rollback.

**Cleanup:** do not set the size back yet. Tests 57 and 56 come next. Set `max_size` back to 8 after test 56.

---

### Test 56 — The leader rejects with a reason

**What it is for:** shows that the leader can refuse a request, and that the reason is saved for the student. The outer spaces of the reason are removed.

**Before:** logged in as `student01`. Request B is still pending.

```text
POST http://localhost:3000/api/v1/join-requests/B/reject
```

Body (raw, JSON). The spaces around the reason are there on purpose:

```json
{
  "reason": "  We meet only in the evening  "
}
```

**Expected:** status `200 OK`. The leader view of request B, with `status` `rejected`, `review_note` "We meet only in the evening" (no outer spaces), and `reviewed_at` filled. No member is added, and the student gets a `join_request_rejected` notification.

**Cleanup:** set the size of group 26 back: `PATCH http://localhost:3000/api/v1/groups/26` with the body `{ "max_size": 8 }`. Expect `200` with `seats_left` 6.

---

### Test 57 — The leader rejects with no reason

**What it is for:** shows that a request can never be refused without a real reason, so a student is never left wondering why.

**Before:** logged in as `student01`. Request B is still pending. (Run this before test 56.)

```text
POST http://localhost:3000/api/v1/join-requests/B/reject
```

Body (raw, JSON):

```json
{}
```

**Expected:** status `400 Bad Request`. `message` is `Validation failed`, and `errors` has several items. Every `field` is `reason`, for example `reason must be a string` and `reason must be longer than or equal to 3 characters`. The order may differ. Request B stays pending.

---

### Test 58 — A student cancels their own request

**What it is for:** shows that a student can take back their own pending request, and that it then becomes final.

**Before:** log in as `postman01` (test 07 body). Send a new join request to group 26 as setup: `POST http://localhost:3000/api/v1/groups/26/join-requests` with the body `{ "message": "Trying again in the evening group" }`. Expect `201`. **Write down the id: this is request C.**

```text
POST http://localhost:3000/api/v1/join-requests/C/cancel
```

Body: none.

**Expected:** status `200 OK`. The student view of request C, with `status` `cancelled`, `review_note` null, and `reviewed_at` null. A second cancel of the same request gives `409` with the message `This request has already been answered`.

---

### Test 59 — A student who is not in the group tries to approve

**What it is for:** shows that only the leader can approve. Someone who is not in the group cannot even tell that the request exists.

**Before:** logged in as `postman01`, with request C from test 58's setup (run this before test 58, while C is still pending). `postman01` is not a member of group 26.

```text
POST http://localhost:3000/api/v1/join-requests/C/approve
```

Body: none.

**Expected:** status `404 Not Found`.

```json
{
  "status_code": 404,
  "message": "This join request does not exist",
  "errors": []
}
```

Request C stays pending.

---

### Test 60 — Join request rate limit

**What it is for:** shows that sending too many join requests in one minute is blocked, so a script cannot spam every group.

**Before:** logged in as `postman01`. Wait 60 seconds after the last send, or restart the backend. The counts are in memory, and they are counted per address, not per person. Request C must be cancelled (test 58), so nothing is pending.

```text
POST http://localhost:3000/api/v1/groups/26/join-requests
```

Body (raw, JSON):

```json
{}
```

**Manual steps:** click **Send** 11 times, one after the other, within a minute.
1. Call 1 gives `201`, because nothing is pending.
2. Calls 2 to 10 give `409` (a pending request already exists). They still count toward the limit.
3. Call 11 gives `429`.

**Expected on call 11:** status `429 Too Many Requests`.

```json
{
  "status_code": 429,
  "message": "Too many requests. Please try again later",
  "errors": []
}
```

**Manual check:** in the response **Headers** tab, `Retry-After` is there. It is a number of seconds, close to 60.

**Cleanup:** call 1 left one pending request from `postman01`. Run the "Cancel the pending requests of group 26 after test 60" SQL above.

---

### Test 61 — A stranger lists the members

**What it is for:** shows that someone who is not in the group cannot see who is inside it. The reply is the same `404` as for a group that does not exist.

**Before:** run the "Check group 26 before round 6" query above. Log in as `postman01` (test 07 body), and expect `200` with the name "Postman One". `postman01` is not a member of group 26.

```text
GET http://localhost:3000/api/v1/groups/26/members
```

Body: none.

**Expected:** status `404 Not Found`.

```json
{
  "status_code": 404,
  "message": "This group does not exist",
  "errors": []
}
```

No `data` key and no member names.

---

### Test 62 — An active member lists the members

**What it is for:** shows who a member sees inside the group: the leader first, then the oldest member, with only safe profile fields and no email.

**Before:**
1. Still logged in as `postman01`, send a join request as setup: `POST http://localhost:3000/api/v1/groups/26/join-requests` with the body `{ "message": "I want to practise trees and graphs with this group" }`. Expect `201`. **Write down the id: this is request D.**
2. Log in as `student01` (test 14 body). Expect `200` with the name "Anika Rahman".
3. Approve request D: `POST http://localhost:3000/api/v1/join-requests/D/approve`, body none. Expect `200` with `status` `approved`. Group 26 now has 3 active members.

```text
GET http://localhost:3000/api/v1/groups/26/members
```

Body: none.

**Expected:** status `200 OK`. On 16 December 2026 the reply was:

```json
{
  "data": [
    { "user_id": 2, "name": "Anika Rahman", "department": "Physics", "academic_year": 2, "role": "leader", "joined_at": "2026-11-21T19:56:21.940Z" },
    { "user_id": 3, "name": "Rafi Sarker", "department": "Mathematics", "academic_year": 1, "role": "member", "joined_at": "2026-12-11T04:07:02.679Z" },
    { "user_id": 34, "name": "Postman One", "department": "CSE", "academic_year": 2, "role": "member", "joined_at": "2026-12-15T18:00:29.664Z" }
  ]
}
```

1. The leader comes first, then the other members, oldest `joined_at` first.
2. Each person has exactly the keys `user_id`, `name`, `department`, `academic_year`, `role`, `joined_at`.
3. No `email`, no `status`, no `meta` block.

The `joined_at` times and the `user_id` of `postman01` change from run to run. Write down the `user_id` of `postman01`. Tests 66 to 69 use it (34 on 16 December 2026).

---

### Test 63 — The leader hands leadership to herself

**What it is for:** shows that a handover to the person who already leads is refused with a plain sentence.

**Before:** logged in as `student01` (test 62), the leader of group 26.

```text
POST http://localhost:3000/api/v1/groups/26/handover
```

Body (raw, JSON):

```json
{
  "new_leader_id": 2
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "You are already the leader of this group",
  "errors": []
}
```

Nothing changes.

---

### Test 64 — The leader tries to remove herself

**What it is for:** shows that the leader cannot remove herself, because that would leave the group with no leader. The message points to the leave route instead.

**Before:** logged in as `student01`, the leader of group 26.

```text
DELETE http://localhost:3000/api/v1/groups/26/members/2
```

Body: none.

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "The leader cannot remove themselves. Use leave instead",
  "errors": []
}
```

Anika stays the active leader.

---

### Test 65 — The leader hands over leadership

**What it is for:** shows that a handover is instant, with no accept step. One transaction changes `groups.leader_id` and both member roles together, and the new leader gets a `became_leader` notification. The old leader stays as a normal member.

**Before:** logged in as `student01`. Rafi (id 3) is an active member.

```text
POST http://localhost:3000/api/v1/groups/26/handover
```

Body (raw, JSON):

```json
{
  "new_leader_id": 3
}
```

**Expected:** status `200 OK`.

```json
{
  "data": {
    "group_id": 26,
    "leader_id": 3,
    "previous_leader_id": 2
  }
}
```

**Manual step (DBeaver, the leader query).** This query is used again in tests 66 and 70:

```sql
SELECT gm.user_id, gm.role, gm.status, g.leader_id, (SELECT COUNT(*) FROM notifications n WHERE n.user_id = gm.user_id AND n.type = 'became_leader' AND (n.payload->>'group_id')::int = 26) AS became_leader_notes FROM group_members gm JOIN groups g ON g.id = gm.group_id WHERE gm.group_id = 26 AND gm.status = 'active' ORDER BY gm.user_id;
```

**Expected:** 3 rows. User 2 is `member`, user 3 is `leader`, user 34 is `member`, all `active`. `leader_id` is 3 on every row. `became_leader_notes` is 1 for user 3 and 0 for the others.

Stay logged in as `student01`. Test 66 comes next.

---

### Test 66 — A second active leader through a real request

**What it is for:** shows the database safety net. Even if a bug ever let the two leader records disagree, the partial unique index `group_members_one_active_leader_per_group` refuses a second active leader. Prisma gives `P2002`, the API answers `409` with a clear message, and the whole transaction rolls back.

**How it works:** correct code never makes a second leader, so a bug is made up by hand first. `groups.leader_id` is pointed at Anika, while Rafi still holds the active leader row. Anika then hands over to `postman01`. The code believes Anika leads, so it would make `postman01` a second active leader. The index stops it.

**Before:** test 65 is done. Logged in as `student01`.

**Step 1 (DBeaver), the made-up bug:**

```sql
UPDATE groups SET leader_id = 2, updated_at = now() WHERE id = 26;
```

**Step 2 (Postman):**

```text
POST http://localhost:3000/api/v1/groups/26/handover
```

Body (raw, JSON). Use the `user_id` of `postman01` from test 62:

```json
{
  "new_leader_id": 34
}
```

**Expected:** status `409 Conflict`.

```json
{
  "status_code": 409,
  "message": "This group already has a leader. Please try again",
  "errors": []
}
```

The `P2002` code is not shown in the reply, because the service catches it and gives this sentence instead. The unit tests check that mapping, and the e2e tests run the same case against the test database.

**Step 3 (DBeaver):** run the leader query of test 65. **Expected:** the same 3 rows as test 65, except that `leader_id` is 2 (the made-up bug). Only Rafi is `leader`, and `postman01` has 0 `became_leader` notifications. Nothing was saved.

**Cleanup (right after the image):** run the "Undo the made-up bug of test 66" SQL above, then the leader query again. `leader_id` must be 3 on every row.

---

### Test 67 — A member who is not the leader tries a handover

**What it is for:** shows that only the current leader can hand over leadership. A member may see the group, so the honest answer is `403`.

**Before:** log in as `postman01` (test 07 body). `postman01` is a normal member of group 26, and Rafi is the leader.

```text
POST http://localhost:3000/api/v1/groups/26/handover
```

Body (raw, JSON):

```json
{
  "new_leader_id": 2
}
```

**Expected:** status `403 Forbidden`.

```json
{
  "status_code": 403,
  "message": "Only the group leader can do this",
  "errors": []
}
```

Rafi stays the leader. (A student who is not in the group at all gets `404` with the message `This group does not exist`.)

---

### Test 68 — The leader removes a member

**What it is for:** shows that the leader can remove a member. The row is not deleted. It becomes `removed`, with the time and the leader who did it, so the history stays.

**Before:** log in as the second seed student (test 34 body). Expect `200` with the name "Rafi Sarker". Rafi leads group 26.

```text
DELETE http://localhost:3000/api/v1/groups/26/members/34
```

Use the `user_id` of `postman01` from test 62. Body: none.

**Expected:** status `200 OK`.

```json
{
  "data": {
    "group_id": 26,
    "user_id": 34,
    "status": "removed"
  }
}
```

**Manual step (DBeaver):**

```sql
SELECT gm.user_id, gm.role, gm.status, gm.left_at IS NOT NULL AS has_left_at, gm.removed_by, g.leader_id FROM group_members gm JOIN groups g ON g.id = gm.group_id WHERE gm.group_id = 26 AND gm.user_id IN (2, 3, 34) ORDER BY gm.user_id;
```

**Expected:** 3 rows. User 2 is `member` and `active`. User 3 is `leader` and `active`. User 34 is `member` and `removed`, with `has_left_at` true and `removed_by` 3. `leader_id` is 3 on every row.

---

### Test 69 — The removed member lists the members with their own login

**What it is for:** shows that a removed member loses access at once. Every member-only route reads the member row on each request, so a fresh login changes nothing.

**Before:** log in as `postman01` (test 07 body). Expect `200` with the name "Postman One".

```text
GET http://localhost:3000/api/v1/groups/26/members
```

Body: none.

**Expected:** status `404 Not Found`, the same reply as test 61.

```json
{
  "status_code": 404,
  "message": "This group does not exist",
  "errors": []
}
```

**Manual checks (no image):**
1. `POST http://localhost:3000/api/v1/groups/26/leave`, body none, gives `404` with `This group does not exist`.
2. `GET http://localhost:3000/api/v1/groups/26` gives `200` with `"my_role": null` and `"member_count": 2`. The group stays visible, but `postman01` is no longer inside.

A removed member may come back only through a new join request that the leader approves.

---

### Test 70 — The leader leaves (auto-promote)

**What it is for:** shows the auto-promote. When the leader leaves, the longest-standing active member becomes the leader in the same transaction, both leader records change together, and the new leader is told. The group is never left without a leader.

**Before:** log in as the second seed student (test 34 body). Expect `200` with the name "Rafi Sarker". Rafi leads group 26, and Anika is the only other active member.

```text
POST http://localhost:3000/api/v1/groups/26/leave
```

Body: none.

**Expected:** status `200 OK`.

```json
{
  "data": {
    "group_id": 26,
    "my_status": "left",
    "new_leader_id": 2,
    "group_archived": false
  }
}
```

**Manual step (DBeaver):**

```sql
SELECT gm.user_id, gm.role, gm.status, gm.left_at IS NOT NULL AS has_left_at, g.leader_id, g.status AS group_status, (SELECT COUNT(*) FROM notifications n WHERE n.user_id = gm.user_id AND n.type = 'became_leader' AND (n.payload->>'group_id')::int = 26) AS became_leader_notes FROM group_members gm JOIN groups g ON g.id = gm.group_id WHERE gm.group_id = 26 AND gm.user_id IN (2, 3, 34) ORDER BY gm.user_id;
```

**Expected:** 3 rows. User 2 is `leader` and `active`, with `became_leader_notes` 1. User 3 is `member` and `left`, with `has_left_at` true (its 1 note is the old one from test 65). User 34 stays `removed`. `leader_id` is 2 on every row, and `group_status` is `active`.

**Cleanup:** none. Group 26 is back to Anika as the leader and the only active member, with `max_size` 8.

---

### Test 71 — A stranger lists the sessions of a group

**What it is for:** shows that someone who is not an active member of a group cannot see its sessions. The reply is the same `404` as for a group that does not exist.

**Before:** logged in as `postman01`, who is not an active member of group 26. (In round 7 this test ran last, right after test 98, when `postman01` had just been removed again. It can also run first, before request E.)

```text
GET http://localhost:3000/api/v1/groups/26/sessions
```

Body: none.

**Expected:** status `404 Not Found`.

```json
{
  "status_code": 404,
  "message": "This group does not exist",
  "errors": []
}
```

No `data` key and no session details.

---

### Test 72 — The leader creates a session with a Bangladesh time

**What it is for:** shows that the leader can plan a session, that a time written on the Bangladesh clock (`+06:00`) is sent back in UTC, and that the server works out the end time.

**Before:** setup steps 1 to 3 of round 7 are done (requests E and F approved). Logged in as `student01`.

```text
POST http://localhost:3000/api/v1/groups/26/sessions
```

Body (raw, JSON):

```json
{
  "title": "Graph traversal practice",
  "topic": "BFS and DFS",
  "scheduled_at": "2026-12-20T18:00:00+06:00",
  "duration_minutes": 90,
  "mode": "online",
  "meeting_link": "https://meet.example.com/graph-practice"
}
```

**Expected:** status `201 Created`. On 17 December 2026 the reply was:

```json
{
  "data": {
    "id": 56,
    "group_id": 26,
    "group_title": "Trees and graphs exam prep",
    "title": "Graph traversal practice",
    "topic": "BFS and DFS",
    "description": null,
    "scheduled_at": "2026-12-20T12:00:00.000Z",
    "duration_minutes": 90,
    "ends_at": "2026-12-20T13:30:00.000Z",
    "mode": "online",
    "location": null,
    "meeting_link": "https://meet.example.com/graph-practice",
    "status": "scheduled",
    "cancel_reason": null,
    "attending_count": 0,
    "i_am_attending": false,
    "created_at": "2026-12-17T08:46:39.987Z",
    "updated_at": "2026-12-17T08:46:39.987Z",
    "attendees": []
  }
}
```

1. `scheduled_at` is 12:00 UTC, because 18:00 in Dhaka is 12:00 UTC.
2. `ends_at` is 90 minutes later. It is worked out, never stored.
3. No `created_by` and no email.

**Write down the `id`: this is session S1** (56 on 17 December 2026). Use a start date in the future when you run it again.

---

### Test 73 — Create a session with no time zone

**What it is for:** shows that a time with no zone is refused, because the server clock runs in UTC and would move the session by six hours.

**Before:** logged in as `student01`.

```text
POST http://localhost:3000/api/v1/groups/26/sessions
```

Body (raw, JSON):

```json
{
  "title": "Graph traversal practice",
  "scheduled_at": "2026-12-21T18:00:00",
  "duration_minutes": 90,
  "mode": "online",
  "meeting_link": "https://meet.example.com/graph-practice"
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    {
      "field": "scheduled_at",
      "message": "scheduled_at must be a date and time with a time zone, like 2026-12-20T18:00:00+06:00"
    }
  ]
}
```

No session is created.

---

### Test 74 — Create an online session with a location

**What it is for:** shows the place and link rule: an online session needs a link and no place.

**Before:** logged in as `student01`.

```text
POST http://localhost:3000/api/v1/groups/26/sessions
```

Body (raw, JSON):

```json
{
  "title": "Graph traversal practice",
  "scheduled_at": "2026-12-21T18:00:00+06:00",
  "duration_minutes": 90,
  "mode": "online",
  "meeting_link": "https://meet.example.com/graph-practice",
  "location": "Library room 2"
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "An online session cannot have a location",
  "errors": []
}
```

---

### Test 75 — DBeaver: the `session_created` notifications

**What it is for:** shows that creating a session saved one `session_created` notification for each other active member, and none for the leader who created it.

**Run in DBeaver** (`studycircle`). Replace `56` with the id of S1. The query shows no emails:

```sql
SELECT n.user_id, u.name, n.type, n.payload->>'message' AS message, (n.payload->>'related_id')::int AS related_id, n.read_at IS NULL AS is_unread FROM notifications n JOIN users u ON u.id = n.user_id WHERE n.type = 'session_created' AND (n.payload->>'related_id')::int = 56 ORDER BY n.user_id;
```

**Expected:** exactly 2 rows: user 3 (Rafi Sarker) and user 34 (Postman One), each with the message `New session in Trees and graphs exam prep: Graph traversal practice`, `related_id` 56, and `is_unread` true. No row for user 2 (Anika).

---

### Test 76 — "Mark as completed" before the start

**What it is for:** shows that a session that has not started cannot be completed.

**Before:** logged in as `student01`. S1 starts in the future.

```text
POST http://localhost:3000/api/v1/sessions/56/complete
```

Body: none.

**Expected:** status `409 Conflict`.

```json
{
  "status_code": 409,
  "message": "A session can be marked as completed only after it starts",
  "errors": []
}
```

---

### Test 77 — The leader edits a session

**What it is for:** shows that the leader can change a session, that outer spaces are removed, that the fields not sent stay the same, and that `ends_at` follows the new length.

**Before:** logged in as `student01`.

```text
PATCH http://localhost:3000/api/v1/sessions/56
```

Body (raw, JSON). The spaces around the description are there on purpose:

```json
{
  "description": "  Bring the 2024 past paper  ",
  "duration_minutes": 120
}
```

**Expected:** status `200 OK`. The full session page, with `"description": "Bring the 2024 past paper"`, `"duration_minutes": 120`, and `"ends_at": "2026-12-20T14:00:00.000Z"`. `scheduled_at` and `title` are unchanged.

---

### Test 78 — The leader cancels a session with a reason

**What it is for:** shows that the leader can call a session off, that the reason is saved without outer spaces, and that the session becomes final.

**Before:** logged in as `student01`. Setup: create a second session (S2):

`POST http://localhost:3000/api/v1/groups/26/sessions` with the body:

```json
{
  "title": "Shortest path revision",
  "scheduled_at": "2026-12-22T18:00:00+06:00",
  "duration_minutes": 60,
  "mode": "in_person",
  "location": "Library room 2"
}
```

Expect `201` with `mode` `in_person`, `location` "Library room 2", and `meeting_link` null. **Write down the `id`: this is session S2** (57 on 17 December 2026).

```text
POST http://localhost:3000/api/v1/sessions/57/cancel
```

Body (raw, JSON):

```json
{
  "cancel_reason": "  The library is closed that day  "
}
```

**Expected:** status `200 OK`. The full session page, with `"status": "cancelled"` and `"cancel_reason": "The library is closed that day"`. The other active members get a `session_cancelled` notification (seen in test 85).

---

### Test 79 — The leader writes a post

**What it is for:** shows that the leader can post inside the group, that the body is trimmed, and that the reply has no email.

**Before:** logged in as `student01`.

```text
POST http://localhost:3000/api/v1/groups/26/posts
```

Body (raw, JSON):

```json
{
  "title": "Exam tips",
  "body": "  Practise BFS and DFS on paper before Sunday.  "
}
```

**Expected:** status `201 Created`. On 17 December 2026 the reply was:

```json
{
  "data": {
    "id": 27,
    "group_id": 26,
    "title": "Exam tips",
    "body": "Practise BFS and DFS on paper before Sunday.",
    "is_pinned": false,
    "author": { "id": 2, "name": "Anika Rahman" },
    "author_role": "leader",
    "can_edit": true,
    "can_delete": true,
    "created_at": "2026-12-17T08:57:24.091Z",
    "updated_at": "2026-12-17T08:57:24.091Z"
  }
}
```

**Write down the `id`: this is post P1** (27 on 17 December 2026). The other active members get a `leader_post_created` notification.

---

### Test 80 — The leader pins a post

**What it is for:** shows that the leader can pin a post, so it stays on top of the list.

**Before:** logged in as `student01`. The access cookie lives 15 minutes: if this gives `401`, log in again first.

```text
POST http://localhost:3000/api/v1/posts/27/pin
```

Body: none.

**Expected:** status `200 OK`. The same post, with `"is_pinned": true`. `updated_at` changes too, because every change updates it. At most 3 posts per group can be pinned (the 4th gives `409`, checked by the e2e tests).

---

### Test 81 — A member presses "I will attend"

**What it is for:** shows that a member can say they will come, and that the count follows.

**Before:** log in as the second seed student (test 34 body). Expect `200` with the name "Rafi Sarker".

```text
POST http://localhost:3000/api/v1/sessions/56/attend
```

Body: none.

**Expected:** status `200 OK`.

```json
{
  "data": {
    "session_id": 56,
    "i_am_attending": true,
    "attending_count": 1
  }
}
```

---

### Test 82 — A member's upcoming sessions (the dashboard list)

**What it is for:** shows the home page list: the person's scheduled sessions that have not ended, from every group where they are an active member, the soonest first. A cancelled session never shows.

**Before:** logged in as Rafi.

```text
GET http://localhost:3000/api/v1/users/me/sessions/upcoming
```

Body: none.

**Expected:** status `200 OK`. On 17 December 2026 `data` held only S1 (56), with `"i_am_attending": true` and `"attending_count": 1`. S2 (57) is not there, because it is cancelled. List items have no `attendees` key. `meta` is `{ "page": 1, "limit": 10, "total": 1, "total_pages": 1 }`. Sessions of Rafi's seed groups can also show if they are still ahead.

---

### Test 83 — A member who is not the leader tries to cancel

**What it is for:** shows that only the leader can cancel a session.

**Before:** logged in as Rafi.

```text
POST http://localhost:3000/api/v1/sessions/56/cancel
```

Body: none.

**Expected:** status `403 Forbidden`.

```json
{
  "status_code": 403,
  "message": "Only the group leader can do this",
  "errors": []
}
```

S1 stays `scheduled`.

---

### Test 84 — A member posts while "members can post" is off

**What it is for:** shows that a member cannot post while the group's setting is off (the default).

**Before:** logged in as Rafi. Group 26 has `members_can_post` false.

```text
POST http://localhost:3000/api/v1/groups/26/posts
```

Body (raw, JSON):

```json
{
  "body": "Can we also cover Dijkstra?"
}
```

**Expected:** status `403 Forbidden`.

```json
{
  "status_code": 403,
  "message": "Only the group leader can post in this group",
  "errors": []
}
```

No post is saved.

---

### Test 85 — A member's notification list (the bell)

**What it is for:** shows that the actions of this round reached the member's bell list, newest first, with only safe keys.

**Before:** logged in as Rafi.

```text
GET http://localhost:3000/api/v1/users/me/notifications
```

Body: none.

**Expected:** status `200 OK`. On 17 December 2026 the list was, newest first:

| # | `id` | `type` | `message` | `related_id` |
|---|---|---|---|---|
| 1 | 22 | `leader_post_created` | New post from the leader in Trees and graphs exam prep: Exam tips | 27 |
| 2 | 20 | `session_cancelled` | A session in Trees and graphs exam prep was cancelled: Shortest path revision | 57 |
| 3 | 18 | `session_created` | New session in Trees and graphs exam prep: Shortest path revision | 57 |
| 4 | 16 | `session_created` | New session in Trees and graphs exam prep: Graph traversal practice | 56 |
| 5 | 13 | `join_request_approved` | Your request to join Trees and graphs exam prep was approved | 126 |
| 6 | 9 | `became_leader` | You are now the leader of Trees and graphs exam prep. The previous leader handed it over to you | 26 |
| 7 | 3 | `join_request_approved` | Your request to join Trees and graphs exam prep was approved | 110 |

1. Each item has exactly `id`, `type`, `group_id`, `group_title`, `message`, `related_id`, `is_read`, `read_at`, `created_at`.
2. All are unread (`is_read` false, `read_at` null).
3. No email, no `user_id`, no raw `payload`.
4. `meta` is `{ "page": 1, "limit": 10, "total": 7, "total_pages": 1 }`.

**Write down the `id` of item 1** (22 on 17 December 2026). Tests 87 and 93 use it.

---

### Test 86 — The unread count for the badge

**What it is for:** shows the number for the red badge on the bell icon.

**Before:** logged in as Rafi.

```text
GET http://localhost:3000/api/v1/users/me/notifications/unread-count
```

Body: none.

**Expected:** status `200 OK`.

```json
{
  "data": {
    "unread_count": 7
  }
}
```

---

### Test 87 — Mark one notification as read

**What it is for:** shows that a person can mark one of their own notifications as read, and that the first read time is kept.

**Before:** logged in as Rafi.

```text
POST http://localhost:3000/api/v1/notifications/22/read
```

Body: none.

**Expected:** status `200 OK`. Notification 22, with `"is_read": true` and `read_at` filled (`2026-12-17T09:07:37.840Z` on 17 December 2026). A second click gives `200` with the same `read_at` (also checked by the e2e tests).

---

### Test 88 — Mark all notifications as read

**What it is for:** shows that one click clears the badge, and that a notification already read keeps its first read time.

**Before:** logged in as Rafi. Test 87 is done.

```text
POST http://localhost:3000/api/v1/users/me/notifications/read-all
```

Body: none.

**Expected:** status `200 OK`.

```json
{
  "data": {
    "updated_count": 6
  }
}
```

It is 6, not 7, because notification 22 was already read in test 87.

---

### Test 89 — A member's own groups (the home page list)

**What it is for:** shows the "my groups" list: the person's active memberships, the newest join first, with the role, the seats, and the next session.

**Before:** logged in as Rafi.

```text
GET http://localhost:3000/api/v1/users/me/groups
```

Body: none.

**Expected:** status `200 OK`. On 17 December 2026 the first card was:

```json
{
  "id": 26,
  "title": "Trees and graphs exam prep",
  "subject": { "id": 2, "name": "Algorithms" },
  "level": { "id": 2, "name": "Intermediate" },
  "mode": "online",
  "exam_date": "2026-12-20",
  "status": "active",
  "max_size": 8,
  "member_count": 3,
  "seats_left": 5,
  "my_role": "member",
  "joined_at": "2026-12-17T08:44:27.981Z",
  "next_session_at": "2026-12-20T12:00:00.000Z"
}
```

1. `next_session_at` is S1, not the cancelled S2.
2. Rafi's seed groups follow (groups 19 and 2), with `my_role` `leader` for group 2. A group whose exam has passed still shows here, because this list shows every group the person is in. Only the search hides it.
3. `meta` has `total` 3. No email anywhere.

---

### Test 90 — The leader lets members post

**What it is for:** shows that the leader switches the "members can post" setting with the existing group edit route.

**Before:** log in as `student01` (test 14 body).

```text
PATCH http://localhost:3000/api/v1/groups/26
```

Body (raw, JSON):

```json
{
  "members_can_post": true
}
```

**Expected:** status `200 OK`. The full group page, with `"members_can_post": true` and `"my_role": "leader"`. (A member who tries the same change gets `403`, checked by the e2e tests.)

---

### Test 91 — A member posts while "members can post" is on

**What it is for:** shows that a member can post once the setting is on, and that a member post sends no notification.

**Before:** log in as Rafi (test 34 body).

```text
POST http://localhost:3000/api/v1/groups/26/posts
```

Body (raw, JSON). The same body that got `403` in test 84:

```json
{
  "body": "Can we also cover Dijkstra?"
}
```

**Expected:** status `201 Created`, with `"title": null`, `"author": { "id": 3, "name": "Rafi Sarker" }`, `"author_role": "member"`, `"is_pinned": false`, `"can_edit": true`, and `"can_delete": true`.

**Write down the `id`: this is post P2** (28 on 17 December 2026).

---

### Test 92 — A member edits someone else's post

**What it is for:** shows that only the author can change the words of a post.

**Before:** logged in as Rafi.

```text
PATCH http://localhost:3000/api/v1/posts/27
```

Body (raw, JSON):

```json
{
  "body": "Changed by Rafi"
}
```

**Expected:** status `403 Forbidden`.

```json
{
  "status_code": 403,
  "message": "Only the author can edit this post",
  "errors": []
}
```

P1 keeps its words (checked in test 94's DBeaver query). The leader gets the same `403` on a member's post.

---

### Test 93 — Mark someone else's notification as read

**What it is for:** shows that a person can never touch another person's notification. The reply is the same `404` as for an unknown id.

**Before:** log in as `postman01` (test 07 body).

```text
POST http://localhost:3000/api/v1/notifications/22/read
```

Use the id from test 85 (Rafi's notification). Body: none.

**Expected:** status `404 Not Found`.

```json
{
  "status_code": 404,
  "message": "This notification does not exist",
  "errors": []
}
```

**Manual check (no image):** still as `postman01`, `GET http://localhost:3000/api/v1/sessions/56` gives `200`, because `postman01` is still a member. Test 98 sends the same request after the removal.

---

### Test 94 — The leader deletes a member's post (soft delete)

**What it is for:** shows that the leader can delete any post, and that the row stays in the table with `deleted_at` set.

**Before:** log in as `student01` (test 14 body).

```text
DELETE http://localhost:3000/api/v1/posts/28
```

Body: none.

**Expected:** status `200 OK`.

```json
{
  "data": {
    "id": 28,
    "deleted": true
  }
}
```

**Manual step (DBeaver):**

```sql
SELECT id, group_id, author_id, title, body, is_pinned, deleted_at IS NOT NULL AS is_deleted FROM group_posts WHERE id IN (27, 28) ORDER BY id;
```

**Expected:** 2 rows. Post 27: author 2, title "Exam tips", the body of test 79, `is_pinned` true, `is_deleted` false. Post 28: author 3, title null, "Can we also cover Dijkstra?", `is_pinned` false, `is_deleted` true.

---

### Test 95 — The leader removes a member

**What it is for:** sets up test 98. The leader removes `postman01` again, so their access to sessions and posts ends.

**Before:** logged in as `student01`.

```text
DELETE http://localhost:3000/api/v1/groups/26/members/34
```

Use the `user_id` of `postman01` (34 on 17 December 2026). Body: none.

**Expected:** status `200 OK`.

```json
{
  "data": {
    "group_id": 26,
    "user_id": 34,
    "status": "removed"
  }
}
```

---

### Test 96 — "Mark as completed" after the start

**What it is for:** shows that the leader can mark a session as completed once it has started.

**Before:** logged in as `student01`. S1 must have started. Move its start into the past with the "Move S1 into the past" SQL in "Cleanup SQL" above.

```text
POST http://localhost:3000/api/v1/sessions/56/complete
```

Body: none.

**Expected:** status `200 OK`. The session page, with `"status": "completed"`, `scheduled_at` about 3 hours before the current UTC time, and `attendees` still listing Rafi with `"attended": null`.

---

### Test 97 — The leader marks who came

**What it is for:** shows the attendance record: after "Mark as completed", the leader marks who came and who did not.

**Before:** logged in as `student01`. Test 96 is done.

```text
PUT http://localhost:3000/api/v1/sessions/56/attendance
```

Body (raw, JSON):

```json
{
  "records": [
    { "user_id": 3, "attended": true },
    { "user_id": 2, "attended": false }
  ]
}
```

**Expected:** status `200 OK`. The session page, with `"attending_count": 2` and:

```json
"attendees": [
  { "user_id": 3, "name": "Rafi Sarker", "attended": true },
  { "user_id": 2, "name": "Anika Rahman", "attended": false }
]
```

Anika had no row before, so the mark created one. Because any row counts as a reply, her `i_am_attending` is now `true` while her mark is `false`. After "Mark as completed", the frontend shows the `attended` marks, not the "I will attend" button.

---

### Test 98 — The removed member reads a session with their own login

**What it is for:** shows that a removed member loses access to sessions and posts at once. The same request gave `200` a few minutes earlier (test 93's manual check).

**Before:** log in as `postman01` (test 07 body). Test 95 is done.

```text
GET http://localhost:3000/api/v1/sessions/56
```

Body: none.

**Expected:** status `404 Not Found`.

```json
{
  "status_code": 404,
  "message": "This session does not exist",
  "errors": []
}
```

**Manual check (no image):** `GET http://localhost:3000/api/v1/groups/26/posts` gives `404` with `This group does not exist`.

**Cleanup:** none. Group 26 ends with Anika as the leader and Rafi as the only other active member, `members_can_post` true, S1 completed with the marks of test 97, S2 cancelled, P1 pinned, and P2 deleted.

### Test 99 — Register with a weak but long password

**What it is for:** shows that the server checks the password strength rule too, so nobody can skip the rules card of the register page by calling the API directly. The password is long enough, so the strength rule is the only problem.

**Before:** the backend is running. No login is needed (register is public). Register allows 5 calls per minute.

```text
POST http://localhost:3000/api/v1/auth/register
```

Body (raw, JSON). `correct-horse-9` has 15 characters, a lowercase letter, a number, and a symbol (`-`), but no uppercase letter:

```json
{
  "name": "Weak Password Student",
  "email": "weak.password@example.com",
  "password": "correct-horse-9"
}
```

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    {
      "field": "password",
      "message": "password must contain an uppercase letter, a lowercase letter, a number, and a special character"
    }
  ]
}
```

There is exactly one item in `errors`. No account is created.

**Manual check (DBeaver, `studycircle`, no image needed).** It must give `0`:

```sql
SELECT count(*) FROM users WHERE email = 'weak.password@example.com';
```

**Other password errors (no image, for reference):** a password with a character that is not allowed, like `Shapla ফুল 2026!`, gives one `password` item with the message `password can only use English letters, numbers, spaces, and keyboard symbols`. A short and weak password, like `abc`, gives two `password` items: the length message and the strength message.

**Cleanup:** none. No row was saved.

---

### Test 100 — An active member connects to the chat

**What it is for:** shows that an active member can open a live chat connection with the normal login cookie, from the frontend address.

**Before:** log in as `student01` (test 14 body) in the login request that has the round 9 script. Open the `Anika chat` Socket.IO tab, set up as in the round 9 notes (address, `v4`, `/socket.io`, the `Origin` and `Cookie` headers, the four events).

```text
Socket.IO  http://localhost:3000/chat
```

**Manual step:** click **Connect**.

**Expected:** the Response pane shows `Connected to http://localhost:3000/chat` and the label **Connected**, then four `Listening to` lines. Fold the handshake **Request Headers** closed before the image.

---

### Test 101 — The member joins group 26

**What it is for:** shows that an active member can join a group's live room. From then on, the connection receives that group's new messages.

**Before:** test 100 is done, and the connection is open.

Event `join_group`, with **Ack**, data (JSON):

```json
{ "group_id": 26 }
```

**Expected:** the reply (the ack):

```json
{ "data": { "group_id": 26 } }
```

---

### Test 102 — The member sends a message

**What it is for:** shows that a message is saved first, trimmed, and then sent to everyone in the group room, the sender's own connection too.

**Before:** test 101 is done.

Event `send_message`, with **Ack**, data (JSON). The spaces at both ends are there on purpose:

```json
{ "group_id": 26, "body": "  Bring the 2024 past paper on Sunday  " }
```

**Expected:** the reply has this shape. On 22 December 2026 the id was `335`:

```json
{ "data": { "id": "335", "group_id": 26, "body": "Bring the 2024 past paper on Sunday", "author": { "id": 2, "name": "Anika Rahman" }, "created_at": "2026-12-22T13:19:59.000Z" } }
```

1. `body` has no spaces at the ends.
2. `id` is text in quotes, because messages use a bigint id.
3. `author` has only `id` and `name`. No email anywhere.
4. The same message also arrives as a `new_message` line.

**Write down the id: this is message M1.** The id is not `1`, because the development database has seed messages.

---

### Test 103 — A second member receives the message live

**What it is for:** shows the real-time part. A message from one member shows up at once on another member's open connection, with no refresh.

**Before:** step 3 and step 4 of round 9 are done: the `Rafi chat` tab is connected as Rafi and has joined group 26, and the `Anika chat` tab is connected as Anika (connected again after Anika's new login) and has joined group 26. Check that both tabs say **Listening to 4 events**.

In the `Anika chat` tab, event `send_message`, with **Ack**:

```json
{ "group_id": 26, "body": "Rafi, can you bring the calculator?" }
```

**Expected:** in the `Rafi chat` tab, a new `new_message` line arrives by itself, with `"author":{"id":2,"name":"Anika Rahman"}`. Rafi sent nothing at that time. On 22 December 2026 the id was `338`. **Write it down: this is message M2.**

**Lesson from round 9:** the first try showed `"name":"Rafi Sarker"` as the author, because the first tab had connected again after Rafi's login and so was Rafi's connection. The server always takes the sender from the connection's login, never from the event data. That message (`336`) is used in test 112.

---

### Test 104 — Connecting without a login cookie

**What it is for:** shows that a chat connection without a login is refused, with the same sentence as the HTTP routes.

**Before:** a Socket.IO tab with the `Origin` header but no `Cookie` header. (In round 9 this was the first connection of the round, before the `Cookie` header was added.)

```text
Socket.IO  http://localhost:3000/chat
```

**Manual step:** click **Connect**.

**Expected:** the label **Disconnected**, `Could not connect to http://localhost:3000/chat`, and `Error: Please log in to continue`. The handshake shows `origin: "http://localhost:3001"`, so the origin rule passed and the login check refused the connection.

---

### Test 105 — Connecting without the frontend origin

**What it is for:** shows that a chat connection that does not come from the frontend address is refused before the login is even read.

**Before:** a new Socket.IO tab with no headers. (In round 9 this was the new tab for Rafi, before its headers were set.)

```text
Socket.IO  http://localhost:3000/chat
```

**Manual step:** click **Connect**.

**Expected:** the label **Disconnected**, `Could not connect to http://localhost:3000/chat`, and in the handshake details `Status Code: "400 Bad Request"`. No cookie was sent, so the image holds no secret. A wrong address in `Origin` (for example `http://evil.example.com`) gives the same refusal (checked by the e2e tests).

---

### Test 106 — A non-member tries to join

**What it is for:** shows that someone who is not an active member of group 26 cannot join its live room. The reply is the same `404` as for a group that does not exist.

**Before:** log in as `postman01` (test 07 body). `postman01` was removed from group 26 in test 95. Make the `Postman chat` tab: in the left sidebar, right-click `Anika chat`, click **Duplicate**, and rename the copy `Postman chat`. Click **Connect** in it.

Event `join_group`, with **Ack**:

```json
{ "group_id": 26 }
```

**Expected:**

```json
{ "status_code": 404, "message": "This group does not exist", "errors": [] }
```

---

### Test 107 — Sending a blank message

**What it is for:** shows that a message made only of spaces is refused with `400`, and the error names the field.

**Before:** the `Anika chat` tab is connected as Anika.

Event `send_message`, with **Ack**. The body is only spaces, on purpose:

```json
{ "group_id": 26, "body": "     " }
```

**Expected:**

```json
{ "status_code": 400, "message": "Validation failed", "errors": [ { "field": "body", "message": "body should not be empty" } ] }
```

Nothing is saved, and no `new_message` arrives in the other tabs.

---

### Test 108 — The 11th message in 10 seconds

**What it is for:** shows the message rate limit: at most 10 messages per person in any 10 seconds. The 11th is refused before the server touches the database, and the connection stays open.

**Before:** log in as `student01` again, then **Disconnect** and **Connect** the `Anika chat` tab and send `join_group` again, so the login cannot run out during the test.

Event `send_message`, with **Ack**:

```json
{ "group_id": 26, "body": "Rate limit test" }
```

**Manual step:** click **Send** 11 times, fast, within 10 seconds.

**Expected:** the first 10 replies are `{ "data": { ... } }` with new ids. On 22 December 2026 they were `339` to `348`. The next reply:

```json
{ "status_code": 429, "message": "Too many requests. Please try again later", "errors": [] }
```

The label still says **Connected**. Refused attempts count too, so a person who keeps clicking waits until their oldest message is 10 seconds old. The 10 messages stay in group 26 as demo data.

---

### Test 109 — Reading the history (first page)

**What it is for:** shows the history route with cursor pages: the newest page first, the oldest message first inside the page, and `next_cursor` as text.

**Before:** logged in as `student01` (from test 108). Open a new HTTP tab with the **+** at the right end of the tab row.

```text
GET http://localhost:3000/api/v1/groups/26/messages?limit=5
```

Body: none.

**Expected:** status `200 OK`. On 22 December 2026, `data` held messages `344`, `345`, `346`, `347`, and `348`, in that order, each with exactly `id`, `group_id`, `body`, `author` (`id` and `name`), and `created_at`, and:

```json
"meta": { "limit": 5, "next_cursor": "344" }
```

No email. The next page is `?before_id=344&limit=5`. The last page has `"next_cursor": null`.

---

### Test 110 — History with a bad `before_id`

**What it is for:** shows that a broken cursor is refused with `400` and the field named, instead of quietly showing the wrong page.

**Before:** logged in as `student01`. The same HTTP tab as test 109.

```text
GET http://localhost:3000/api/v1/groups/26/messages?before_id=abc
```

Body: none.

**Expected:** status `400 Bad Request`.

```json
{
  "status_code": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "before_id", "message": "before_id must be an id written as digits, like 9007" }
  ]
}
```

A bad `limit` is never refused: `?limit=abc` uses 30, and `?limit=999` uses 50 (checked by the e2e tests).

---

### Test 111 — Another member tries to delete a message

**What it is for:** shows that only the author or the group leader can delete a message.

**Before:** log in as Rafi (test 34 body). Rafi is an active member of group 26, but not the author of M1 and not the leader.

```text
DELETE http://localhost:3000/api/v1/messages/335
```

Use the id of M1. Body: none.

**Expected:** status `403 Forbidden`.

```json
{ "status_code": 403, "message": "Only the author or the group leader can delete this message", "errors": [] }
```

M1 is not deleted (checked in test 116).

---

### Test 112 — The author deletes their own message

**What it is for:** shows the soft delete by the author, and the live `message_deleted` event that lets open screens remove the message.

**Before:** logged in as Rafi (test 111). The `Anika chat` tab is still connected and in group 26. Message `336` is Rafi's own message from the first try of test 103.

```text
DELETE http://localhost:3000/api/v1/messages/336
```

Body: none.

**Expected:** status `200 OK`.

```json
{ "data": { "id": "336", "deleted": true } }
```

In the `Anika chat` tab, a `message_deleted` line arrives by itself:

```json
{ "id": "336", "group_id": 26 }
```

The image is of the `Anika chat` tab with that line. A second delete of the same id gives `404` with `This message does not exist`.

---

### Test 113 — The leader removes a member while the member's connection is open

**What it is for:** shows the most important chat safety rule: a removed member's own open connection is cut off at once.

**Before:** step 8 of round 9: log in as Rafi, **Connect** the `Rafi chat` tab, and send `join_group` with `{ "group_id": 26 }`. Then log in as `student01`. Do not touch the `Rafi chat` tab after that login.

```text
DELETE http://localhost:3000/api/v1/groups/26/members/3
```

Body: none. Expect `200` with `{ "data": { "group_id": 26, "user_id": 3, "status": "removed" } }`.

**Manual step:** in the `Rafi chat` tab, send `send_message` with **Ack**:

```json
{ "group_id": 26, "body": "Am I still in the group?" }
```

**Expected:**
1. The `Rafi chat` tab got `removed_from_group` with `{ "group_id": 26 }` right after the removal.
2. The send gives:

```json
{ "status_code": 404, "message": "This group does not exist", "errors": [] }
```

3. The label still says **Connected**. The connection stays open, because the person may be in other groups, but group 26 is closed to it. Messages sent to group 26 after the removal never reach it (checked by the e2e tests).

---

### Test 114 — The removed member reads the history with their own login

**What it is for:** shows that a removed member also loses the old messages at once, even with a fresh login.

**Before:** log in as Rafi (test 34 body). Test 113 is done.

```text
GET http://localhost:3000/api/v1/groups/26/messages
```

Body: none.

**Expected:** status `404 Not Found`, the same reply as for a stranger.

```json
{ "status_code": 404, "message": "This group does not exist", "errors": [] }
```

---

### Test 115 — Sending in an archived group

**What it is for:** shows that an archived group takes no new messages. It stays readable as history.

**Before:** log in as `student01`, then **Disconnect** and **Connect** the `Anika chat` tab. Run the "Archive group 26" SQL in "Cleanup SQL" above.

Event `send_message`, with **Ack**:

```json
{ "group_id": 26, "body": "Is anyone still here?" }
```

**Expected:**

```json
{ "status_code": 409, "message": "Messages cannot be sent in an archived group", "errors": [] }
```

No `new_message` arrives, and nothing is saved.

**Cleanup (right after the image):** run the "Put group 26 back to active" SQL above.

---

### Test 116 — DBeaver: the soft-deleted message row

**What it is for:** shows that deleting a message is a soft delete: the row stays, with `deleted_at` filled, so later reports can still find it. It also shows that the refused delete of test 111 changed nothing.

**Run in DBeaver** (`studycircle`). Replace the ids with M1 and the message of test 112. The query shows no emails:

```sql
SELECT id, group_id, user_id, body, deleted_at IS NOT NULL AS is_deleted, deleted_at FROM messages WHERE id IN (335, 336) ORDER BY id;
```

**Expected:** exactly 2 rows. Row 335: user 2, body "Bring the 2024 past paper on Sunday" (no spaces at the ends), `is_deleted` false, `deleted_at` NULL. Row 336: user 3, body "Rafi, can you bring the calculator?", `is_deleted` true, and `deleted_at` filled with the time of test 112.

**Cleanup:** none. After round 9, run "Clean up the chat setup in Postman" above.

---

**The tests of round 10 (117 to 138) use the three file test accounts and run in number order.**

**Accounts and group (setup, no number).** For each account, `POST /auth/register` with this body, changing the name and email:

```json
{ "name": "File Leader", "email": "file.leader@example.com", "password": "Correct-horse-9" }
```

The other two are `File Member` (`file.member@example.com`) and `File Outsider` (`file.outsider@example.com`). To log in, `POST /auth/login` with the `email` and `password`. As the leader, `POST /groups`:

```json
{ "title": "File Test Group", "subject_id": 1, "description": "Group for testing files.", "mode": "online", "max_size": 5 }
```

Replace `27`, the file id, and the user ids with your own.

**Test files (on the Desktop).** `notes.txt` with the text `graph theory notes`. `picture.svg` with the text `<svg></svg>`. `fake.png` with the text `this is only text`. `big.txt` of 11 MB, made in PowerShell:

```powershell
fsutil file createnew "$([Environment]::GetFolderPath('Desktop'))\big.txt" 11000000
```

In Postman, the body type is chosen in the dropdown under **Body**. The key type (**Text** or **File**) is chosen at the right side of the **Key** box.

---

### Test 117 — A member uploads a group file

**What it is for:** a member can share a file inside the group.

**Before:** log in as `file.leader@example.com`.

```text
POST http://localhost:3000/api/v1/groups/27/files
```

Body: **form-data**, key `file`, type **File**, value `notes.txt`. Also Text rows `title` = `Week 1 notes` and `description` = `Basics of graphs`.

**Expected:** status `201`.

```json
{ "data": { "id": 1, "group_id": 27, "title": "Week 1 notes", "description": "Basics of graphs", "original_name": "notes.txt", "mime_type": "text/plain", "size_bytes": 18, "uploader": { "id": 41, "name": "File Leader" }, "can_delete": true, "created_at": "2026-12-23T15:48:02.667Z" } }
```

The stored file name is not in the reply.

---

### Test 118 — List the group files

**What it is for:** members see the files of their group.

**Before:** test 117, still the leader.

```text
GET http://localhost:3000/api/v1/groups/27/files
```

Body: none.

**Expected:** status `200`, `data` with the file of test 117, and `"meta": { "page": 1, "limit": 10, "total": 1, "total_pages": 1 }`.

---

### Test 119 — Download a group file

**What it is for:** a member gets the file back.

**Before:** test 117, still the leader.

```text
GET http://localhost:3000/api/v1/files/1/download
```

Body: none. In the reply area, open **Headers**.

**Expected:** status `200`, the text `graph theory notes`, and `Content-Disposition` starting with `attachment` and holding `notes.txt`.

---

### Test 120 — A blocked file type

**What it is for:** only the six allowed types get in.

**Before:** log in as `file.leader@example.com`.

```text
POST http://localhost:3000/api/v1/groups/27/files
```

Body: **form-data**, key `file`, type **File**, value `picture.svg`.

**Expected:** status `400`.

```json
{ "status_code": 400, "message": "Only PDF, PNG, JPEG, DOCX, PPTX and TXT files are allowed", "errors": [] }
```

---

### Test 121 — A text file named as a picture

**What it is for:** the real content is checked, not only the name.

**Before:** log in as `file.leader@example.com`.

```text
POST http://localhost:3000/api/v1/groups/27/files
```

Body: **form-data**, key `file`, type **File**, value `fake.png`.

**Expected:** status `400`.

```json
{ "status_code": 400, "message": "The file content does not match its name ending", "errors": [] }
```

---

### Test 122 — A file over 10 MB

**What it is for:** a file over 10 MB is refused.

**Before:** log in as `file.leader@example.com`.

```text
POST http://localhost:3000/api/v1/groups/27/files
```

Body: **form-data**, key `file`, type **File**, value `big.txt`.

**Expected:** status `413`.

```json
{ "status_code": 413, "message": "File too large", "errors": [] }
```

---

### Test 123 — A non-member lists the files

**What it is for:** a stranger cannot even learn that the group exists.

**Before:** log in as `file.outsider@example.com`.

```text
GET http://localhost:3000/api/v1/groups/27/files
```

Body: none.

**Expected:** status `404`.

```json
{ "status_code": 404, "message": "This group does not exist", "errors": [] }
```

---

### Test 124 — A removed member downloads a file

**What it is for:** a removed member loses access at once.

**Before:** do these steps first:
1. As the member, `POST /groups/27/join-requests` with `{}`. Note the request id.
2. As the leader, `POST /join-requests/REQUEST_ID/approve` (no body). Click once.
3. As the leader, `GET /groups/27/members` to read the member's `user_id`, then `DELETE /groups/27/members/MEMBER_ID`.
4. Log in as the member.

```text
GET http://localhost:3000/api/v1/files/1/download
```

Body: none.

**Expected:** status `404`.

```json
{ "status_code": 404, "message": "This file does not exist", "errors": [] }
```

---

### Test 125 — A member deletes the leader's file

**What it is for:** a normal member cannot delete another person's file.

**Before:** the member sends a new join request, the leader approves it, then log in as the member.

```text
DELETE http://localhost:3000/api/v1/files/1
```

Body: none.

**Expected:** status `403`.

```json
{ "status_code": 403, "message": "Only the uploader or the group leader can delete this file", "errors": [] }
```

---

### Test 126 — The leader deletes a file

**What it is for:** the leader can remove a file.

**Before:** log in as `file.leader@example.com`.

```text
DELETE http://localhost:3000/api/v1/files/1
```

Body: none. Click **Send** once.

**Expected:** status `200`.

```json
{ "data": { "id": 1, "deleted": true } }
```

---

### Test 127 — Upload in an archived group

**What it is for:** an archived group takes no new files.

**Before:** log in as `file.leader@example.com`. Run the "Archive group 27" SQL in "Cleanup SQL" above.

```text
POST http://localhost:3000/api/v1/groups/27/files
```

Body: **form-data**, key `file`, type **File**, value `notes.txt`.

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "Files cannot be changed in an archived group", "errors": [] }
```

**Cleanup:** run the "Put group 27 back to active" SQL.

---

### Test 128 — Group file upload rate limit

**What it is for:** one address cannot flood a group with files.

**Before:** group 27 is active. Log in as `file.leader@example.com`.

```text
POST http://localhost:3000/api/v1/groups/27/files
```

Body: **form-data**, key `file`, type **File**, value `notes.txt`. Click **Send** 11 times within one minute.

**Expected:** the first 10 give `201`, then `429`.

```json
{ "status_code": 429, "message": "Too many requests. Please try again later", "errors": [] }
```

**Cleanup:** wait 60 seconds.

---

### Test 129 — Upload a profile photo

**What it is for:** a person can set a profile photo.

**Before:** log in as `file.leader@example.com`.

```text
PUT http://localhost:3000/api/v1/users/me/avatar
```

Body: **form-data**, key `file`, type **File**, value `any PNG or JPEG under 5 MB`.

**Expected:** status `200`.

```json
{ "data": { "avatar_url": "/api/v1/users/41/avatar?v=5ff4cb53" } }
```

The letters after `v=` change with every new photo.

---

### Test 130 — Another person views the photo

**What it is for:** other logged-in people can see the photo.

**Before:** test 129. Log in as `file.outsider@example.com`.

```text
GET http://localhost:3000/api/v1/users/41/avatar
```

Body: none.

**Expected:** status `200` and a square picture.

---

### Test 131 — Upload a cover photo

**What it is for:** a person can set a cover photo.

**Before:** log in as `file.leader@example.com`.

```text
PUT http://localhost:3000/api/v1/users/me/cover
```

Body: **form-data**, key `file`, type **File**, value `any PNG or JPEG under 5 MB`.

**Expected:** status `200`.

```json
{ "data": { "cover_url": "/api/v1/users/41/cover?v=46d0e183" } }
```

---

### Test 132 — The profile shows both photo addresses

**What it is for:** the profile tells the frontend where the photos are.

**Before:** tests 129 and 131, still the leader.

```text
GET http://localhost:3000/api/v1/users/me/profile
```

Body: none.

**Expected:** status `200` with `avatar_url` and `cover_url` filled. No `avatar_path` or `cover_path`.

---

### Test 133 — A photo with a blocked type

**What it is for:** only PNG and JPEG photos get in.

**Before:** log in as `file.leader@example.com`.

```text
PUT http://localhost:3000/api/v1/users/me/avatar
```

Body: **form-data**, key `file`, type **File**, value `picture.svg`.

**Expected:** status `400`.

```json
{ "status_code": 400, "message": "Only PNG and JPEG photos are allowed", "errors": [] }
```

---

### Test 134 — A photo over 5 MB

**What it is for:** a photo over 5 MB is refused.

**Before:** log in as `file.leader@example.com`.

```text
PUT http://localhost:3000/api/v1/users/me/avatar
```

Body: **form-data**, key `file`, type **File**, value `big.txt`. The size is checked before the type.

**Expected:** status `413`.

```json
{ "status_code": 413, "message": "File too large", "errors": [] }
```

---

### Test 135 — Remove the profile photo

**What it is for:** a person can remove their photo.

**Before:** log in as `file.leader@example.com`. A profile photo exists.

```text
DELETE http://localhost:3000/api/v1/users/me/avatar
```

Body: none.

**Expected:** status `200`.

```json
{ "data": null }
```

---

### Test 136 — View a removed photo

**What it is for:** a removed photo is really gone.

**Before:** test 135.

```text
GET http://localhost:3000/api/v1/users/41/avatar
```

Body: none.

**Expected:** status `404`.

```json
{ "status_code": 404, "message": "This photo does not exist", "errors": [] }
```

---

### Test 137 — Photo of a suspended account

**What it is for:** photos of a suspended account are hidden.

**Before:** a cover photo exists. Run the "Suspend the file leader" SQL, then log in as `file.outsider@example.com`.

```text
GET http://localhost:3000/api/v1/users/41/cover
```

Body: none.

**Expected:** status `404`.

```json
{ "status_code": 404, "message": "This photo does not exist", "errors": [] }
```

**Cleanup:** run the "Restore the file leader" SQL.

---

### Test 138 — Photo upload rate limit

**What it is for:** photo uploads are limited.

**Before:** the file leader is active. Log in as `file.leader@example.com`.

```text
PUT http://localhost:3000/api/v1/users/me/cover
```

Body: **form-data**, key `file`, type **File**, value `any PNG or JPEG under 5 MB`. Click **Send** 6 times within one minute.

**Expected:** the first 5 give `200`, then `429`.

```json
{ "status_code": 429, "message": "Too many requests. Please try again later", "errors": [] }
```

**Cleanup:** wait 60 seconds.

---

### Round 11: group rule fixes and closing a group (tests 139 to 149)

Run them in order. Tests 143 to 149 use the group made in test 142. Ids change on every run, so write each one down and use it in place of the ids shown. Use future dates for new sessions.

### Test 139 — Editing an archived group is refused

**What it is for:** an archived group is read-only, even through a direct API call.

**Before:** log in as `student01`.

Log in:

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student01@studycircle.test", "password": "Student@12345" }
```

Create a group and note its id (here `66`):

```text
POST http://localhost:3000/api/v1/groups
```

```json
{ "title": "Archived Edit Test", "subject_id": 1, "description": "A group for Postman test 139.", "mode": "online", "max_size": 5 }
```

Archive it (`200`, `archived`):

```text
POST http://localhost:3000/api/v1/groups/66/archive
```

Body: none.

The test:

```text
PATCH http://localhost:3000/api/v1/groups/66
```

```json
{ "title": "Changed after archive" }
```

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "An archived group cannot be edited", "errors": [] }
```

**Check in DBeaver:** the title has not changed.

```sql
SELECT id, title, status FROM groups WHERE id = 66;
```

---

### Test 140 — Editing an ended session is refused

**What it is for:** a finished session stays as it was.

**Before:** log in as `student01`, the leader of group 26.

Create a session and note its id (here `79`):

```text
POST http://localhost:3000/api/v1/groups/26/sessions
```

```json
{ "title": "Ended Session Test", "scheduled_at": "2026-12-27T10:00:00+06:00", "duration_minutes": 60, "mode": "online", "meeting_link": "https://meet.example.com/test-140" }
```

Move its start into the past in DBeaver, because the API refuses a past start:

```sql
UPDATE study_sessions SET scheduled_at = NOW() - INTERVAL '2 days' WHERE id = 79;
```

The test:

```text
PATCH http://localhost:3000/api/v1/sessions/79
```

```json
{ "title": "Changed after it ended" }
```

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "A session that has ended cannot be edited", "errors": [] }
```

---

### Test 141 — Approving in a closed group says "not open"

**What it is for:** the message says why, and does not claim the group is full.

**Before:** log in as `student01`.

Create a group (here `67`):

```text
POST http://localhost:3000/api/v1/groups
```

```json
{ "title": "Closed Approve Test", "subject_id": 1, "description": "A group for Postman test 141.", "mode": "online", "max_size": 5 }
```

Log in as the second student:

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student02@studycircle.test", "password": "Student@12345" }
```

Ask to join and note the request id (here `169`):

```text
POST http://localhost:3000/api/v1/groups/67/join-requests
```

```json
{ "message": "Please let me join this group." }
```

Close the group in DBeaver. The close route would also reject the request, and this test needs it to stay pending:

```sql
UPDATE groups SET status = 'closed' WHERE id = 67;
```

Log in as the leader again:

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student01@studycircle.test", "password": "Student@12345" }
```

The test:

```text
POST http://localhost:3000/api/v1/join-requests/169/approve
```

Body: none.

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "This group is not open", "errors": [] }
```

---

### Test 142 — Approving in a full group still says "full"

**What it is for:** the full-group message is still used for a group that is really full.

**Before:** log in as `student01`.

Create a group with 2 seats (here `68`):

```text
POST http://localhost:3000/api/v1/groups
```

```json
{ "title": "Full Approve Test", "subject_id": 1, "description": "A group for Postman test 142.", "mode": "online", "max_size": 2 }
```

Log in as the second student:

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student02@studycircle.test", "password": "Student@12345" }
```

Ask to join (here `170`):

```text
POST http://localhost:3000/api/v1/groups/68/join-requests
```

```json
{ "message": "Rafi wants the last seat." }
```

Log in as the third student:

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "postman01@studycircle.test", "password": "Postman@123" }
```

Ask to join (here `171`):

```text
POST http://localhost:3000/api/v1/groups/68/join-requests
```

```json
{ "message": "I want the last seat too." }
```

Log in as the leader:

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student01@studycircle.test", "password": "Student@12345" }
```

Take the last seat (`200`):

```text
POST http://localhost:3000/api/v1/join-requests/170/approve
```

Body: none.

The test:

```text
POST http://localhost:3000/api/v1/join-requests/171/approve
```

Body: none.

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "This group is full", "errors": [] }
```

---

### Test 143 — Closing a group

**What it is for:** closing rejects waiting requests and cancels upcoming sessions.

**Before:** test 142, logged in as `student01`.

Create an upcoming session (here `80`):

```text
POST http://localhost:3000/api/v1/groups/68/sessions
```

```json
{ "title": "Upcoming Session Test", "scheduled_at": "2026-12-28T10:00:00+06:00", "duration_minutes": 60, "mode": "online", "meeting_link": "https://meet.example.com/test-143" }
```

The test:

```text
POST http://localhost:3000/api/v1/groups/68/close
```

Body: none.

**Expected:** status `200`, the group page with `"status": "closed"` and `"member_count": 2`.

**Check in DBeaver:**

```sql
SELECT 'join request' AS item, id, status::text AS status, review_note AS reason
FROM join_requests WHERE id = 171
UNION ALL
SELECT 'session', id, status::text, cancel_reason
FROM study_sessions WHERE id = 80;
```

The request is `rejected`, the session is `cancelled`, and both reasons are `This group was closed`.

---

### Test 144 — A member gets the status notification

**What it is for:** members learn that the group was closed.

**Before:** test 143.

Log in as the member:

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student02@studycircle.test", "password": "Student@12345" }
```

The test:

```text
GET http://localhost:3000/api/v1/users/me/notifications
```

Body: none.

**Expected:** status `200`. The newest item has `"type": "group_status_changed"`, `"message": "Full Approve Test was closed by the leader"`, and `group_id` and `related_id` equal to the group id.

---

### Test 145 — A closed group refuses a new session

**What it is for:** no new meetings are planned in a finished group.

**Before:** test 143.

Log in as the leader:

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student01@studycircle.test", "password": "Student@12345" }
```

The test:

```text
POST http://localhost:3000/api/v1/groups/68/sessions
```

```json
{ "title": "Session In Closed Group", "scheduled_at": "2026-12-29T10:00:00+06:00", "duration_minutes": 60, "mode": "online", "meeting_link": "https://meet.example.com/test-145" }
```

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "New sessions cannot be planned in a closed group", "errors": [] }
```

---

### Test 146 — Reopening a closed group

**What it is for:** the leader can open a closed group again.

**Before:** test 145, logged in as `student01`.

The test:

```text
POST http://localhost:3000/api/v1/groups/68/reopen
```

Body: none.

**Expected:** status `200`, the group page with `"status": "active"` and `"member_count": 2`.

---

### Test 147 — Archiving a group

**What it is for:** the leader can keep a group only as history.

**Before:** test 146, logged in as `student01`.

The test:

```text
POST http://localhost:3000/api/v1/groups/68/archive
```

Body: none.

**Expected:** status `200`, the group page with `"status": "archived"`.

---

### Test 148 — Reopening an archived group is refused

**What it is for:** archiving is final.

**Before:** test 147, logged in as `student01`.

The test:

```text
POST http://localhost:3000/api/v1/groups/68/reopen
```

Body: none.

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "Only a closed group can be reopened", "errors": [] }
```

---

### Test 149 — A member cannot close the group

**What it is for:** only the leader changes the status. The leader check comes before the status check.

**Before:** test 147.

Log in as the member:

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student02@studycircle.test", "password": "Student@12345" }
```

The test:

```text
POST http://localhost:3000/api/v1/groups/68/close
```

Body: none.

**Expected:** status `403`.

```json
{ "status_code": 403, "message": "Only the group leader can do this", "errors": [] }
```

---

## 8. Template for a New Test

Copy this block for every new test. Use the next free number.

````text
### Test NN — Short name

**What it is for:** one or two plain sentences.

**Before:** what must exist or be done first (login, a group, a cookie, a SQL step).

Method and URL, JSON body.

**Manual steps:** cookie copy or replace, waiting, SQL, and so on.

**Expected:** status, the reply shape, and the fields that must not appear.

**Cleanup:** SQL or steps to put things back, if needed.
````

After the test is added here, also add one row to the log in Section 6, and update the two lines at the top of this file.
