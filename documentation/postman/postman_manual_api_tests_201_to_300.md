# StudyCircle — Postman Manual API Tests: Tests 201 to 300

**What this file is for:** the log and the details of tests 201 onward, up to 300.

**Last change (1 January 2027):** added tests 287 to 298 for request ids, the chat room limit, restoring a member, the dashboard week, and the API docs page. They are written but not done yet. Before that (1 January 2027), added tests 276 to 286 for reply headers, member counts, and the viewer's day. They are written but not done yet. Before that (1 January 2027), added tests 271 to 275 for the group search of the admin. They are written but not done yet. Before that (30 December 2026): added tests 264 to 270 for report notices, report sorting, and freed emails. They are written but not done yet. Before that (29 December 2026): added tests 239 to 263 for password reset, password and email change, remember me, and the inbox. They are written but not done yet. Before that (29 December 2026), added tests 229 to 238 for the contact routes. They are written but not done yet. Before that (29 December 2026), added tests 215 to 228 for the join questions. They are written but not done yet. Before that (28 December 2026), new file, with tests 201 to 214 for reviews and the impact numbers.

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
| 17 | Not done yet | 239 to 263 | Account security, remember me, and the messages inbox. Written on 29 December 2026 from the code, and not run in Postman yet. Test 263 removes Rafi from the round 17 group. |
| 18 | Not done yet | 264 to 270 | Report notices, report sorting, and freed emails. Written on 30 December 2026 from the code, and not run in Postman yet. |
| 19 | Not done yet | 271 to 275 | The group search of the admin. Written on 1 January 2027 from the code, and not run in Postman yet. |
| 20 | Not done yet | 276 to 286 | Reply headers, member counts, and the viewer's day. Written on 1 January 2027 from the code, and not run in Postman yet. |
| 21 | Not done yet | 287 to 298 | Request ids, the chat room limit, restoring a member, the dashboard week in UTC, and the API docs page. Written on 1 January 2027 from the code, and not run in Postman yet. |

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

**Round 17 setup.** These steps have no number and need no image.

1. The account for tests 241 to 254 needs a real email address that you can read, because the links arrive by mail. `POST http://localhost:3000/api/v1/auth/register` with `{ "name": "Recovery Test", "email": "YOUR_REAL_EMAIL", "password": "Correct-horse-9", "department": "CSE", "academic_year": 2 }`. Keep a second real address for test 252. Never put a real address, a token, or a cookie in an image.
2. Before test 258: as Anika, create the group "Inbox Test Group" (as in the round 14 setup) and write its id down as **G**. Rafi asks to join with `{}`, and Anika approves. Rafi then sends one chat message in G over Socket.IO (as in round 9).

### Test 239 — An unknown email gets the same answer

**What it is for:** nobody can find out which emails have accounts.

**Before:** restart the backend (this clears the limits).

```text
POST http://localhost:3000/api/v1/auth/forgot-password
```

```json
{ "email": "nobody99@studycircle.test" }
```

**Expected:** status `200`, `{ "data": null }`. No mail is sent.

---

### Test 240 — A bad email is refused

**What it is for:** the field is checked.

**Before:** nothing.

```text
POST http://localhost:3000/api/v1/auth/forgot-password
```

```json
{ "email": "not-an-email" }
```

**Expected:** status `400`, `Validation failed`, with `email` in `errors`.

---

### Test 241 — A reset link arrives

**What it is for:** a real account gets the mail.

**Before:** the Round 17 account exists (see the setup above).

```text
POST http://localhost:3000/api/v1/auth/forgot-password
```

```json
{ "email": "YOUR_REAL_EMAIL" }
```

**Expected:** status `200`, `{ "data": null }`. The mail arrives with a link to `/reset-password?token=...`. Copy the token. Never put it in an image.

---

### Test 242 — The fourth request is stopped

**What it is for:** the limit protects the inbox.

**Before:** nothing. This is the fourth call since test 239.

```text
POST http://localhost:3000/api/v1/auth/forgot-password
```

