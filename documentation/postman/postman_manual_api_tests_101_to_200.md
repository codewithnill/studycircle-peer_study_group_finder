# StudyCircle — Postman Manual API Tests: Tests 101 to 200

**What this file is for:** the log and the details of tests 101 onward, up to 200.

**Last change (28 December 2026):** added tests 170 to 200 for reports, suspensions, group actions, and the activity log. They are written but not done yet. Before that (also 28 December 2026), added tests 150 to 169 for the admin area. Before that (26 December 2026), these tests were moved out of the old single test file.

**The 100 test rule:** each test file holds 100 tests. The end of the file name shows the test numbers. New tests go in the newest test file. After its 100th test, start a new file (the next one is `postman_manual_api_tests_201_to_300.md`).

| File | Holds |
|---|---|
| `postman_manual_api_tests_guide.md` | Rules, before you start, demo data, reply shapes, cleanup SQL, and the new test template (Sections 1 to 5 and 8) |
| `postman_manual_api_tests_1_to_100.md` | Tests 1 to 100: log and details (Sections 6 and 7) |
| `postman_manual_api_tests_101_to_200.md` | Tests 101 to 200: log and details (Sections 6 and 7) |

**Where to find things:** the "Cleanup SQL" blocks, "Clean up the chat setup in Postman", the demo data, and "Before You Start" are in `postman_manual_api_tests_guide.md`. Test 100, which is part of round 9, is in `postman_manual_api_tests_1_to_100.md`.

## 6. Test Log

| # | Test | Result | Date done |
|---|---|---|---|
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
| 150 | The admin reads the dashboard numbers | Not done | |
| 151 | The admin reads the graph numbers | Not done | |
| 152 | A wrong time range | Not done | |
| 153 | Searching the users table | Not done | |
| 154 | A wrong users filter | Not done | |
| 155 | Filtering the groups table | Not done | |
| 156 | The admin reads one student | Not done | |
| 157 | The admin reads a student's groups | Not done | |
| 158 | Adding a subject | Not done | |
| 159 | A duplicate subject name | Not done | |
| 160 | A duplicate course code | Not done | |
| 161 | Small letters in a course code | Not done | |
| 162 | Searching subjects | Not done | |
| 163 | Hiding a subject | Not done | |
| 164 | Adding a level | Not done | |
| 165 | A duplicate level name | Not done | |
| 166 | Editing and hiding a level | Not done | |
| 167 | A student is refused | Not done | |
| 168 | No login is refused | Not done | |
| 169 | The own profile has the account date | Not done | |

**Rounds:**

