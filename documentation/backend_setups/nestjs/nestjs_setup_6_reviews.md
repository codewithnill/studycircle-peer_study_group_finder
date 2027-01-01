# StudyCircle — Backend Setup: NestJS 6, Reviews

**What this file is for:** the reviews of completed study sessions: who may write, edit, and read them.

**Last change (1 January 2027):** the table of setup files now lists Steps 140 to 144. Before that (29 December 2026): the table of setup files now lists Step 126 of the admin file. Before that (28 December 2026), the file was made, with Part 28.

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
| `nestjs_setup_6_reviews.md` (this file) | 123 to 125 |

A Step or Part named in the text may be in another file. Use the table above.

## What Is in This File

- Part 28 — Session Reviews
- Step 123 — The Review Decisions
- Step 124 — The Review Routes
- Step 125 — Tests and Verify Part 28
- Known Limits
- Troubleshooting
- Rules to Never Forget

---

# Part 28 — Session Reviews

**What problem this solves:** a student cannot tell a useful study session from a weak one, and a leader gets no honest feedback. Members can now rate a session, and the leader reads the result without names.

No package, no migration, and no schema change. The `reviews` table already existed.

## Step 123 — The Review Decisions

| # | Question | Decision |
|---|---|---|
| 1 | Which sessions | Only `completed` ones |
| 2 | Who may review | An active member who joined before the session time and was not marked absent |
| 3 | The leader | The current leader and the person who created the session cannot review it |
| 4 | How many | One review per person per session |
| 5 | Edit and delete | A person can edit. Nobody can delete |
| 6 | Comment | Optional, up to 500 characters |
| 7 | Time limit | None |
| 8 | Group status | Active and closed groups take reviews. Archived ones are read only |
| 9 | What the leader sees | Per session: average, count, and stars with comments. No names, dates, or ids |
| 10 | What a member sees | Only their own review |
| 11 | What the admin sees | Averages and counts only (Steps 119 and 120 in `nestjs_setup_5_admin.md`) |
| 12 | Reviews of people who left or were suspended or deleted | They still count |

## Step 124 — The Review Routes

All three are for students.

| Route | Limit | Success |
|---|---|---|
| `POST /sessions/:id/reviews` with `{ "rating": 5, "comment": "..." }` | 10 per minute | `201` with `id`, `rating`, `comment`, `created_at`, `updated_at` |
| `GET /sessions/:id/reviews` | default | `200`, see below |
| `PATCH /reviews/:id` with `rating`, `comment`, or both | 20 per minute | `200` with the changed review |

The leader gets `session_id`, `average_rating`, `review_count`, and `reviews` (`rating`, `comment`). A member gets `session_id` and `my_review`, which is `null` before they write one. `"comment": null` in a `PATCH` removes the comment.

| Status | Message |
|---|---|
| `400` | `Send a rating or a comment` |
| `403` | `You cannot review a session you lead` |
| `403` | `Only members who joined before the session can review it` |
| `403` | `You were marked as absent from this session` |
| `404` | `This session does not exist` or `This review does not exist` |
| `409` | `Reviews open only after the session is completed` |
| `409` | `You already reviewed this session` |
| `409` | `Reviews cannot be changed in an archived group` |

| File | What it does |
|---|---|
| `src/reviews/reviews.constants.ts` | Limits and messages |
| `src/reviews/dto/review.dto.ts` | Separate shapes for writing and editing |
| `src/reviews/rating-summary.ts` | The average, rounded to one decimal |
| `src/reviews/reviews.service.ts` (+ spec) | The rules |
| `src/reviews/reviews.controller.ts`, `reviews.module.ts` | The routes and the module |
| `src/app.module.ts` (CHANGED) | Adds `ReviewsModule` |

**Safety:** the leader's list selects only `rating` and `comment`, so a writer's id never leaves the database. It is sorted by stars and text, not by time, so the order does not point to a person.

## Step 125 — Tests and Verify Part 28

`test/reviews.e2e-spec.ts` has 10 tests on the real test database.

Run from `backend/`:

```powershell
npm run test
```

```powershell
npm run test:e2e
```

The results are in Step 122 of `nestjs_setup_5_admin.md`. Postman tests for these routes are written but not run yet.

## Known Limits

| Limit | Plain-English explanation |
|---|---|
| No pages yet | The review form and the list are a later frontend piece |
| A very small group | With one or two reviews, a leader may guess the writer from the words |

## Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| `404` on a session that exists | The account is not an active member, or the group is removed | Log in as a member |
| `403` for a member | The member leads the group, joined late, or was marked absent | See the message |
| `409` | The session is not completed, the review exists, or the group is archived | Use `PATCH` for an existing review |

## Rules to Never Forget

- Never send `user_id` or a name with a review to the leader or the admin.
- Check the membership on every request.
- A review belongs to one person. Only that person can change it.