```json
{ "email": "nobody99@studycircle.test" }
```

**Expected:** status `429`, `Too many requests. Please try again later`.

---

### Test 243 — A weak new password is refused

**What it is for:** the register rules apply, and the link stays usable.

**Before:** the token of test 241 (less than 30 minutes old).

```text
POST http://localhost:3000/api/v1/auth/reset-password
```

```json
{ "token": "TOKEN", "password": "weakpass" }
```

**Expected:** status `400`, with `password` in `errors`.

---

### Test 244 — The password is reset

**What it is for:** the new password works and the old one does not.

**Before:** the same token.

```text
POST http://localhost:3000/api/v1/auth/reset-password
```

```json
{ "token": "TOKEN", "password": "Correct-horse-10" }
```

**Expected:** status `200`. Then log in with the old password: `401`. With the new one: `200`.

---

### Test 245 — A link works only once

**What it is for:** a used link is dead.

**Before:** test 244.

```text
POST http://localhost:3000/api/v1/auth/reset-password
```

```json
{ "token": "TOKEN", "password": "Correct-horse-11" }
```

**Expected:** status `400`, message `This link is not valid or has expired. Please ask for a new one`.

---

### Test 246 — Changing the password needs a login

**What it is for:** a stranger cannot call it.

**Before:** log out.

```text
POST http://localhost:3000/api/v1/auth/change-password
```

```json
{ "current_password": "Correct-horse-10", "new_password": "Correct-horse-11" }
```

**Expected:** status `401`.

---

### Test 247 — A wrong current password is refused

**What it is for:** an open laptop is not enough.

**Before:** log in as the Round 17 account.

```text
POST http://localhost:3000/api/v1/auth/change-password
```

```json
{ "current_password": "WrongPass@999", "new_password": "Correct-horse-11" }
```

**Expected:** status `400`, message `The current password is not correct`.

---

### Test 248 — The same password is refused

**What it is for:** a change must change something.

**Before:** logged in.

```text
POST http://localhost:3000/api/v1/auth/change-password
```

```json
{ "current_password": "Correct-horse-10", "new_password": "Correct-horse-10" }
```

**Expected:** status `400`, message `The new password must be different from the current one`.

---

### Test 249 — The password is changed

**What it is for:** this device stays logged in.

**Before:** logged in.

```text
POST http://localhost:3000/api/v1/auth/change-password
```

```json
{ "current_password": "Correct-horse-10", "new_password": "Correct-horse-11" }
```

**Expected:** status `200`, new cookies. Then `GET http://localhost:3000/api/v1/auth/me` gives `200`.

---

### Test 250 — An email change needs the password

**What it is for:** the password is checked first.

**Before:** logged in.

```text
POST http://localhost:3000/api/v1/auth/change-email
```

```json
{ "new_email": "YOUR_SECOND_EMAIL", "current_password": "WrongPass@999" }
```

**Expected:** status `400`, message `The current password is not correct`.

---

### Test 251 — A taken email is refused

**What it is for:** two accounts cannot share an address.

**Before:** logged in.

```text
POST http://localhost:3000/api/v1/auth/change-email
```

```json
{ "new_email": "student02@studycircle.test", "current_password": "Correct-horse-11" }
```

**Expected:** status `409`, message `This email is already registered`.

---

### Test 252 — An email change is asked for

**What it is for:** nothing changes before the confirm.

**Before:** logged in.

```text
POST http://localhost:3000/api/v1/auth/change-email
```

```json
{ "new_email": "YOUR_SECOND_EMAIL", "current_password": "Correct-horse-11" }
```

**Expected:** status `200`. The new address gets a link, the old one a notice. `GET http://localhost:3000/api/v1/auth/me` still shows the old email. Copy the token.

---

### Test 253 — The email change is confirmed

**What it is for:** the address changes and every login ends.

**Before:** the token of test 252.

```text
POST http://localhost:3000/api/v1/auth/confirm-email-change
```

```json
{ "token": "TOKEN" }
```

