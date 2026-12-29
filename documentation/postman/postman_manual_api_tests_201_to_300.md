# StudyCircle — Postman Manual API Tests: Tests 201 to 300

**What this file is for:** the log and the details of tests 201 onward, up to 300.

**Last change (29 December 2026):** added tests 229 to 238 for the contact routes. They are written but not done yet. Before that (29 December 2026), added tests 215 to 228 for the join questions. They are written but not done yet. Before that (28 December 2026), new file, with tests 201 to 214 for reviews and the impact numbers.

**The 100 test rule:** each test file holds 100 tests. The end of the file name shows the test numbers. New tests go in the newest test file.

**Where to find things:** the rules, the demo data, the cleanup SQL, and the new test template are in `postman_manual_api_tests_guide.md`.

## 6. Test Log

| # | Test | Result | Date done |
|---|---|---|---|

| Round | Date | Tests | Notes |
|---|---|---|---|
| 14 | Not done yet | 201 to 214 | Reviews and the impact numbers. Written on 28 December 2026 from the code, and not run in Postman yet. |
| 15 | Not done yet | 215 to 228 | Join questions. Written on 29 December 2026 from the code, and not run in Postman yet. A join request body no longer takes `message`, so send `{}` where an older test sends it. |
| 16 | Not done yet | 229 to 238 | Contact routes. Written on 29 December 2026 from the code, and not run in Postman yet. Each contact route allows 3 calls in 10 minutes. |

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

**Round 15 setup.** These steps have no number and need no image. Log in as Anika, send `GET http://localhost:3000/api/v1/subjects`, and pick one `id` as `SUBJECT_ID`. Replace `J`, `Q1`, `Q2`, `R`, and `A1` with the real numbers. Login allows 5 calls per minute.

---

### Test 215 — The leader adds questions to a group

**What it is for:** a group is created with two questions.

**Before:** log in as Anika (`student01`).

```text
POST http://localhost:3000/api/v1/groups
```

```json
{ "title": "Question Test Group", "subject_id": SUBJECT_ID, "description": "For the question tests.", "mode": "online", "max_size": 5, "questions": ["Which topic is hard for you?", "How often can you study?"] }
```

**Expected:** status `201 Created`. Write the group id down as **J**.

---

### Test 216 — More than 5 questions are refused

**What it is for:** the limit of 5.

**Before:** log in as Anika (`student01`).

```text
PATCH http://localhost:3000/api/v1/groups/J
```

```json
{ "questions": ["Question 1", "Question 2", "Question 3", "Question 4", "Question 5", "Question 6"] }
```

**Expected:** status `400`, and the error `field` is `questions`.

---

### Test 217 — A student reads the questions before asking

**What it is for:** a student sees what will be asked.

**Before:** log in as Rafi (`student02`).

```text
GET http://localhost:3000/api/v1/groups/J/join-questions
```

Body: none.

**Expected:** status `200`, and `data` holds two items with `id` and `question`. Write the ids down as **Q1** and **Q2**.

---

### Test 218 — A missing answer is refused

**What it is for:** every question is required.

**Before:** log in as Rafi (`student02`).

```text
POST http://localhost:3000/api/v1/groups/J/join-requests
```

```json
{ "answers": [ { "question_id": Q1, "answer": "Trees." } ] }
```

**Expected:** status `400`, message `Please answer every question. Reload the page if the questions changed`.

---

### Test 219 — A request carries the answers

**What it is for:** the answers are saved with the request.

**Before:** log in as Rafi (`student02`).

```text
POST http://localhost:3000/api/v1/groups/J/join-requests
```

```json
{ "answers": [ { "question_id": Q1, "answer": "Trees and graphs." }, { "question_id": Q2, "answer": "Twice a week." } ] }
```

**Expected:** status `201 Created`. `data.answers` holds two items with `id`, `question`, `answer`. Write the request id down as **R** and the first answer id as **A1**.

---

### Test 220 — The student edits an answer while pending

**What it is for:** only the named answer changes.

**Before:** log in as Rafi (`student02`).

```text
PATCH http://localhost:3000/api/v1/join-requests/R/answers
```