| Round | Date | Tests | Notes |
|---|---|---|---|
| 9 | 22 December 2026 | 100 to 116 | The real-time group chat (connect, join, send, live delivery to a second member, no login and no origin refused, a non-member refused, a blank message, the message rate limit, the history in cursor pages and a bad cursor, a delete refused for another member, the author's soft delete with the live event, a removed member cut off on their own open connection and refused on the history, an archived group, and the soft-deleted row in DBeaver). All passed. The tests ran in a different order than their numbers (see Section 7). Postman does not send its cookie jar with Socket.IO, so the login cookie was sent from a Postman global variable, which was deleted after the round. The first try of test 103 showed Rafi as the author, because that tab had connected again after Rafi's login, which proves the server takes the sender from the login. A wrong (not missing) origin, a suspended account on an open connection, the token expiry, and the leaver with no event are covered by the e2e and unit tests only. Group 26 ends with Anika as the only active member. |
| 10 | 23 December 2026 | 117 to 138 | Group files (upload, list, download, blocked types, size limit, access, delete, archived group, rate limit) and profile and cover photos (upload, view, profile addresses, refused uploads, remove, suspended account, rate limit). |
| 11 | 26 December 2026 | 139 to 149 | Group rule fixes and closing a group (archived edit, ended session edit, not open and full messages, close with the DBeaver rows, the notification, a session in a closed group, reopen, archive, a refused move, a member refused). All passed. |
| 12 | Not done yet | 150 to 169 | The admin area (dashboard and graph numbers, users and groups tables, one student and their groups, subjects and levels, refusals, the account date on the own profile). Written on 28 December 2026 from the code, and not run in Postman yet. |
| 13 | Not done yet | 170 to 200 | Reports, the admin reports queue, flag, remove and restore a group, suspend, unsuspend and soft delete a user, the activity log, and the report rate limit. Written on 28 December 2026 from the code, and not run in Postman yet. |

## 7. Test Details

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

### Round 12: the admin area (tests 150 to 169), not done yet

Run them in order. The expected replies were written from the code and have not been checked in Postman. Ids and numbers change with the data.

### Test 150 — The admin reads the dashboard numbers

**What it is for:** the admin gets the four numbers of the dashboard.

**Before:** log in as the admin:

`POST http://localhost:3000/api/v1/auth/login`

```json
{ "email": "admin@studycircle.test", "password": "YOUR_ADMIN_PASSWORD" }
```

Type `SEED_ADMIN_PASSWORD` in Postman only. Take no image of this step.

```text
GET http://localhost:3000/api/v1/admin/dashboard
```

Body: none.

**Expected:** status `200 OK`. The numbers change with the data.

```json
{ "data": { "total_users": 25, "active_groups": 10, "sessions_this_week": 3, "open_reports": 0 } }
```

**Check in DBeaver** (`studycircle`). The three numbers must match:

```sql
SELECT
  (SELECT COUNT(*) FROM users WHERE role = 'student' AND deleted_at IS NULL) AS total_users,
  (SELECT COUNT(*) FROM groups WHERE status = 'active' AND deleted_at IS NULL) AS active_groups,
  (SELECT COUNT(*) FROM reports WHERE status = 'open') AS open_reports;
```

---

### Test 151 — The admin reads the graph numbers

**What it is for:** the dashboard graphs get their numbers for a chosen time range.

**Before:** logged in as the admin.

```text
GET http://localhost:3000/api/v1/admin/dashboard/trends?range=3m
```

Body: none.

**Expected:** status `200 OK`. `data` has `range` (`3m`), `bucket` (`week`), `totals` (`new_users`, `new_groups`, `join_requests`, `completed_sessions`), `points` (13 rows), `group_status`, and `top_subjects` (at most 5, each `id`, `name`, `groups`).

`?range=1m` gives `bucket` `day` with 30 points. No `range` gives `12m`, `bucket` `month`, with 12 points.

---

### Test 152 — A wrong time range

**What it is for:** a range that does not exist is refused with the field named.

**Before:** logged in as the admin.

```text
GET http://localhost:3000/api/v1/admin/dashboard/trends?range=2y
```

Body: none.

**Expected:** status `400 Bad Request`.

```json
{ "status_code": 400, "message": "Validation failed", "errors": [ { "field": "range", "message": "range must be one of the following values: 1m, 3m, 12m" } ] }
```

---

### Test 153 — Searching the users table

**What it is for:** the admin finds an account by name or email.

**Before:** logged in as the admin.

```text
GET http://localhost:3000/api/v1/admin/users?q=anika&role=student&status=active
```

Body: none.

**Expected:** status `200 OK`. `data` holds Anika Rahman with `id`, `name`, `email`, `role`, `status`, `department`, `academic_year`, and `created_at`, plus `meta` (`page`, `limit`, `total`, `total_pages`). No `password_hash`.

The reply holds emails, so use demo accounts only in an image.

---

### Test 154 — A wrong users filter

**What it is for:** a role that does not exist is refused.

**Before:** logged in as the admin.

```text
GET http://localhost:3000/api/v1/admin/users?role=teacher
```

Body: none.

**Expected:** status `400 Bad Request`, `message` `Validation failed`, and one error with `"field": "role"`.

---

### Test 155 — Filtering the groups table

**What it is for:** the admin sees groups by status and subject.

**Before:** logged in as the admin.

```text
GET http://localhost:3000/api/v1/admin/groups?status=active&subject_id=1&page=1&limit=5
```

Body: none.

**Expected:** status `200 OK`. At most 5 groups, all `active` and of subject 1, newest first, each with `id`, `title`, `status`, `is_flagged`, `mode`, `exam_date`, `max_size`, `created_at`, `subject`, `level`, `leader` (`id`, `name`), and `member_count`, plus `meta`. No email.

---

### Test 156 — The admin reads one student

**What it is for:** the admin sees what a student does on the site.

**Before:** logged in as the admin. `2` is the id of Anika Rahman.

```text
GET http://localhost:3000/api/v1/admin/users/2
```

Body: none.

**Expected:** status `200 OK`. `data` has `id`, `name`, `role`, `status`, `department`, `academic_year`, `bio`, `created_at`, `avatar_url`, `cover_url`, `subjects`, `stats` (`groups_now`, `groups_led`, `sessions_marked`, `sessions_attended`, `posts_shared`, `files_shared`), and `attendance_by_month` (6 rows). **No email.**

An unknown id (`/admin/users/99999`) gives `404` with `This profile does not exist`.

---

### Test 157 — The admin reads a student's groups

**What it is for:** the admin sees which groups a student is in now.

**Before:** logged in as the admin.

```text
GET http://localhost:3000/api/v1/admin/users/2/groups?page=1&limit=5
```

Body: none.

**Expected:** status `200 OK`. Newest joined first, each with `id`, `title`, `status`, `subject`, `role` (`leader` or `member`), and `joined_at`, plus `meta`.

---

### Test 158 — Adding a subject

**What it is for:** the admin adds a subject that students can pick.

**Before:** logged in as the admin.

```text
POST http://localhost:3000/api/v1/admin/subjects
```

```json
{ "name": "Software Quality and Testing", "category": "Computer Science", "course_code": "CSC4133" }
```

**Expected:** status `201 Created`. `data` has `id`, `name`, `category`, `course_code`, `is_active` (true), `created_at`, and `updated_at`. **Write down the id.**

If it gives `409`, the name or code is already used. Pick another one and use it in tests 159 to 163.

---

### Test 159 — A duplicate subject name

**What it is for:** two subjects cannot share a name, capitals ignored.

**Before:** test 158.

```text
POST http://localhost:3000/api/v1/admin/subjects
```

```json
{ "name": "software quality and testing" }
```

**Expected:** status `409 Conflict`.

```json
{ "status_code": 409, "message": "A subject with this name already exists", "errors": [] }
```

---

### Test 160 — A duplicate course code

**What it is for:** two subjects cannot share a course code.

**Before:** test 158.

```text
POST http://localhost:3000/api/v1/admin/subjects
```

```json
{ "name": "Compiler Design", "course_code": "CSC4133" }
```

**Expected:** status `409 Conflict`.

```json
{ "status_code": 409, "message": "A subject with this course code already exists, for example CSC4133 is used by Software Quality and Testing.", "errors": [] }
```

---

### Test 161 — Small letters in a course code

**What it is for:** a course code must use capital letters.

**Before:** logged in as the admin.

```text
POST http://localhost:3000/api/v1/admin/subjects
```

```json
{ "name": "Compiler Design", "course_code": "csc4211" }
```

**Expected:** status `400 Bad Request`.

```json
{ "status_code": 400, "message": "Validation failed", "errors": [ { "field": "course_code", "message": "Use capital letters in the course code, for example CSC3215." } ] }
```

---

### Test 162 — Searching subjects

**What it is for:** the search looks at the name, category, and course code.

**Before:** test 158.

```text
GET http://localhost:3000/api/v1/admin/subjects?q=csc4133
```

Body: none.

**Expected:** status `200 OK`. `data` holds the subject of test 158, even with small letters in `q`, plus `meta`.

---

### Test 163 — Hiding a subject

**What it is for:** a subject is hidden and never deleted.

**Before:** test 158. Use its id in place of `ID`.

```text
PATCH http://localhost:3000/api/v1/admin/subjects/ID
```

```json
{ "is_active": false }
```

**Expected:** status `200 OK`. The subject with `"is_active": false`. It still shows in `GET /admin/subjects`, but not in the public list `GET /subjects`.

---

### Test 164 — Adding a level

**What it is for:** the admin adds a skill level.

**Before:** logged in as the admin.

```text
POST http://localhost:3000/api/v1/admin/levels
```

```json
{ "name": "Revision", "description": "For students going over a course again before an exam.", "sort_order": 4 }
```

**Expected:** status `201 Created`. `data` has `id`, `name`, `description`, `sort_order` (4), `is_active` (true), `created_at`, and `updated_at`. **Write down the id.**

---

### Test 165 — A duplicate level name

**What it is for:** two levels cannot share a name, capitals ignored.

**Before:** test 164.

```text
POST http://localhost:3000/api/v1/admin/levels
```

```json
{ "name": "revision", "description": "A second copy." }
```

**Expected:** status `409 Conflict`.

```json
{ "status_code": 409, "message": "A level with this name already exists", "errors": [] }
```

---

### Test 166 — Editing and hiding a level

**What it is for:** the admin changes a level and hides it.

**Before:** test 164. Use its id in place of `ID`.

```text
PATCH http://localhost:3000/api/v1/admin/levels/ID
```

```json
{ "description": "For exam revision.", "is_active": false }
```

**Expected:** status `200 OK`. The level with the new `description` and `"is_active": false`. It is gone from the public list `GET /levels`.

---

### Test 167 — A student is refused

**What it is for:** only the admin can use the admin routes.

**Before:** log in as a student:

`POST http://localhost:3000/api/v1/auth/login`

```json
{ "email": "student01@studycircle.test", "password": "Student@12345" }
```

```text
GET http://localhost:3000/api/v1/admin/dashboard
```

Body: none.

**Expected:** status `403 Forbidden`.

```json
{ "status_code": 403, "message": "You do not have permission to do this", "errors": [] }
```

---

### Test 168 — No login is refused

**What it is for:** the admin routes need a login.

**Before:** log out with `POST http://localhost:3000/api/v1/auth/logout`.

```text
GET http://localhost:3000/api/v1/admin/users
```

Body: none.

**Expected:** status `401 Unauthorized`.

```json
{ "status_code": 401, "message": "Please log in to continue", "errors": [] }
```

---

### Test 169 — The own profile has the account date

**What it is for:** the own profile says when the account was made.

**Before:** log in as a student:

`POST http://localhost:3000/api/v1/auth/login`

```json
{ "email": "student01@studycircle.test", "password": "Student@12345" }
```

```text
GET http://localhost:3000/api/v1/users/me/profile
```

Body: none.

**Expected:** status `200 OK`. `data` includes `created_at`. The public profile (`GET /users/2/profile`) does not.

---

**Round 13 setup (tests 170 to 200).** These steps have no number and need no image. All passwords here are throwaway demo values.

1. `POST http://localhost:3000/api/v1/auth/register` with `{ "name": "Report Target", "email": "report.target@example.com", "password": "Correct-horse-9" }`. Write the id down as **T**. On a new run, use a new email (for example `report.target2@example.com`), because a deleted account keeps its email.
2. Log in as that account. `GET http://localhost:3000/api/v1/subjects` and pick one `id`.
3. `POST http://localhost:3000/api/v1/groups` with `{ "title": "Report Test Group", "subject_id": SUBJECT_ID, "description": "For the report tests.", "mode": "online", "max_size": 5 }`. Write the id down as **G**.
4. `POST http://localhost:3000/api/v1/groups/G/posts` with `{ "body": "Buy my notes." }`. Write the id down as **P**.
5. Log in as Anika (`student01`), then `POST http://localhost:3000/api/v1/groups/G/join-requests` with `{}`. Write the request id down.
6. Log in as `report.target` again, then `POST http://localhost:3000/api/v1/join-requests/REQUEST_ID/approve`.

Replace `T`, `G`, `P`, `R1`, `R2`, `R3`, and `SUBJECT_ID` with the real numbers. Login allows 5 calls per minute, so wait a minute after a `429`.

---

### Test 170 — A student reports a group

**What it is for:** any student can report a live group.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student01@studycircle.test", "password": "Student@12345" }`.

```text
POST http://localhost:3000/api/v1/reports
```

```json
{ "target_type": "group", "target_id": G, "reason": "spam" }
```

**Expected:** status `201 Created`. `data` has `id`, `target_type` `group`, `target_id` as text, `reason`, `details` null, `status` `open`, `created_at`. No `reported_by`. Write the report id down as **R1**.

---

### Test 171 — A member reports a post

**What it is for:** a member can report a post of the group.

**Before:** the same login as test 170.

```text
POST http://localhost:3000/api/v1/reports
```

```json
{ "target_type": "post", "target_id": P, "reason": "spam" }
```

**Expected:** status `201 Created`. Write the report id down as **R2**.

---

### Test 172 — A student reports a person

**What it is for:** a student account can be reported.

**Before:** the same login.

```text
POST http://localhost:3000/api/v1/reports
```

```json
{ "target_type": "user", "target_id": T, "reason": "harassment" }
```

**Expected:** status `201 Created`. Write the report id down as **R3**.

---

### Test 173 — The same report again is refused

**What it is for:** only one open report per person and thing.

**Before:** the same login.

```text
POST http://localhost:3000/api/v1/reports
```

```json
{ "target_type": "group", "target_id": G, "reason": "spam" }
```

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "You already reported this, and an admin has not answered yet", "errors": [] }
```

---

### Test 174 — Reporting yourself is refused

**What it is for:** nobody reports their own account.

**Before:** the same login. Anika is user `2`.

```text
POST http://localhost:3000/api/v1/reports
```

```json
{ "target_type": "user", "target_id": 2, "reason": "spam" }
```

**Expected:** status `400`.

```json
{ "status_code": 400, "message": "You cannot report yourself or your own content", "errors": [] }
```

---

### Test 175 — "other" needs details

**What it is for:** the reason "other" must be explained.

**Before:** the same login.

```text
POST http://localhost:3000/api/v1/reports
```

```json
{ "target_type": "post", "target_id": P, "reason": "other" }
```

**Expected:** status `400`, with one error for `details`.

---

### Test 176 — A non-member cannot report a post

**What it is for:** posts are private to members.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student02@studycircle.test", "password": "Student@12345" }`.