**Expected:** status `200`, cookies cleared. `GET http://localhost:3000/api/v1/auth/me` gives `401`. Login works with the new email only.

---

### Test 254 — The confirm link works only once

**What it is for:** a used link is dead.

**Before:** test 253.

```text
POST http://localhost:3000/api/v1/auth/confirm-email-change
```

```json
{ "token": "TOKEN" }
```

**Expected:** status `400`, message `This link is not valid or has expired. Please ask for a new one`.

---

### Test 255 — Login without remember me

**What it is for:** the cookies end with the browser.

**Before:** restart the backend (login limit).

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student01@studycircle.test", "password": "Student@12345", "remember_me": false }
```

**Expected:** status `200`. In Postman's Cookies window both cookies show a session expiry, with no date. Do not show the values.

---

### Test 256 — Login with remember me

**What it is for:** the cookies are kept for 7 days.

**Before:** nothing.

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student01@studycircle.test", "password": "Student@12345", "remember_me": true }
```

**Expected:** status `200`. The `refresh_token` cookie has a date 7 days ahead.

---

### Test 257 — A wrong remember me value

**What it is for:** only true or false is accepted.

**Before:** nothing.

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "student01@studycircle.test", "password": "Student@12345", "remember_me": "yes" }
```

**Expected:** status `400`, with `remember_me` in `errors`.

---

### Test 258 — The inbox lists my groups

**What it is for:** the newest chat comes first.

**Before:** the inbox setup above. Log in as Anika.

```text
GET http://localhost:3000/api/v1/users/me/inbox
```

**Expected:** status `200`. Group **G** is first, with Rafi's message as `last_message` and `unread_count` 1. `meta` is there. Groups with no message are at the bottom. No email anywhere.

---

### Test 259 — The total unread number

**What it is for:** the header needs one number.

**Before:** test 258.

```text
GET http://localhost:3000/api/v1/users/me/inbox/unread-count
```

**Expected:** status `200`, `unread_count` is the sum of the counts in the inbox pages.

---

### Test 260 — Mark the chat as read

**What it is for:** the count of one group goes to 0.

**Before:** test 258.

```text
POST http://localhost:3000/api/v1/groups/G/messages/read
```

**Expected:** status `200`, `{ "group_id": G, "unread_count": 0 }`. The inbox shows 0 for G.

---

### Test 261 — A stranger cannot mark as read

**What it is for:** only members can.

**Before:** log in as `postman01`, who is not in G.

```text
POST http://localhost:3000/api/v1/groups/G/messages/read
```

**Expected:** status `404`, message `This group does not exist`.

---

### Test 262 — A new message reaches a member with no chat open

**What it is for:** the header hears every group.

**Before:** connect to `http://localhost:3000/chat` with Anika's cookie (as in round 9), switch on the event `inbox_message`, and do **not** send `join_group`. Rafi sends a message in G.

```text
Socket.IO event: inbox_message
```

**Expected:** the event arrives with `group_id`, `group_title`, and `message`.

---

### Test 263 — A removed member loses the inbox row

**What it is for:** removal works at once.

**Before:** as Anika, remove Rafi: `DELETE http://localhost:3000/api/v1/groups/G/members/3`. Then log in as Rafi.

```text
GET http://localhost:3000/api/v1/users/me/inbox
```

**Expected:** status `200`. Group G is not in the list, and the unread total does not count it.

---

---

**Round 18 setup.** These steps have no number and need no image.

1. As Anika (`student01`), create the group "Feedback Test Group" (as in the round 14 setup) and write its id down as **G**.
2. Register `report.user18@example.com` with password `Correct-horse-9` and write its id down as **U**.
3. Log in as Rafi (`student02`). Send `POST http://localhost:3000/api/v1/reports` with `{ "target_type": "user", "target_id": U, "reason": "spam" }` and write the id down as **R1**.
4. As Rafi, send it again with `{ "target_type": "group", "target_id": G, "reason": "spam" }` and write the id down as **R2**.

Login and register allow 5 calls per minute, so wait a minute after a `429`.

