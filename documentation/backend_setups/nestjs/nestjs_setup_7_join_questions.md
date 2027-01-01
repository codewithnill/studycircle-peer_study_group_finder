# StudyCircle — Backend Setup: NestJS 7, Join Questions

**What this file is for:** the join questions of a group: the two tables, the routes, the access rules, and the tests.

**Last change (1 January 2027):** the table of setup files now lists Steps 140 to 144. Before that (29 December 2026): first version, with Steps 127 to 130.

## The Backend Setup Files

| File | Steps |
|---|---|
| `postgresql_setup.md` | 8, 28 |
| `prisma_setup.md` | 9 to 13, 15, 140 |
| `nestjs_setup_1_foundation.md` | 1 to 7, 14, 16 to 27, 29 to 34, 141 |
| `nestjs_setup_2_accounts.md` | 35 to 58 |
| `nestjs_setup_3_groups.md` | 59 to 85, 142 |
| `nestjs_setup_4_chat_files.md` | 86 to 101 |
| `nestjs_setup_5_admin.md` | 102 to 122, 126 |
| `nestjs_setup_6_reviews.md` | 123 to 125 |
| `nestjs_setup_7_join_questions.md` (this file) | 127 to 130 |

A Step named in the text may be in another file. Use the table above.

---

**What problem this solves:** a leader could judge a request only by a short, free note. Questions chosen by the leader show if a student fits the group before approving.

## Step 127 — The Decisions

| Question | Decision |
|---|---|
| The old note box | Removed. A `message` in the request is refused. Old saved notes stay, and the leader still sees them |
| Required | Every question must be answered. Text only |
| Lengths | A question has 5 to 200 characters. An answer has 1 to 500 |
| How many | 0 to 5 for each group |
| Old answers | Each answer keeps a copy of the question words. A later change of the questions does not change it |
| Editing | The student edits only the answers, and only while the request is pending |
| Who reads the questions | The leader always, and a student who can ask to join right now. The admin can view them |
| Members | A member who is not the leader cannot read them |
| Notification | Changing an answer sends none |

Any student who can ask to join can read the questions. This is accepted.

## Step 128 — Schema and Migration

In `prisma/schema.prisma`:

| Model | Table | Main columns |
|---|---|---|
| `GroupJoinQuestion` | `group_join_questions` | `groupId`, `position` (1 to 5), `question` (200). Unique: group and position |
| `JoinRequestAnswer` | `join_request_answers` | `requestId`, `position`, `question` (200), `answer` (500). Unique: request and position |

Both foreign keys use `Restrict`. `join_requests.message` is kept.

Run from `backend/`:

```powershell
npx prisma migrate dev --create-only --name join_questions
```

Open the new `migration.sql`. It must not hold `DROP INDEX`, because the two hand-written partial indexes must stay. Then run:

```powershell
npx prisma migrate dev
```

```powershell
npx prisma generate
```

Stay on Prisma 7.10.1, even when the terminal offers an update.

## Step 129 — The Routes and the Code

| Route | Who | Success |
|---|---|---|
| `GET /groups/:id/join-questions` | The leader, or a student who can ask to join | `200` with `id` and `question`, in order |
| `POST /groups/:id/join-requests` | A student | `201`. Body: `{ "answers": [{ "question_id": 1, "answer": "..." }] }` |
| `PATCH /join-requests/:id/answers` | The student of the request | `200`. Body: `{ "answers": [{ "id": 9, "answer": "..." }] }`. Limit: 10 per minute |
| `GET /admin/groups/:id/join-questions` | Admin | `200`, view only |
| `POST /groups`, `PATCH /groups/:id` | As before | New optional `questions`: a list of texts |

In `PATCH /groups/:id`, leaving `questions` out changes nothing, and `[]` removes them all. An unchanged list keeps its ids.

The student view and the leader view of a request now hold `answers`: `id`, `question`, `answer`.

| Status | Message | When |
|---|---|---|
| `403` | Only the group leader can do this | A member asks for the questions |
| `404` | This group does not exist | Unknown group, or not open for a non-leader |
| `409` | This group is full / You already have a pending request for this group | Reading the questions |
| `409` | The questions have changed. Please reload | An answer names a question that is not there |
| `400` | Please answer every question. Reload the page if the questions changed | An answer is missing |
| `400` | This answer is not part of this request | Editing with a wrong answer id |
| `404` | This join request does not exist | Editing someone else's request |
| `409` | This request has already been answered | Editing after approval, rejection, or cancel |

| File (in `src/`) | Job |
|---|---|
| `join-requests/join-questions.service.ts` | Who may read the questions |
| `join-requests/join-requests.service.ts`, `.controller.ts` | Saves and edits the answers |
| `join-requests/dto/join-answer.dto.ts`, `send-join-request.dto.ts`, `update-answers.dto.ts` | Input checks |
| `join-requests/join-requests.constants.ts` | Limits and messages |
| `groups/dto/`, `groups/groups.service.ts` | Saves the questions with the group, in the same transaction |
| `common/utils/text-transforms.ts` | `trimEach`, which trims every item of a list |
| `admin/admin.controller.ts` | The admin route |

safety: editing locks the request first, with an update that matches only a pending one. So an approval at the same moment cannot slip in between.

## Step 130 — Tests and the Retry Fix

A race test, two approvals for the last seat, once got `500` in place of `409`.

**The cause:** PostgreSQL reported the clash only while saving. The error arrived as `DriverAdapterError` with `TransactionWriteConflict`, which the retry helper did not know.

**The fix:** `isTransactionConflict()` in `src/common/database/run-serializable.ts` also accepts this error. After the last try, the reply is `409`, `The server was busy. Please try again`.

New tests are in the join request, group, and admin specs, `join-questions.service.spec.ts`, `run-serializable.spec.ts`, and `test/join-questions.e2e-spec.ts`.

| Check (from `backend/`) | Result |
|---|---|
| `npx tsc --noEmit` | No errors |
| `npm run lint` | 0 warnings, 0 errors |
| `npm run test` | 749 tests in 79 suites, all passed |
| `npm run test:e2e` | 286 tests in 22 suites, all passed |

The Postman tests are 215 to 228 in `postman_manual_api_tests_201_to_300.md`.