```text
POST http://localhost:3000/api/v1/reports
```

```json
{ "target_type": "post", "target_id": P, "reason": "spam" }
```

**Expected:** status `404`.

```json
{ "status_code": 404, "message": "What you are reporting does not exist", "errors": [] }
```

---

### Test 177 — No login is refused

**What it is for:** reporting needs a login.

**Before:** log out with `POST http://localhost:3000/api/v1/auth/logout`.

```text
POST http://localhost:3000/api/v1/reports
```

```json
{ "target_type": "group", "target_id": G, "reason": "spam" }
```

**Expected:** status `401`.

```json
{ "status_code": 401, "message": "Please log in to continue", "errors": [] }
```

---

### Test 178 — The admin cannot send a report

**What it is for:** reports are for students.

**Before:** log in as the admin with `POST http://localhost:3000/api/v1/auth/login` (`admin@studycircle.test`, password from `backend/.env`). Never put that request in an image.

```text
POST http://localhost:3000/api/v1/reports
```

```json
{ "target_type": "group", "target_id": G, "reason": "spam" }
```

**Expected:** status `403 Forbidden`.

---

### Test 179 — A student cannot open the queue

**What it is for:** the queue is for the admin.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student01@studycircle.test", "password": "Student@12345" }`.

```text
GET http://localhost:3000/api/v1/admin/reports
```