### Test 264 — A resolved report tells the reporter

**What it is for:** one notice, without the admin note.

**Before:** log in as the admin, send the request, then log in as Rafi.

```text
POST http://localhost:3000/api/v1/admin/reports/R1/resolve
{ "action": "none", "note": "secret admin note 264" }

GET http://localhost:3000/api/v1/users/me/notifications
```

**Expected:** status `200` for both. The newest notice has `type` `report_reviewed`, `group_id` and `group_title` null, `related_id` R1, and the message "Thanks for your report about a user. Our team reviewed it and handled it." The words "secret admin note 264" appear nowhere.

---

### Test 265 — A dismissed report tells the reporter

**What it is for:** the other sentence, with the group name.

**Before:** log in as the admin, send the request, then log in as Rafi.

```text
POST http://localhost:3000/api/v1/admin/reports/R2/dismiss
{ "note": "secret admin note 265" }

GET http://localhost:3000/api/v1/users/me/notifications
```

**Expected:** the newest notice has `group_id` G and the message "Thanks for your report about the group Feedback Test Group. Our team reviewed it and found that no rule was broken." The admin note appears nowhere.

---

### Test 266 — A closed report sends no second notice

**What it is for:** a report is decided once.

**Before:** log in as the admin.

```text
POST http://localhost:3000/api/v1/admin/reports/R2/dismiss
{ "note": "again" }
```

**Expected:** status `409`, `This report is already closed`. As Rafi, the number of notices did not change.

---

### Test 267 — A suspended reporter gets nothing

**What it is for:** no notice for a blocked account.

**Before:** as Rafi, report user U again (`POST http://localhost:3000/api/v1/reports`, as in setup step 3) and write the id down as **R3**. In DBeaver run `UPDATE users SET status = 'suspended' WHERE id = 3;`. Log in as the admin.

```text
POST http://localhost:3000/api/v1/admin/reports/R3/dismiss
{ "note": "checked" }
```

**Expected:** status `200`. In DBeaver, `SELECT count(*) FROM notifications WHERE type = 'report_reviewed' AND payload->>'related_id' = 'R3';` gives 0 (replace R3).

**Cleanup:** `UPDATE users SET status = 'active' WHERE id = 3;`

---

### Test 268 — Newest reports first

**What it is for:** the sort choice of the queue.

**Before:** log in as the admin.

```text
GET http://localhost:3000/api/v1/admin/reports?status=all&sort=newest
```

**Expected:** status `200`. R3 is above R2, and R2 is above R1. Without `sort`, the oldest report comes first.

---

### Test 269 — An unknown sort word

**What it is for:** only two words are allowed.

**Before:** log in as the admin.

```text
GET http://localhost:3000/api/v1/admin/reports?sort=random
```

**Expected:** status `400`, with a `sort` field error.

---

### Test 270 — A deleted email can sign up again

**What it is for:** the address is freed.

**Before:** log in as the admin and delete user U with the first request. Then register the same email with the second.

```text
DELETE http://localhost:3000/api/v1/admin/users/U
{ "reason": "test 270" }

POST http://localhost:3000/api/v1/auth/register
{ "name": "Report User", "email": "report.user18@example.com", "password": "Correct-horse-9" }
```

**Expected:** status `200`, then `201` with a new id.

---

**Round 19 setup.** No new data is needed. Log in as the admin, and pick one group from the list without a search. Write down a word of its title, a word of its topic, and its leader's first name.

---

### Test 271 — Search by group name

**What it is for:** the box finds a group by its title.

**Before:** log in as the admin.

```text
GET http://localhost:3000/api/v1/admin/groups?q=TITLE_WORD
```

**Expected:** status `200`. The picked group is in the list, and `meta.total` is smaller than without `q`. The same word in capital letters gives the same total.

---

### Test 272 — Search by topic

**What it is for:** the topic is searched too.

**Before:** log in as the admin.

```text
GET http://localhost:3000/api/v1/admin/groups?q=TOPIC_WORD
```

**Expected:** status `200`. The picked group is in the list.

---

