# StudyCircle — Postman Manual API Tests: Guide

**Tests done up to:** test 149, on 26 December 2026.
**Written but not done yet:** tests 150 to 298 (the admin area, reports, moderation, reviews, impact numbers, join questions, contact messages, account security, the messages inbox, report notices, the group search, reply headers, member counts, the viewer's day, request ids, the chat room limit, restoring a member, the dashboard week, and the API docs page).
**Next new test number:** 299.

**Last change (1 January 2027):** added tests 287 to 298 as not done, with the chat room limit and the round 21 demo items. Before that (1 January 2027), added tests 276 to 286 as not done, with their demo items. Before that (1 January 2027), tests 271 to 275 (the group search) are written but not done. Before that (30 December 2026): added tests 264 to 270 as not done, with their demo items. Before that (29 December 2026): added tests 239 to 263 as not done, with their rate limits and demo items. Before that (29 December 2026), added tests 229 to 238 (contact messages) as not done, with their rate limit, and brought the three lines at the top up to date. Before that (28 December 2026), added tests 201 to 214 as not done, in the new file `postman_manual_api_tests_201_to_300.md`. Before that (also 28 December 2026), added tests 170 to 200 as not done, with the report rate limit and the round 13 demo items. Before that (also 28 December 2026), added tests 150 to 169 as not done, with their demo items and cleanup SQL. Before that (26 December 2026), the schema file is now named `studycircle_database_schema_mvp.md`. Before that, the API shape file was renamed to `studycircle_api_shape.md`. Before that, the old single test file was split into this guide and two test files. No test was changed or removed.

**The 100 test rule:** each test file holds 100 tests. The end of the file name shows the test numbers. New tests go in the newest test file. After its 100th test, start a new file (the next one is `postman_manual_api_tests_301_to_400.md`).

| File | Holds |
|---|---|
| `postman_manual_api_tests_guide.md` | Rules, before you start, demo data, reply shapes, cleanup SQL, and the new test template (Sections 1 to 5 and 8) |
| `postman_manual_api_tests_1_to_100.md` | Tests 1 to 100: log and details (Sections 6 and 7) |
| `postman_manual_api_tests_101_to_200.md` | Tests 101 to 200: log and details (Sections 6 and 7) |
| `postman_manual_api_tests_201_to_300.md` | Tests 201 to 300: log and details (Sections 6 and 7) |

## 1. What This File Is

These are one set of living files: this guide and the test files. They do two jobs.

1. **A guide to repeat the tests.** Every test has a number, what it is for, the method and URL, the JSON body, the manual steps, the expected reply, and the cleanup SQL. Use it when you want to run a test again.
2. **A record of the tests.** The log in Section 6 shows which tests were done and on which day. When more tests are done, add them to the log and keep counting. Do not start again from 01.

The files have no version number. The test files change only by adding tests and dates.

## 2. How to Use This File in Any Chat

Use this section when a new chat must continue the API tests.

**What to attach to the new chat:**
1. This guide (`postman_manual_api_tests_guide.md`) and the test files (`postman_manual_api_tests_1_to_100.md` and `postman_manual_api_tests_101_to_200.md`, `postman_manual_api_tests_201_to_300.md`, and any newer one).
2. `studycircle_api_shape.md` (the reply rules).
3. `studycircle_database_schema_mvp.md` and `studycircle_fixed_values.md`.
4. The setup files in `documentation/backend_setups/` (the `postgresql`, `prisma`, and `nestjs` folders).

**Rules for the chat (Claude):**
1. Read the log in Section 6. Find the highest test number. Continue from the next number.
2. Give **one test at a time**. For each test, give only the method and URL, the JSON body, the manual steps, and the expected output. Wait for the person to paste the real output. Then check it against the expected output.
3. Never ask for or show real tokens, token hashes, cookie values, `.env` content, or real passwords. Only the throwaway demo passwords in Section 5 may appear.
4. Do not start a new test if the last one gave a surprise. Find out why first.
5. When a test is finished, follow Section 3.

## 3. When a Test Is Finished

After each test, the person takes a screenshot and saves it in `screenshots/postman_manual_api_testing/`. These files never list screenshot names or commit messages. They refer to each test only by its number.

**Check every screenshot before it is saved:**
1. No cookie token values, no `.env` content, no real password.
2. The Postman helper bars ("Fix 401", "Add tests", "Change method") are closed. Click **Decline**.
3. The status code and the reply are both visible.

**After the test:** the chat adds the test to Section 6 (log) and Section 7 (details) of the newest test file, and updates the two lines at the top of this guide ("Tests done up to" and "Next test number").

## 4. Before You Start

1. Start the backend: open the terminal in `backend/` and run `npm run start:dev`. It must show `Found 0 errors`.
2. The base address is `http://localhost:3000/api/v1`. Every URL below starts with it.
3. In Postman, keep **No Environment** selected. Cookies are saved by Postman for `localhost`. Send the requests in the same Postman window, so the cookies are kept.
4. The seed data must exist. If it does not, run `npm run seed` in `backend/`. This wipes the development database first.
5. The access cookie lives **15 minutes**. If a protected route (like `me`) gives `401` after a break, log in again first.
6. Login and register allow **5 calls per minute** per address. Refresh allows 20. Sending a join request allows 10. Leaving a group and handing over leadership allow 10 each. Removing a member allows 20. Creating a session allows 10, editing one 20, cancelling and completing 10 each, "I will attend" and taking it back 30 each, and marking attendance 10. Creating a post allows 10, and editing, deleting, pinning, and unpinning 20 each. Marking one notification as read allows 60, and marking all 10. Deleting a chat message allows 20. Uploading a group file allows 10, deleting a file 20, each photo upload route 5, and viewing photos 300. Each admin route that reads allows 60, and each one that adds or changes allows 20. Sending a report allows 10 in any 10 minutes. Writing a review allows 10 per minute, and editing one 20. In any 10 minutes, asking for a reset link or an email change allows 3, and reset, password change, and email confirm allow 5 each. The live chat allows 10 messages per person in any 10 seconds, and 30 join or leave events per person in any 10 seconds. Each of the two contact routes allows 3 calls in any 10 minutes. If a call gives `429`, wait 60 seconds, or restart the backend (the counts are in memory and reset when the server restarts).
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
| Round 12 items | Subject "Software Quality and Testing" (`CSC4133`), level "Revision" | For tests 150 to 169, not done yet. Cleanup SQL is below. |
| Round 13 items | `report.target@example.com` (password `Correct-horse-9`), group "Report Test Group", one post, one join request, and reports R1 to R3 | For tests 170 to 200, not done yet. The account ends soft deleted, so a new run needs a new email. |
| Round 14 items | Group "Review Test Group", one join request, sessions S and S2, and review V | For tests 201 to 214, not done yet. |
| Round 17 items | An account with your own real email (password `Correct-horse-9` at the start) and group "Inbox Test Group" | For tests 239 to 263, not done yet. |
| Round 18 items | Group "Feedback Test Group", the account `report.user18@example.com` (password `Correct-horse-9`), and reports R1 to R3 | For tests 264 to 270, not done yet. |
| Round 20 items | Groups "Count Test Group" and "Date Test Group", and join request R | For tests 276 to 286, not done yet. Tests 278 to 280 suspend Rafi, and test 281 restores him. |
| Round 21 items | `restore.one@example.com` and `restore.two@example.com` (password `Correct-horse-9`), groups "Restore Test Group" and "Week Test Group", and one session | For tests 287 to 298, not done yet. Both groups end `archived`. A new run needs two new emails. |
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

**Remove the round 12 subject and level** (after test 166, optional). The API only hides them. The subject is removed only if no group uses it:

```sql
DELETE FROM subjects s WHERE s.name = 'Software Quality and Testing' AND NOT EXISTS (SELECT 1 FROM groups g WHERE g.subject_id = s.id);
DELETE FROM levels l WHERE l.name = 'Revision' AND NOT EXISTS (SELECT 1 FROM groups g WHERE g.level_id = l.id);
```

**Clean up the chat setup in Postman** (after round 9, not SQL):
1. At the bottom right of the Postman window, click **Globals**, move the mouse over `chat_cookie`, click its trash can icon, and save.
2. In the login request, open **Scripts**, then **After response**, empty the box, and save the request with **Ctrl + S**.
The saved chat tabs can stay. Their `Cookie` header holds only the name `{{chat_cookie}}`.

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

After the test is added to the newest test file, also add one row to its log in Section 6, and update the two lines at the top of this guide.