Body: none.

**Expected:** status `403 Forbidden`.

---

### Test 180 — The admin reads the queue

**What it is for:** open reports, oldest first.

**Before:** log in as the admin with `POST http://localhost:3000/api/v1/auth/login` (`admin@studycircle.test`, password from `backend/.env`). Never put that request in an image.

```text
GET http://localhost:3000/api/v1/admin/reports
```

Body: none.

**Expected:** status `200`. R1, R2, and R3 in that order (after any older open reports), each with `reporter` (`id`, `name`). `meta` is present. No email.

---

### Test 181 — The admin reads one report

**What it is for:** the admin sees the reported item only.

**Before:** the admin login.

```text
GET http://localhost:3000/api/v1/admin/reports/R2
```

Body: none.

**Expected:** status `200`. `target` has the post `body`, `author`, `group`, and `deleted` false. No email.

---

### Test 182 — The dashboard counts open reports

**What it is for:** the number is real.

**Before:** the admin login.

```text
GET http://localhost:3000/api/v1/admin/dashboard
```

Body: none.

**Expected:** status `200`. `data.open_reports` is at least 3.

---

### Test 183 — The admin dismisses a report

**What it is for:** a report with no problem is closed.

**Before:** the admin login.

```text
POST http://localhost:3000/api/v1/admin/reports/R3/dismiss
```