### Test 273 — Search by leader name

**What it is for:** the leader is searched too.

**Before:** log in as the admin.

```text
GET http://localhost:3000/api/v1/admin/groups?q=LEADER_NAME
```

**Expected:** status `200`. Every group in the list has the word in its title, its topic, or its leader's name.

---

### Test 274 — Search with a filter

**What it is for:** the search and a filter work together.

**Before:** log in as the admin.

```text
GET http://localhost:3000/api/v1/admin/groups?q=TITLE_WORD&status=removed
```

**Expected:** status `200`. Only removed groups that match are listed. The list may be empty.

---

### Test 275 — A search text that is too long

**What it is for:** the length limit.

**Before:** log in as the admin. Replace `LONG_TEXT` with 256 letters.

```text
GET http://localhost:3000/api/v1/admin/groups?q=LONG_TEXT
```

**Expected:** status `400`, with a `q` field error.

---

**Round 20 setup.** These steps have no number and need no image.

1. Log in as Anika (`student01`). `GET http://localhost:3000/api/v1/subjects` and pick one `id` as **SUBJECT_ID**.
2. `POST http://localhost:3000/api/v1/groups` with `{ "title": "Count Test Group", "subject_id": SUBJECT_ID, "description": "For the count tests.", "mode": "online", "max_size": 2 }`. Write the id down as **G**.
3. Log in as Rafi (`student02`), then `POST http://localhost:3000/api/v1/groups/G/join-requests` with `{}`. Write the request id down.
4. Log in as Anika, then `POST http://localhost:3000/api/v1/join-requests/REQUEST_ID/approve`.

For tests 282 to 285, the dates depend on the day of the run. **U** is today's date in UTC. In Bangladesh, from 12 AM to 6 AM, it is still the day before. This SQL shows U, U1 (one day before), and U3 (three days before):

```sql
SELECT (now() AT TIME ZONE 'UTC')::date AS u,
       (now() AT TIME ZONE 'UTC')::date - 1 AS u1,
       (now() AT TIME ZONE 'UTC')::date - 3 AS u3;
```

Replace `G`, `R`, `U1`, `U3`, `SUBJECT_ID`, and `GROUP_ID` with the real values.

---

### Test 276 — No server tool name in the reply

**What it is for:** the server does not say which tool it runs on.

**Before:** start the backend. No login is needed.

```text
GET http://localhost:3000/api/v1
```

**Expected:** status `200`, and `data` is `"Hello World!"`. In the **Headers** tab of the reply there is no `X-Powered-By`, and `Cache-Control` is `private, no-store`.

---

### Test 277 — A private reply is not stored

**What it is for:** the browser is told to keep no copy of private data.

**Before:** log in as Anika (`student01`).

```text
GET http://localhost:3000/api/v1/auth/me
```

**Expected:** status `200` with the person's own data. The **Headers** tab shows `Cache-Control: private, no-store`. Send it a second time: the status is `200` again, not `304`.

---

### Test 278 — A suspended member is not counted

**What it is for:** the member count matches the member list.

**Before:** finish the round 20 setup. Log in as Anika. Suspend Rafi with this SQL:

```sql
UPDATE users SET status = 'suspended' WHERE email = 'student02@studycircle.test';
```

```text
GET http://localhost:3000/api/v1/groups/G
```

**Expected:** status `200`, `member_count` is `1`, and `seats_left` is `1`. `GET http://localhost:3000/api/v1/groups/G/members` lists only Anika.

---

### Test 279 — The admin table shows the same count

**What it is for:** the admin groups table leaves the suspended account out too.

**Before:** Rafi is still suspended. Log in as the admin.

```text
GET http://localhost:3000/api/v1/admin/groups?q=Count%20Test
```

**Expected:** status `200`. The row of group G has `member_count` `1`.

---

### Test 280 — The seat of a suspended member is free

**What it is for:** a hidden account does not make a group full.

**Before:** Rafi is still suspended. Log in as `postman01@studycircle.test` (register it first if it does not exist). Send `POST http://localhost:3000/api/v1/groups/G/join-requests` with `{}` and write the request id down as **R**. Then log in as Anika.