```json
{ "answers": [ { "id": A1, "answer": "Dynamic programming." } ] }
```

**Expected:** status `200`, and the first answer shows the new text. The second is unchanged.

---

### Test 221 — The leader sees the answers

**What it is for:** the leader decides with more information.

**Before:** log in as Anika (`student01`).

```text
GET http://localhost:3000/api/v1/groups/J/join-requests
```

Body: none.

**Expected:** status `200`, and the request has `answers` with the new first answer.

---

### Test 222 — Another person cannot edit the answers

**What it is for:** only the owner may edit.

**Before:** log in as Anika (`student01`).

```text
PATCH http://localhost:3000/api/v1/join-requests/R/answers
```

```json
{ "answers": [ { "id": A1, "answer": "Changed by the leader." } ] }
```

**Expected:** status `404`, message `This join request does not exist`.

---

### Test 223 — A non-leader cannot change the questions

**What it is for:** only the leader edits the group.

**Before:** log in as Rafi (`student02`).

```text
PATCH http://localhost:3000/api/v1/groups/J
```

```json
{ "questions": [] }
```

**Expected:** status `403`, message `Only the group leader can do this`.

---

### Test 224 — No edit after a rejection

**What it is for:** the answers are locked once answered.

**Before:** log in as Anika and send `POST http://localhost:3000/api/v1/join-requests/R/reject` with `{ "reason": "Not this time" }`. Then log in as Rafi.

```text
PATCH http://localhost:3000/api/v1/join-requests/R/answers
```

```json
{ "answers": [ { "id": A1, "answer": "Too late." } ] }
```

**Expected:** status `409`, message `This request has already been answered`.

---

### Test 225 — A rejected student can still view the answers

**What it is for:** viewing stays possible.

**Before:** log in as Rafi (`student02`).

```text
GET http://localhost:3000/api/v1/users/me/join-requests
```

Body: none.

**Expected:** status `200`, and request R still has its `answers`, with status `rejected`.

---

### Test 226 — A member cannot read the questions

**What it is for:** only the leader and people who can join see them.

**Before:** as Rafi, send test 219 again and write the new request id down. Log in as Anika and approve it with `POST http://localhost:3000/api/v1/join-requests/REQUEST_ID/approve`. Then log in as Rafi.

```text
GET http://localhost:3000/api/v1/groups/J/join-questions
```

Body: none.

**Expected:** status `403`, message `Only the group leader can do this`.

---

### Test 227 — The admin views the questions

**What it is for:** the admin can check what a group asks.

**Before:** log in as the admin (`admin@studycircle.test`, password from `backend/.env`). Never put that request in an image.

```text
GET http://localhost:3000/api/v1/admin/groups/J/join-questions
```

Body: none.

**Expected:** status `200`, and `data` holds the two questions.

---

### Test 228 — A student cannot use the admin route

**What it is for:** the admin route is for the admin only.

**Before:** log in as Rafi (`student02`).

```text
GET http://localhost:3000/api/v1/admin/groups/J/join-questions
```

Body: none.

**Expected:** status `403`.

---

**Round 16** (tests 229 to 238): the contact routes. Run them in order, because the rate limit counts every call, also a refused one. Restarting the backend clears the counts.

---

### Test 229 — A visitor sends a message

**What it is for:** a person with no account can write to the team.

**Before:** log out with `POST http://localhost:3000/api/v1/auth/logout`. The mail settings must be in `backend/.env`. Restart the backend, so the contact counts start at zero.

```text
POST http://localhost:3000/api/v1/contact
```

```json
{ "name": "Rafi Visitor", "email": "rafi@example.com", "subject": "Question from Postman", "message": "How do study groups work?" }
```

**Expected:** status `200` and `{ "data": null }`. One email reaches the team inbox from `StudyCircle`, with the subject `[Contact] Question from Postman`. Pressing Reply shows `rafi@example.com`. Look in Sent and Spam too.

---

### Test 230 — Bad fields are refused

**What it is for:** each wrong field is named.

**Before:** nothing. This is call 2 of the visitor route.

```text
POST http://localhost:3000/api/v1/contact
```

```json
{ "name": "R", "email": "nope", "subject": "a", "message": "   " }
```