```json
{ "note": "Checked, no problem found." }
```

**Expected:** status `200`, `data` `{ "id": R3, "status": "dismissed" }`.

---

### Test 184 — A closed report cannot be closed again

**What it is for:** a report is answered once.

**Before:** the admin login.

```text
POST http://localhost:3000/api/v1/admin/reports/R3/dismiss
```

```json
{ "note": "Again." }
```

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "This report is already closed", "errors": [] }
```

---

### Test 185 — Resolving removes the post

**What it is for:** one action handles the content and the report.

**Before:** the admin login.

```text
POST http://localhost:3000/api/v1/admin/reports/R2/resolve
```

```json
{ "action": "remove_content", "note": "This is an advert." }
```

**Expected:** status `200`. `status` `resolved`, `action` `remove_content`, `closed_report_ids` holds R2. Test 181 again now shows `deleted` true.

---

### Test 186 — The admin flags the group

**What it is for:** a private mark for a closer look.

**Before:** the admin login.

```text
POST http://localhost:3000/api/v1/admin/groups/G/flag
```

```json
{ "reason": "Watch this group." }
```

**Expected:** status `200`, `is_flagged` true.

---

### Test 187 — Flagging twice is refused

**What it is for:** the mark is already there.

**Before:** the admin login.

```text
POST http://localhost:3000/api/v1/admin/groups/G/flag
```

```json
{ "reason": "Watch this group." }
```

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "This group is already flagged", "errors": [] }
```