```text
POST http://localhost:3000/api/v1/join-requests/R/approve
```

**Expected:** the join request gives `201`, and the approval gives `200` with `status` `approved`. There is no "This group is full" error.

---

### Test 281 — A restored member counts again

**What it is for:** a group can be over its size after a suspended member comes back, and no seat is offered.

**Before:** log in as Anika. Restore Rafi:

```sql
UPDATE users SET status = 'active' WHERE email = 'student02@studycircle.test';
```

```text
GET http://localhost:3000/api/v1/groups/G
```

**Expected:** status `200`, `member_count` is `3`, `max_size` is `2`, and `seats_left` is `0` (never below zero).

**Note:** this works only because the SQL skips the server. The admin restore route refuses to restore a member into a full group (test 291).

---

### Test 282 — The viewer's own day is accepted

**What it is for:** an exam date of "today" for the viewer works, even when the UTC day is one day ahead.

**Before:** log in as Anika (`student01`). Work out **U** and **U1** (see the round 20 setup).

```text
POST http://localhost:3000/api/v1/groups
```

```json
{ "title": "Date Test Group", "subject_id": SUBJECT_ID, "description": "For a manual test.", "mode": "online", "max_size": 5, "exam_date": "U1", "today": "U1" }
```

**Expected:** status `201 Created`, and `exam_date` is the U1 date.

---

### Test 283 — Without "today" the UTC day is used

**What it is for:** an older request without the field works as before.

**Before:** log in as Anika (`student01`).

```text
POST http://localhost:3000/api/v1/groups
```

```json
{ "title": "Date Test Refused", "subject_id": SUBJECT_ID, "description": "For a manual test.", "mode": "online", "max_size": 5, "exam_date": "U1" }
```

**Expected:** status `400` with the message `The exam date cannot be in the past`. No group is made.

---

### Test 284 — A day that is too far is ignored

**What it is for:** nobody can send an old "today" to save an old exam date.

**Before:** log in as Anika (`student01`). Work out **U3**.

```text
POST http://localhost:3000/api/v1/groups
```

```json
{ "title": "Date Test Refused", "subject_id": SUBJECT_ID, "description": "For a manual test.", "mode": "online", "max_size": 5, "exam_date": "U3", "today": "U3" }
```

**Expected:** status `400` with the message `The exam date cannot be in the past`. No group is made.

---

### Test 285 — The search uses the viewer's day

**What it is for:** an exam that is today for the viewer still shows in the search.

**Before:** test 282 made "Date Test Group". Log in as Rafi.

```text
GET http://localhost:3000/api/v1/groups?q=Date%20Test&today=U1
```

**Expected:** status `200`, and "Date Test Group" is in the list. Then send `GET http://localhost:3000/api/v1/groups?q=Date%20Test` without `today`: the group is not in the list.

---

### Test 286 — A bad "today" is refused

**What it is for:** only a real date is accepted.

**Before:** log in as Anika (`student01`).

```text
GET http://localhost:3000/api/v1/groups?today=tomorrow
```

**Expected:** status `400`, with a `today` field error.

**Cleanup:** archive the two round 20 groups, or leave them as demo history. To archive, log in as Anika and send `POST http://localhost:3000/api/v1/groups/GROUP_ID/archive` for each one.

---

**Round 21** (tests 287 to 298): request ids and the request log, the live chat room limit, restoring a member into a full group, the dashboard week in UTC, and the API docs page. The limits for join requests, file uploads, and photo uploads already have tests (60, 128, and 138).

**Round 21 setup for tests 291 to 293.** These steps have no number and need no image. They use their own accounts and group, so the demo data is not touched.

