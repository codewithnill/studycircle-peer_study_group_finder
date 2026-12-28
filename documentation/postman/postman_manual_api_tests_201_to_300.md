# StudyCircle — Postman Manual API Tests: Tests 201 to 300

**What this file is for:** the log and the details of tests 201 onward, up to 300.

**Last change (28 December 2026):** new file, with tests 201 to 214 for reviews and the impact numbers. They are written but not done yet.

**The 100 test rule:** each test file holds 100 tests. The end of the file name shows the test numbers. New tests go in the newest test file.

**Where to find things:** the rules, the demo data, the cleanup SQL, and the new test template are in `postman_manual_api_tests_guide.md`.

## 6. Test Log

| # | Test | Result | Date done |
|---|---|---|---|

| Round | Date | Tests | Notes |
|---|---|---|---|
| 14 | Not done yet | 201 to 214 | Reviews and the impact numbers. Written on 28 December 2026 from the code, and not run in Postman yet. |

## 7. Test Details

**Round 14 setup.** These steps have no number and need no image.

1. Log in as Anika (`student01`). `GET http://localhost:3000/api/v1/subjects` and pick one `id`.
2. `POST http://localhost:3000/api/v1/groups` with `{ "title": "Review Test Group", "subject_id": SUBJECT_ID, "description": "For the review tests.", "mode": "online", "max_size": 5 }`. Write the id down as **G**.
3. Log in as Rafi (`student02`), then `POST http://localhost:3000/api/v1/groups/G/join-requests` with `{}`. Write the request id down.
4. Log in as Anika, then `POST http://localhost:3000/api/v1/join-requests/REQUEST_ID/approve`.
5. As Anika, send `POST http://localhost:3000/api/v1/groups/G/sessions` twice, with `{ "title": "Review session", "scheduled_at": "2027-12-01T10:00:00Z", "duration_minutes": 60, "mode": "online", "meeting_link": "https://meet.example.com/study" }`. Write the ids down as **S** and **S2**. The start time must be in the future and at most 365 days ahead. If this date does not fit, use a date next week.
6. In DBeaver (database `studycircle`), move session S into the past. Replace `S`:

```sql
UPDATE study_sessions SET scheduled_at = now() - interval '1 second', updated_at = now() WHERE id = S;
```

7. As Anika, `POST http://localhost:3000/api/v1/sessions/S/complete`.

Replace `G`, `S`, `S2`, `V`, and `SUBJECT_ID` with the real numbers. Login allows 5 calls per minute, so wait a minute after a `429`.

---

### Test 201 — A member reviews a completed session

**What it is for:** a member gives stars and a comment.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student02@studycircle.test", "password": "Student@12345" }`.

```text
POST http://localhost:3000/api/v1/sessions/S/reviews
```

```json
{ "rating": 4, "comment": "Very useful practice." }
```

**Expected:** status `201 Created`. `data` has `id`, `rating`, `comment`, `created_at`, `updated_at`. Write the id down as **V**.

---

### Test 202 — A second review is refused

**What it is for:** one review per person per session.

**Before:** the same login.

```text
POST http://localhost:3000/api/v1/sessions/S/reviews
```

```json
{ "rating": 5 }
```

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "You already reviewed this session", "errors": [] }
```

---

### Test 203 — Stars outside 1 to 5 are refused

**What it is for:** the rating is checked.

**Before:** the same login.

```text
POST http://localhost:3000/api/v1/sessions/S/reviews
```

```json
{ "rating": 6 }
```

**Expected:** status `400`, with an error for `rating`.

---

### Test 204 — The writer edits the review

**What it is for:** the writer may change it.

**Before:** the same login.

```text
PATCH http://localhost:3000/api/v1/reviews/V
```

```json
{ "rating": 5 }
```

**Expected:** status `200`, `rating` 5, the same comment.

---

### Test 205 — The writer reads only their own

**What it is for:** a member does not see others.

**Before:** the same login.

```text
GET http://localhost:3000/api/v1/sessions/S/reviews
```

Body: none.

**Expected:** status `200`, `data` has `session_id` and `my_review`. No `reviews` list.

---

### Test 206 — The leader cannot review

**What it is for:** nobody rates their own session.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student01@studycircle.test", "password": "Student@12345" }`.

```text
POST http://localhost:3000/api/v1/sessions/S/reviews
```

```json
{ "rating": 5 }
```

**Expected:** status `403`.

```json
{ "status_code": 403, "message": "You cannot review a session you lead", "errors": [] }
```

---

### Test 207 — The leader reads the comments

**What it is for:** the writers stay hidden.

**Before:** the same login.

```text
GET http://localhost:3000/api/v1/sessions/S/reviews
```

Body: none.

**Expected:** status `200`. `average_rating` 5, `review_count` 1, and `reviews` with only `rating` and `comment`. No name, no id, no date.

---

### Test 208 — Another person cannot edit the review

**What it is for:** only the writer may edit.

**Before:** the same login.

```text
PATCH http://localhost:3000/api/v1/reviews/V
```

```json
{ "rating": 1 }
```

**Expected:** status `404`.

```json
{ "status_code": 404, "message": "This review does not exist", "errors": [] }
```

---

### Test 209 — A non-member gets nothing

**What it is for:** reviews are private to the group.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "postman01@studycircle.test", "password": "Postman@123" }`.

```text
GET http://localhost:3000/api/v1/sessions/S/reviews
```

Body: none.

**Expected:** status `404`.

```json
{ "status_code": 404, "message": "This session does not exist", "errors": [] }
```

---

### Test 210 — An upcoming session cannot be reviewed

**What it is for:** reviews open after completion.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student02@studycircle.test", "password": "Student@12345" }`.

```text
POST http://localhost:3000/api/v1/sessions/S2/reviews
```

```json
{ "rating": 4 }
```

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "Reviews open only after the session is completed", "errors": [] }
```

---

### Test 211 — No login is refused

**What it is for:** reviews need a login.

**Before:** log out with `POST http://localhost:3000/api/v1/auth/logout`.

```text
GET http://localhost:3000/api/v1/sessions/S/reviews
```

Body: none.

**Expected:** status `401`.

```json
{ "status_code": 401, "message": "Please log in to continue", "errors": [] }
```

---

### Test 212 — A student cannot read the impact numbers

**What it is for:** they are for the admin.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student01@studycircle.test", "password": "Student@12345" }`.

```text
GET http://localhost:3000/api/v1/admin/impact
```

Body: none.

**Expected:** status `403 Forbidden`.

---

### Test 213 — The admin reads the impact numbers

**What it is for:** the platform shows whether it helps.

**Before:** log in as the admin with `POST http://localhost:3000/api/v1/auth/login` (`admin@studycircle.test`, password from `backend/.env`). Never put that request in an image.

```text
GET http://localhost:3000/api/v1/admin/impact
```

Body: none.

**Expected:** status `200`. `data` has `first_join` (`average_hours`, `students_counted`), `reply_rate` (`percent`, `replied`, `total`), `repeat_groups` (`count`, `total_groups`, `percent`), and `reviews` (`average_rating`, `review_count`). The values depend on the data.

---

### Test 214 — The admin reads the average of one group

**What it is for:** averages only, no comments.

**Before:** the admin login.

```text
GET http://localhost:3000/api/v1/admin/groups/G/reviews
```

Body: none.

**Expected:** status `200`, `data` `{ "group_id": G, "average_rating": 5, "review_count": 1 }`.

---