---

### Test 188 — The admin removes the flag

**What it is for:** the mark can be taken away.

**Before:** the admin login.

```text
POST http://localhost:3000/api/v1/admin/groups/G/unflag
```

Body: none.

**Expected:** status `200`, `is_flagged` false.

---

### Test 189 — The admin removes the group

**What it is for:** the group is hidden from everyone.

**Before:** the admin login.

```text
POST http://localhost:3000/api/v1/admin/groups/G/remove
```

```json
{ "reason": "Used for adverts." }
```

**Expected:** status `200`, `data.status` `removed`.

---

### Test 190 — A member cannot open a removed group

**What it is for:** members lose access.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student01@studycircle.test", "password": "Student@12345" }`.

```text
GET http://localhost:3000/api/v1/groups/G
```

Body: none.

**Expected:** status `404`.

```json
{ "status_code": 404, "message": "This group does not exist", "errors": [] }
```

---

### Test 191 — The admin restores the group

**What it is for:** a removal can be undone.

**Before:** log in as the admin with `POST http://localhost:3000/api/v1/auth/login` (`admin@studycircle.test`, password from `backend/.env`). Never put that request in an image.

```text
POST http://localhost:3000/api/v1/admin/groups/G/restore
```

Body: none.

**Expected:** status `200`, `data.status` `active`.