1. Register two accounts with `POST http://localhost:3000/api/v1/auth/register`, bodies `{ "name": "Restore One", "email": "restore.one@example.com", "password": "Correct-horse-9" }` and `{ "name": "Restore Two", "email": "restore.two@example.com", "password": "Correct-horse-9" }`. Write the two ids down as **U1** and **U2**.
2. Log in as Anika (`student01`). `GET http://localhost:3000/api/v1/subjects` and pick one `id` as **SUBJECT_ID**.
3. `POST http://localhost:3000/api/v1/groups` with `{ "title": "Restore Test Group", "subject_id": SUBJECT_ID, "description": "For the restore tests.", "mode": "online", "max_size": 2 }`. Write the id down as **G**.
4. Log in as `restore.one@example.com`, then `POST http://localhost:3000/api/v1/groups/G/join-requests` with `{}`. Write the request id down.
5. Log in as Anika, then `POST http://localhost:3000/api/v1/join-requests/REQUEST_ID/approve`.
6. Log in as the admin, then `POST http://localhost:3000/api/v1/admin/users/U1/suspend` with `{ "reason": "For a manual test." }`.
7. Log in as `restore.two@example.com` and send a join request for G. Log in as Anika and approve it. The group is now full again.

Replace `G`, `U1`, `U2`, `SUBJECT_ID`, `REQUEST_ID`, and `SESSION_ID` with the real values. Login and register allow 5 calls per minute, so wait a minute after a `429`.

---

### Test 287 — Every reply has a request id

**What it is for:** one problem can be found in the server log by its id.

**Before:** nothing. Do not log in (or clear the cookies).

```text
GET http://localhost:3000/api/v1/auth/me
```

**Manual steps:** open the **Headers** tab of the reply. Then look at the backend terminal.

**Expected:** status `401`. The reply has an `X-Request-Id` header. The terminal has one line with `GET /api/v1/auth/me 401`, the time taken, and `id=` with the same value.

---

### Test 288 — The server makes its own id

**What it is for:** a caller cannot choose the id that goes into the log.

**Before:** nothing.

```text
GET http://localhost:3000/api/v1/auth/me
```

**Manual steps:** in the **Headers** tab of the request, add `X-Request-Id` with the value `my-own-id`. Send twice. Remove the header afterwards.

**Expected:** status `401` both times. Each reply has a different `X-Request-Id`, and neither is `my-own-id`.

---

### Test 289 — The log leaves out the query string

**What it is for:** tokens in an address never reach the log.

**Before:** nothing.

```text
GET http://localhost:3000/api/v1/auth/me?token=made-up-value
```

**Manual steps:** look at the backend terminal.

**Expected:** status `401`. The log line shows `/api/v1/auth/me` only. The words `token` and `made-up-value` are not in it.

---

### Test 290 — The 31st room event in 10 seconds

**What it is for:** one person cannot flood the chat with join and leave calls.

**Before:** log in as Anika (`student01`) and connect the `Anika chat` tab (see the round 9 notes). Wait 10 seconds.

Event `leave_group`, with **Ack**:

```json
{ "group_id": 26 }
```

**Manual step:** click **Send** 31 times within 10 seconds (about three clicks each second).

**Expected:** the first 30 replies are `{ "data": { "group_id": 26 } }`. The next reply is below, and the tab still says **Connected**. If all replies succeed, the clicks were too slow: wait 10 seconds and try again.

```json
{ "status_code": 429, "message": "Too many requests. Please try again later", "errors": [] }
```

---

### Test 291 — A member cannot be restored into a full group

**What it is for:** a group never goes over its size.

**Before:** finish the round 21 setup. Log in as the admin.

```text
POST http://localhost:3000/api/v1/admin/users/U1/unsuspend
```

Body: none.

**Expected:** status `409`.

```json
{ "status_code": 409, "message": "This account cannot be restored yet, because these groups are full: \"Restore Test Group\". Each one needs a free place first", "errors": [] }
```

---

### Test 292 — The refused account stays suspended

**What it is for:** a refused restore changes nothing.

**Before:** test 291.

```text
POST http://localhost:3000/api/v1/auth/login
```

```json
{ "email": "restore.one@example.com", "password": "Correct-horse-9" }
```

**Expected:** status `401`, with the same message as test 05.