**Expected:** status `400`, message `Validation failed`, and `errors` names `name`, `email`, `subject`, and `message`. No email is sent.

---

### Test 231 — The honeypot

**What it is for:** a bot fills the hidden field. It is told that all is fine, and nothing is sent.

**Before:** nothing. This is call 3.

```text
POST http://localhost:3000/api/v1/contact
```

```json
{ "name": "Bot", "email": "bot@example.com", "subject": "Cheap offer", "message": "Buy now.", "fax": "12345" }
```

**Expected:** status `200` and `{ "data": null }`. **No email arrives.**

---

### Test 232 — The fourth send is stopped

**What it is for:** the rate limit protects the team inbox.

**Before:** send this right after test 231, inside 10 minutes.

```text
POST http://localhost:3000/api/v1/contact
```

```json
{ "name": "Rafi Visitor", "email": "rafi@example.com", "subject": "Question from Postman", "message": "How do study groups work?" }
```

**Expected:** status `429`, message `Too many requests. Please try again later`. No email arrives.

---

### Test 233 — A student sends a message

**What it is for:** the name and email come from the login.

**Before:** log in with `POST http://localhost:3000/api/v1/auth/login`, body `{ "email": "student01@studycircle.test", "password": "Student@12345" }`.

```text
POST http://localhost:3000/api/v1/contact/me
```

```json
{ "subject": "Note from a student", "message": "The search works well." }
```

**Expected:** status `200` and `{ "data": null }`. The email shows `From: Anika Rahman <student01@studycircle.test>` and `logged-in student`.

---

### Test 234 — A student cannot send another email

**What it is for:** nobody can write under a false address.

**Before:** stay logged in as Anika. This is call 2 of the student route.

```text
POST http://localhost:3000/api/v1/contact/me
```

```json
{ "email": "someone@example.com", "subject": "Note from a student", "message": "The search works well." }
```

**Expected:** status `400`, and `errors` says `property email should not exist`. No email is sent.

---

### Test 235 — The student route needs a login

**What it is for:** a visitor cannot use it.

**Before:** log out with `POST http://localhost:3000/api/v1/auth/logout`. This is call 3.

```text
POST http://localhost:3000/api/v1/contact/me
```

```json
{ "subject": "Note from a student", "message": "The search works well." }
```

**Expected:** status `401`, message `Please log in to continue`.

---

### Test 236 — The admin cannot use the student route

**What it is for:** the admin receives these messages and does not send them.

**Before:** **restart the backend** (the three calls of the student route are used up). Log in as the admin (`admin@studycircle.test`, password from `backend/.env`). Never put that request in an image.

```text
POST http://localhost:3000/api/v1/contact/me
```

```json
{ "subject": "Note from a student", "message": "The search works well." }
```

**Expected:** status `403`, message `You do not have permission to do this`. No email is sent.

---

### Test 237 — New lines and HTML stay harmless

**What it is for:** nobody can add mail headers or run code inside the email.

**Before:** nothing. The restart of test 236 also cleared the visitor count.

```text
POST http://localhost:3000/api/v1/contact
```

```json
{ "name": "Rafi Visitor", "email": "rafi@example.com", "subject": "Hello\r\nBcc: other@example.com", "message": "<b>Bold?</b>\nSecond line." }
```

**Expected:** status `200`. The email subject is one line, `[Contact] Hello Bcc: other@example.com`. Nobody gets a hidden copy. The text shows `<b>Bold?</b>` as plain words, then `Second line.` on a new line.

---

### Test 238 — The mail server is not set up

**What it is for:** the reply hides the reason.

**Before:** in `backend/.env`, put `#` in front of `MAIL_USER` and `MAIL_APP_PASSWORD`, then restart the backend.

```text
POST http://localhost:3000/api/v1/contact
```

```json
{ "name": "Rafi Visitor", "email": "rafi@example.com", "subject": "Question from Postman", "message": "How do study groups work?" }
```

**Expected:** status `503`, message `Something went wrong on our side`, `errors` empty. The backend terminal says that mail is not set up.

**Cleanup:** remove the two `#` signs and restart the backend.

---
