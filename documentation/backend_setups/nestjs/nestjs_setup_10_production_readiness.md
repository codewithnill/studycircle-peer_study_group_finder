# StudyCircle — Backend Setup: NestJS 10, Production Readiness

**What this file is for:** the settings check at start-up, the request id and request log, the API docs page, and the package warnings.

**Last change (1 January 2027):** first version, with Steps 145 to 148.

## The Backend Setup Files

| File | Steps |
|---|---|
| `postgresql_setup.md` | 8, 28 |
| `prisma_setup.md` | 9 to 13, 15, 140 |
| `nestjs_setup_1_foundation.md` | 1 to 7, 14, 16 to 27, 29 to 34, 141 |
| `nestjs_setup_2_accounts.md` | 35 to 58 |
| `nestjs_setup_3_groups.md` | 59 to 85, 142 |
| `nestjs_setup_4_chat_files.md` | 86 to 101, 134, 137 |
| `nestjs_setup_5_admin.md` | 102 to 122, 126, 136, 139 |
| `nestjs_setup_6_reviews.md` | 123 to 125 |
| `nestjs_setup_7_join_questions.md` | 127 to 130 |
| `nestjs_setup_9_account_security.md` | 131 to 133, 135 |
| `nestjs_setup_10_production_readiness.md` (this file) | 145 to 148 |

## Step 145 — Check the Settings at Start-up

**What problem this solves:** a wrong setting is found at start, not later when a student tries to join a group.

The server checks `backend/.env` before it starts. With a missing or wrong value, it names the variable and stops.

**SAFETY:** the message names the variable and never prints its value.

| Variable | Rule |
|---|---|
| `DATABASE_URL` | A PostgreSQL link with a database name |
| `JWT_ACCESS_SECRET` | Long enough (the minimum is in `src/auth/auth.constants.ts`), and not the example text |
| `FRONTEND_URL` | Only an address, with no path. It must start with `https` on the live site |
| `MAIL_USER`, `MAIL_APP_PASSWORD` | A real address and the 16 letter Google app password. Both may be empty on your own computer, with a warning |
| `NODE_ENV` | Empty, `development`, `test`, or `production` |
| `PORT` | Not written, or a whole number from 1 to 65535 |
| `SWAGGER_ENABLED` | Empty, `true`, or `false` |
| `UPLOAD_DIR` | Not only spaces |

The rules are in `src/config/env.validation.ts` (+ spec). A new variable gets its rule there and a fake value in `backend/.env.example`.

**Check it:** misspell `JWT_ACCESS_SECRET` in `.env`, run `npm run start:dev`, and read the message. Then put the name back.

## Step 146 — Request Id and Request Log

**What problem this solves:** when a student reports an error, the exact request can be found in the log.

| File | Job |
|---|---|
| `src/common/middleware/request-id.middleware.ts` (+ spec) | Gives every request a new id and sends it in the `X-Request-Id` header. A "middleware" is code that runs before the route |
| `src/common/middleware/request-logger.middleware.ts` (+ spec) | Writes one line: method, path, status, time, and id |
| `src/app.setup.ts` (CHANGED) | Adds both, and lets the frontend read the header (CORS) |
| `src/common/filters/all-exceptions.filter.ts` (CHANGED) | Puts the id in the error log line |

**SAFETY:** the query string is cut off, because it may hold a token. Passwords, cookies, tokens, and request bodies are never logged.

**Check it:** open any API address, read the `X-Request-Id` header, and find the same id in the backend terminal.

## Step 147 — The API Docs Page

**What problem this solves:** every route for finding and managing study groups is described in one place.

Run in the **backend** terminal:

```
npm install @nestjs/swagger@^12.2.0
```

Add this line to `backend/.env`, then restart the backend:

```
SWAGGER_ENABLED="true"
```

Open `http://localhost:3000/api/docs`. To try a route that needs a login, run `POST /api/v1/auth/login` on the page first. The browser then sends the HttpOnly cookies by itself.

| File | Job |
|---|---|
| `src/docs/api-docs.ts` (+ spec) | Builds the page, and decides whether it is on |
| `src/docs/api-routes.ts` | The text of every route. A new route gets its entry here |
| `src/docs/api-schema.ts` | Reads the input rules of a DTO (the class that lists the allowed fields) |
| `src/main.ts` (CHANGED) | Turns the page on |
| `test/api-docs.e2e-spec.ts` | Checks the page and the route list |

**SAFETY, read before going live:** leave `SWAGGER_ENABLED` out of the live site's settings, and set `NODE_ENV="production"` there. With `production`, the page stays off even if the other line is there by mistake.

## Step 148 — Package Warnings in the Live Server

**What problem this solves:** the team knows which warnings reach the server that holds student data.

Run in the **backend** terminal:

```
npm audit --omit=dev
```

Checked on 1 January 2027: 4 high warnings are in packages the live install holds: `effect`, `@prisma/config`, `mysql2`, and `prisma`. They come with Prisma's tools, and the only offered fix needs `npm audit fix --force`, which makes breaking changes. They stay for now. StudyCircle uses PostgreSQL, not MySQL. Check again when Prisma releases an update.

In `frontend/`, `npm audit --omit=dev` shows 0 warnings. The full `npm audit` also lists warnings from the test tools, which the live site does not run.

**Never use `--force`.**

## Checks

Run in the **backend** terminal: `npm run test`, `npm run test:e2e`, `npm run lint`, and `npm run build`. On 1 January 2027: 845 unit tests in 92 suites and 342 e2e tests in 28 suites passed, and lint and build were clean.