---

### Test 293 — The restore works after a place is free

**What it is for:** the admin has a clear way forward.

**Before:** log in as Anika and send `DELETE http://localhost:3000/api/v1/groups/G/members/U2`. Then log in as the admin.

```text
POST http://localhost:3000/api/v1/admin/users/U1/unsuspend
```

**Expected:** status `200`, `{ "data": { "id": U1, "status": "active" } }`. `GET http://localhost:3000/api/v1/groups/G` (as Anika) shows `member_count` `2` and `seats_left` `0`.

**Cleanup:** as Anika, `POST http://localhost:3000/api/v1/groups/G/archive`.

---

### Test 294 — The dashboard week is counted in UTC

**What it is for:** the week starts on Sunday at 00:00 UTC, not on Bangladesh time.

**Before:** as Anika, make a group with the title "Week Test Group" (any subject), and one session in it with `POST http://localhost:3000/api/v1/groups/GROUP_ID/sessions`, body `{ "title": "Week session", "scheduled_at": "2027-12-01T10:00:00Z", "duration_minutes": 60, "mode": "online", "meeting_link": "https://meet.example.com/study" }` (use a date next week if this one does not fit). Write the session id down. Log in as the admin.

Step 1. In DBeaver (`studycircle`), put the session one hour **after** the start of this UTC week:

```sql
UPDATE study_sessions SET scheduled_at = (date_trunc('day', now() AT TIME ZONE 'UTC') - EXTRACT(DOW FROM now() AT TIME ZONE 'UTC')::int * interval '1 day' + interval '1 hour') AT TIME ZONE 'UTC', updated_at = now() WHERE id = SESSION_ID;
```

```text
GET http://localhost:3000/api/v1/admin/dashboard
```

Write `sessions_this_week` down as **N**.

Step 2. Move the session one hour **before** the start of the week, and send the same request again:

```sql
UPDATE study_sessions SET scheduled_at = scheduled_at - interval '2 hours', updated_at = now() WHERE id = SESSION_ID;
```

**Expected:** status `200` both times. The second reply has `sessions_this_week` `N - 1`. (On Bangladesh time, this moment would still be inside the week.)

**Cleanup:** as Anika, `POST http://localhost:3000/api/v1/groups/GROUP_ID/archive`. Then take the session out of the numbers:

```sql
UPDATE study_sessions SET status = 'cancelled', updated_at = now() WHERE id = SESSION_ID;
```

---

### Test 295 — The API docs page opens

**What it is for:** every route is described in one place.

**Before:** `backend/.env` has `SWAGGER_ENABLED="true"`, and the backend was started after that. Use a browser.

```text
http://localhost:3000/api/docs
```

**Expected:** the page "StudyCircle API" opens. The routes are grouped. Opening `POST /api/v1/auth/login` shows its body and its `429` reply.

---

### Test 296 — The docs as data

**What it is for:** other tools can read the route list.

**Before:** the same as test 295.

```text
GET http://localhost:3000/api/docs-json
```

**Expected:** status `200`. The reply has `openapi`, `info`, and `paths`, and `paths` has `/api/v1/auth/login`. No path holds `/dev`.

---

### Test 297 — Login works on the docs page

**What it is for:** the cookie login can be tried without pasting a token.

**Before:** the docs page of test 295 is open.

**Manual steps:** open `POST /api/v1/auth/login`, click **Try it out**, enter Anika's email and password, and click **Execute**. Then open `GET /api/v1/auth/me`, click **Try it out**, and **Execute**. Take no image of the login body.

**Expected:** both give `200`. The second reply shows Anika's data.

---

### Test 298 — The docs are off when not enabled

**What it is for:** the live site does not show the docs.

**Before:** remove the `SWAGGER_ENABLED` line from `backend/.env` and restart the backend.

```text
GET http://localhost:3000/api/docs
```

**Expected:** status `404`. `GET http://localhost:3000/api/docs-json` gives `404` too.

**Cleanup:** put `SWAGGER_ENABLED="true"` back and restart the backend.