---

### Test 192 — The admin suspends the leader

**What it is for:** the account is blocked and the group gets a new leader.

**Before:** the admin login.

```text
POST http://localhost:3000/api/v1/admin/users/T/suspend
```

```json
{ "reason": "Repeated adverts." }
```

**Expected:** status `200`, `data.status` `suspended`.

---

### Test 193 — A suspended person cannot log in

**What it is for:** the block works.

**Before:** nothing.

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "report.target@example.com", "password": "Correct-horse-9" }
```

**Expected:** status `401`.

---

### Test 194 — The other member now leads

**What it is for:** a group always has one leader.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student01@studycircle.test", "password": "Student@12345" }`.

```text
GET http://localhost:3000/api/v1/groups/G
```

Body: none.

**Expected:** status `200`. `leader` is Anika, and `my_role` is `leader`.

---

### Test 195 — The admin unsuspends the account

**What it is for:** the person can return.

**Before:** log in as the admin with `POST http://localhost:3000/api/v1/auth/login` (`admin@studycircle.test`, password from `backend/.env`). Never put that request in an image.

```text
POST http://localhost:3000/api/v1/admin/users/T/unsuspend
```

Body: none.

**Expected:** status `200`, `data.status` `active`. The group keeps Anika as leader.

---

### Test 196 — An admin account is protected

**What it is for:** the only admin cannot be locked out.

**Before:** the admin login. Replace `ADMIN_ID` with the id shown when the admin logged in.

```text
POST http://localhost:3000/api/v1/admin/users/ADMIN_ID/suspend
```

```json
{ "reason": "Test." }
```

**Expected:** status `403`.

```json
{ "status_code": 403, "message": "An admin account cannot be suspended or deleted", "errors": [] }
```

---

### Test 197 — The admin soft deletes the account

**What it is for:** the row stays, and the person is gone.

**Before:** the admin login.

```text
DELETE http://localhost:3000/api/v1/admin/users/T
```

```json
{ "reason": "Fake account." }
```

**Expected:** status `200`, `data` `{ "id": T, "deleted": true }`.

---

### Test 198 — A deleted person cannot log in

**What it is for:** the delete works.

**Before:** nothing.

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "report.target@example.com", "password": "Correct-horse-9" }
```

**Expected:** status `401`.

---

### Test 199 — The activity log

**What it is for:** every admin action is recorded.

**Before:** log in as the admin with `POST http://localhost:3000/api/v1/auth/login` (`admin@studycircle.test`, password from `backend/.env`). Never put that request in an image.

```text
GET http://localhost:3000/api/v1/admin/actions?limit=20
```

Body: none.

**Expected:** status `200`, newest first: `deleted_user`, `unsuspended_user`, `suspended_user`, `restored_group`, `removed_group`, `unflagged_group`, `flagged_group`, `resolved_report`, `removed_post`, `dismissed_report`. Each row has `target_type`, `target_id`, `details`, `created_at`, and `admin` (`id`, `name`).

---

### Test 200 — Too many reports

**What it is for:** 10 reports in 10 minutes, then a stop.

**Before:** restart the backend (this resets the counts), then log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student01@studycircle.test", "password": "Student@12345" }`. Send the request 11 times.

```text
POST http://localhost:3000/api/v1/reports
```

```json
{ "target_type": "group", "target_id": 999999, "reason": "spam" }
```

**Expected:** the first 10 give `404`, and the 11th gives `429 Too Many Requests`. Restart the backend afterwards.

---
