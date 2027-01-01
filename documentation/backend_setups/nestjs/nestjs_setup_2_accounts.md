# StudyCircle — Backend Setup: NestJS 2, Accounts

**What this file is for:** login and security, shared app setup, auth tests, profiles, and the subject and level lists.

**Last change (1 January 2027):** the table of setup files now lists Steps 140 to 144. Before that (30 December 2026): the email of a deleted account is now free again. Before that (29 December 2026): the table of setup files now lists `nestjs_setup_9_account_security.md` and Step 134. Before that (29 December 2026), the table of setup files now lists Step 126 of the admin file. Before that (28 December 2026), the table of setup files now lists the admin file up to Step 122 and the new `nestjs_setup_6_reviews.md`. Before that (27 December 2026), the notes that said the admin routes for subjects and levels were still to come now point to `nestjs_setup_5_admin.md`. Before that (26 December 2026), the note about the academic year now matches the current schema file. Before that, the links to the API shape file now use its new name, `studycircle_api_shape.md`. Before that, this file was split out of the old single backend setup file, `nestjs_setup_v11.md`. No setup step, command, warning, or rule was rewritten. Commit notes were removed.

## The Backend Setup Files

| File | Steps |
|---|---|
| `postgresql_setup.md` | 8, 28 |
| `prisma_setup.md` | 9 to 13, 15, 140 |
| `nestjs_setup_1_foundation.md` | 1 to 7, 14, 16 to 27, 29 to 34, 141 |
| `nestjs_setup_2_accounts.md` (this file) | 35 to 58 |
| `nestjs_setup_3_groups.md` | 59 to 85, 142 |
| `nestjs_setup_4_chat_files.md` | 86 to 101, 134 |
| `nestjs_setup_5_admin.md` | 102 to 122, 126 |
| `nestjs_setup_6_reviews.md` | 123 to 125 |
| `nestjs_setup_9_account_security.md` | 131 to 133, 135 |

A Step or Part named in the text may be in another file. Use the table above. The words "the rules at the end" mean the "Rules to Never Forget" lists at the end of these files (the Prisma version rule is in `prisma_setup.md`). The words "the tree above" or "the trees above" can mean a folder tree in an earlier file, starting with `nestjs_setup_1_foundation.md`. The tool versions are under "Prerequisites" in `nestjs_setup_1_foundation.md`.

## What Is in This File

- Part 7 — Backend Authentication (ADDED)
- Step 35 — Install the Auth Packages
- Step 36 — Add the Auth Environment Variables
- Step 37 — Add the Users Service, Constants, and DTOs
- Step 38 — Add the Token Service
- Step 39 — Add the Auth Service
- Step 40 — Add the Cookie Helper and the Controller
- Step 41 — Add the Guards and Decorators
- Step 42 — Wire Everything in app.module.ts, app.controller.ts, and main.ts
- Step 43 — Verify the Auth Layer
- Known Limits of the Auth Layer (No Code Change Now)
- Part 8 — Housekeeping, Shared App Setup, and Auth E2E Tests (ADDED)
- Step 44 — Housekeeping Check
- Step 45 — Share the App Setup
- Step 46 — Add the Test App Helper and Update the Starter Test
- Step 47 — Add the Auth E2E Tests
- Step 48 — Verify Part 8
- Part 9 — Plain 429 Message and Capital-Letter Auth Messages (ADDED)
- Step 49 — Send a Plain Sentence for the 429 Reply
- Step 50 — Start the Auth Messages With a Capital Letter
- Part 10 — Profile Routes (ADDED)
- Step 51 — The Profile Decisions
- Step 52 — Shared Rules for Both Forms
- Step 53 — The DTOs and the Safe Id Pipe
- Step 54 — The Users Service and the Response Shapes
- Step 55 — The Users Controller and the Routes
- Step 56 — Tests and Verify Part 10
- Step 57 — Use the Shared Login Message in @CurrentUser()
- Known Limits of the Profile Routes
- Part 11 — Subject and Level Lists (ADDED)
- Step 58 — Add the Subject and Level Routes
- Known Limits of the Subject and Level Lists
- Final Folder Structure (After Authentication) (ADDED)
- Final Folder Structure (After Shared Setup and Auth E2E Tests) (ADDED)
- Final Folder Structure (After Plain Messages) (ADDED)
- Final Folder Structure (After Profile Routes) (ADDED)
- Final Folder Structure (After Subject and Level Lists) (ADDED)
- Troubleshooting
- Quick Cheat Sheet
- Rules to Never Forget

---

# Part 7 — Backend Authentication (ADDED)

**What problem this solves:** a study group platform is only safe when the server knows who is calling. Without login, anyone could join a group, read private chat, or pretend to be a leader. This part adds sign-up, login, logout, and a lock on every route, so the later group, chat, and admin features can trust "who is this person".

> **Status (17 November 2026):** the code in this part is written, committed, and checked. `npx tsc --noEmit` is clean and `npm run build` has no errors. `npm test` passes 111 tests in 12 suites (it was 38). `npm run test:e2e` passes 4 tests in 2 suites. The rate limit was tested by hand (5 wrong logins give `401`, then `429` with a `Retry-After` header). A Postman and DBeaver round of 19 screenshots is saved in `screenshots/postman_manual_api_testing/` at the repository root. The open item at that time (the e2e tests skipped `main.ts`) is solved in Part 8, and the auth routes now have 15 e2e tests (20 e2e tests in 3 suites in total).

**Part 7 did not change `tsconfig.json`, `prisma.config.ts`, the schema, or any migration.** Passport is **not** used. The login check is a small custom guard, so there is one less package to learn and audit.

**The decisions this part is built on:**

| Decision | What it means |
|---|---|
| Register creates the account only | It sets **no** cookies. The frontend calls login next. |
| Tokens live only in HttpOnly cookies | The JSON reply never contains a token. JavaScript in the page cannot read the cookies. |
| After login, the reply is the person's own data | It includes the person's own `email`. No other reply may ever include an email that belongs to someone else. |
| One general `401` message for every login failure | The reply never says whether the email or the password was wrong. An unknown email still runs a bcrypt compare on a dummy hash, so the timing does not give it away. |
| A cancelled refresh token used again cancels **all** refresh tokens of that user | A reused token means a token may have been stolen. The person must log in again. |
| The guard reads the user from the database on every request | A suspension or a deleted account works at once. The role also comes from the database, not from the token. |
| Logout is a public route | It works even after the access token has expired, so a person can always log out. |
| No schema change | The `refresh_tokens` table from v4 of the schema was enough. |

## Step 35 — Install the Auth Packages

Run these commands from the `backend/` folder, one at a time.

```bash
npm install @nestjs/jwt @nestjs/throttler cookie-parser
```

```bash
npm install --save-dev @types/cookie-parser
```

| Package | Plain-English job |
|---|---|
| `@nestjs/jwt` (`^12.0.5`) | Makes and checks the short login token (JWT). |
| `@nestjs/throttler` (`^6.7.1`) | Rate limits. It counts calls per address and answers `429` when a limit is passed. Version `6.6.0` or newer is needed for Nest 12. |
| `cookie-parser` | Lets Express read cookies from the incoming request. Express does not do this by itself. |
| `@types/cookie-parser` | Gives TypeScript the types for `cookie-parser`. Development only. |

Before the commit, check the `package.json` diff (`git --no-pager diff package.json`). It must show only added lines, and no scaffold package may be missing. Commit `package.json` and `package-lock.json` together. Then run `npm audit --omit=dev`. It must still say `found 0 vulnerabilities`.

## Step 36 — Add the Auth Environment Variables

Add two variables to `backend/.env.example` (committed, fake values) and to `backend/.env` (never committed, real values).

```text
# Secret used to sign login tokens. At least 32 characters. Choose your own value in backend/.env.
JWT_ACCESS_SECRET="change_me_at_least_32_characters_long"
# The one web address that may call the API from a browser. In development, the Next.js frontend.
FRONTEND_URL="http://localhost:3001"
```

To make a strong secret for `backend/.env`, run this from `backend/` and copy the printed text into `.env` yourself. Never paste it into chat, Git, or a screenshot:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Both variables are checked at start-up. The app **refuses to start** when `JWT_ACCESS_SECRET` is missing or shorter than 32 characters, and when `FRONTEND_URL` is missing. A loud failure at start is safer than a silent weak setup. Since Part 8, the `FRONTEND_URL` check lives in `configureApp()`, so the e2e tests refuse to start without it too.

## Step 37 — Add the Users Service, Constants, and DTOs

| File | Job |
|---|---|
| `src/users/users.service.ts` (+ spec) | Finds and creates users through Prisma. Other modules reach users only through this service. |
| `src/users/users.module.ts` | Provides and exports `UsersService`, so `AuthModule` can import it. |
| `src/auth/auth.constants.ts` | The shared numbers and names for auth (cookie names, lifetimes, and since Part 20 the password rules and their messages). One place, so nothing is typed twice. |
| `src/auth/dto/register.dto.ts` | The allowed input for register. The password must have 8 to 72 characters, and since Part 20 also an uppercase letter, a lowercase letter, a number, and an English keyboard symbol, with only English keyboard characters. Unknown fields (like `role`) are refused with `400`. |
| `src/auth/dto/login.dto.ts` | The allowed input for login. |

The register DTO does not list `role`, so nobody can choose to become an admin. The `ValidationPipe` from Step 18 refuses the extra field. This was checked in Postman (test 03) and by an e2e test (Step 47).

## Step 38 — Add the Token Service

The file is `src/auth/token.service.ts` (+ spec). It handles the two kinds of tokens.

| Token | How it is made | Where it lives |
|---|---|---|
| Access token (JWT) | Signed with HS256 using `JWT_ACCESS_SECRET`. Lives 15 minutes. The payload holds only `sub` (the user id) and `role`. | The `access_token` cookie |
| Refresh token | 48 random bytes, written as base64url text. Lives 7 days. | The `refresh_token` cookie |

The database stores only a **SHA-256 hash** of the refresh token (`refresh_tokens.token_hash`, 64 hex characters). A stolen database cannot be used to log in. A fast hash is fine here, because the token is long and random. Passwords are different: they are short and guessable, so they use bcrypt, which is slow on purpose.

The service refuses to start when `JWT_ACCESS_SECRET` is missing or under 32 characters.

## Step 39 — Add the Auth Service

The file is `src/auth/auth.service.ts` (+ spec).

| Method | What it does |
|---|---|
| `register` | Hashes the password with bcrypt and creates the user with the role `student`. Sets no cookies. A duplicate email gives `409`. |
| `login` | Finds the user, compares the password, refuses a suspended or deleted account, makes both tokens, and saves the refresh token hash. Every failure gives the same `401` message. |
| `refresh` | Checks the refresh token, **cancels it, and makes a new pair, all in one database transaction** (this is called rotation). A token that is already cancelled cancels every refresh token of that user, then gives `401`. |
| `logout` | Cancels the refresh token (fills `revoked_at`). |

Why rotation: a refresh token works only once. If a thief and the real person both use the same token, the second use is noticed, and every token of that person is cancelled.

## Step 40 — Add the Cookie Helper and the Controller

| File | Job |
|---|---|
| `src/auth/auth-cookies.ts` (+ spec) | Sets and clears the two cookies, so no other file touches cookie settings. |
| `src/auth/auth.controller.ts` (+ spec) | The five routes below. It is thin: it reads the DTO, calls the service, and sets cookies. |

**The two cookies:**

| Cookie | Path | Lifetime | Flags |
|---|---|---|---|
| `access_token` | `/` | 15 minutes | HttpOnly, SameSite `lax`, Secure only when `NODE_ENV` is `production` |
| `refresh_token` | `/api/v1/auth` | 7 days | HttpOnly, SameSite `lax`, Secure only when `NODE_ENV` is `production` |

The refresh cookie has a narrow path, so the browser sends it only to the auth routes, never to every request.

**The routes** (all start with `/api/v1`):

| Route | Public | Success reply | Limit per minute |
|---|---|---|---|
| `POST /auth/register` | Yes | `201`, safe fields only (no email, no `password_hash`) | 5 |
| `POST /auth/login` | Yes | `200`, the person's own data. Two cookies are set. | 5 |
| `POST /auth/refresh` | Yes (it uses the refresh cookie) | `200` with `{ "data": null }`. Two new cookies are set. | 20 |
| `POST /auth/logout` | Yes (on purpose, so logout works after the access token has expired) | `200` with `{ "data": null }`. Both cookies are cleared. | default (100) |
| `GET /auth/me` | No | `200`, the person's own data | default (100) |

## Step 41 — Add the Guards and Decorators

| File | Job |
|---|---|
| `src/auth/decorators/` (three files) | `@Public()` opens a route to everyone. `@Roles(...)` lists the roles that may call a route. `@CurrentUser()` gives a controller the logged-in user. |
| `src/auth/guards/jwt-auth.guard.ts` (+ spec) | Reads the `access_token` cookie, checks it, loads the user from the database, and refuses a suspended or deleted account. |
| `src/auth/guards/roles.guard.ts` (+ spec) | Checks the role from `@Roles(...)`. The role is the one read from the database. |
| `src/auth/auth.module.ts` | Imports `JwtModule.register({})` and `UsersModule`. Registers the three guards as **global guards** with `APP_GUARD`, in this order: `ThrottlerGuard`, `JwtAuthGuard`, `RolesGuard`. |

**Locked by default:** because the guards are global, every route needs a login unless it has `@Public()`. A new route that a developer forgets to protect is safe, not open. A route that must be open has to say so on purpose.

The suspended-account answer is the same `401` as "not logged in", on purpose, so a stranger cannot tell the two cases apart. `studycircle_api_shape.md` (Section 6) lists it under `401` too.

The guards come from `AuthModule` through `APP_GUARD`, not from `main.ts`. So they were active in the e2e tests even before Part 8.

## Step 42 — Wire Everything in app.module.ts, app.controller.ts, and main.ts

**`src/app.module.ts`:** import the rate limit module.

```typescript
ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }])
```

This sets the default: 100 calls per minute per address. The auth routes set their own lower limits.

**`src/app.controller.ts`:** add `@Public()` to the starter route, so `GET /api/v1` stays open (it is the quick "is the server up" check).

**`src/main.ts`** (since Part 8, these lines live in `configureApp()` in `src/app.setup.ts`):
1. Add `cookie-parser`, so cookies can be read.
2. Add CORS that allows **only** `FRONTEND_URL`, with `credentials: true`. Browsers refuse to send cookies to a different address unless the server says so.
3. Refuse to start when `FRONTEND_URL` is missing.

The pipe order from Step 20 does not change: the snake-to-camel pipe first, then the validation pipe.

## Step 43 — Verify the Auth Layer

**Automatic checks.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Build | `npm run build` | No errors |
| Unit tests | `npm test` | 111 tests pass in 12 suites |
| E2E tests | `npm run test:e2e` | 4 tests pass in 2 suites at the end of Part 7. 20 tests pass in 3 suites after Part 8. |
| Runtime audit | `npm audit --omit=dev` | `found 0 vulnerabilities` |

**Quick curl checks** with the server running (use `curl.exe` in PowerShell):

| Request | Expected |
|---|---|
| `GET /api/v1` | `200` (open route) |
| `GET /api/v1/auth/me` | `401` (locked by default) |

**The Postman and DBeaver round.** Screenshots are saved in `screenshots/postman_manual_api_testing/` at the repository root. Never show real cookie token values, `.env`, or a real password in a screenshot. The demo passwords `Postman@123` and `Student@12345` are throwaway values and are safe to show.

| # | Test | Expected |
|---|---|---|
| 01 | Register a new account | `201`, safe fields only |
| 02 | Register the same email again | `409` |
| 03 | Register with an extra `role` field | `400`, `property role should not exist` |
| 04 | Register with a 5-character password | `400`, the password must be at least 8 characters |
| 05 | Login with a wrong password | `401`, `Email or password is not correct` (the screenshot shows the old lowercase text) |
| 06 | Login with an unknown email | The same `401` as test 05 |
| 07 | Login success | `200`, own data, no tokens in the JSON |
| 08 | `GET /auth/me` while logged in | `200`, own data |
| 09 | Refresh | `200`, `{ "data": null }` |
| 10 | Refresh with the old (used) cookie | `401`, all refresh tokens of that user are cancelled |
| 11 | Logout | `200`, `{ "data": null }`, cookies gone |
| 12 | `GET /auth/me` after logout | `401` |
| 13 | Refresh with the cancelled cookie | `401` |
| 14 | Login as the seed student | `200` (seed accounts work with the real login code) |
| 15 | `GET /auth/me` after the account is suspended | `401` at once |
| 16 | Login with the suspended account | The same general `401` |
| 17 | DBeaver: refresh token hashes | 64 characters, hex, cancelled rows flagged |
| 18 | DBeaver: password hashes | bcrypt, 60 characters |
| 19 | Six wrong logins in a minute | `401` five times, then `429` with `Retry-After: 60`. Since Part 9 the message is `Too many requests. Please try again later` (the screenshot shows the old `ThrottlerException` text). |

For tests 15 and 16, suspend and restore the account in DBeaver (connected to `studycircle`). Always restore it, because the demo uses it:

```sql
UPDATE users SET status = 'suspended' WHERE email = 'student01@studycircle.test';
```

```sql
UPDATE users SET status = 'active' WHERE email = 'student01@studycircle.test';
```

For test 17, this query shows the hash length and the revoked flag, and it never selects the hash itself:

```sql
SELECT id, user_id, length(token_hash) AS hash_length, token_hash ~ '^[0-9a-f]{64}$' AS is_64_hex, revoked_at IS NOT NULL AS is_revoked, expires_at, created_at FROM refresh_tokens ORDER BY id DESC LIMIT 10;
```

For test 18, this query shows only the start of the hash:

```sql
SELECT id, email, left(password_hash, 4) AS hash_start, length(password_hash) AS hash_length, password_hash LIKE '$2b$%' AS is_bcrypt FROM users WHERE email IN ('postman01@studycircle.test', 'student01@studycircle.test') ORDER BY id;
```

If `postman01` already exists, the first register gives `409`. Either continue from the duplicate test, or delete the row in DBeaver (its refresh tokens are deleted with it, because that foreign key uses `Cascade`):

```sql
DELETE FROM users WHERE email = 'postman01@studycircle.test';
```

Login and register allow 5 calls per minute. When a call gives `429`, wait 60 seconds.

The 19 screenshots were taken on 17 November 2026, before Part 9. They show the old lowercase messages and the old `429` text. They still prove the same behaviour. Take new ones only if a screenshot is used in the report.

Last, run `git status` from the repository root. It must not show `.env`, `node_modules/`, `dist/`, or anything in `src/generated/`. Also check that no reply contains the email or `password_hash` of another person.

## Known Limits of the Auth Layer (No Code Change Now)

These are known and accepted for the MVP. Write the important ones in the README.

| Limit | Plain-English explanation |
|---|---|
| `users.email` is unique across deleted rows too | Solved on 30 December 2026: deleting an account swaps its email for a placeholder made from the id, so the real address can sign up again. See Step 136 in `nestjs_setup_5_admin.md`. |
| Register tells a stranger whether an email has an account | A usable sign-up form needs to say "This email is already registered". The rate limit slows guessing. |
| Old and expired rows pile up in `refresh_tokens` | A cleanup job is a later item. |
| No index on `refresh_tokens.user_id` | Add one if the table grows. |
| Rate limit counts are in memory | They reset when the server restarts, and they are not shared between servers. |
| The rate limit counts by address (IP) | A whole classroom behind one campus address shares one count. Raise the login limit to 10 per minute before a classroom demo. |
| After logout, the old access token stays valid until it expires (up to 15 minutes) | Logout cancels only the refresh token and tells the browser to delete both cookies. A real browser then has no cookie, so `/auth/me` gives `401`. But a copy of the access token made before logout still works until it expires, because the guard checks only the signature, the expiry, and the account status. This is the normal trade-off of short JWTs. A fix (a token deny-list or a token version number on the user) is a later item. The e2e logout test checks what a browser does and does not claim the old token is dead. |

**Deployment notes:**
1. Set `NODE_ENV=production`, so the cookies get the `Secure` flag.
2. Behind a proxy or a load balancer, set Express `trust proxy`. Without it, every caller looks like the same address and shares one rate limit count.
3. If the frontend is ever on a different **site** than the API (not just a different port), `SameSite=lax` blocks the cookie on `POST` calls. Then use `SameSite=none` with `Secure`, or put both on one shared domain.

**Chat note (weeks 6 and 7):** the global guards are built for HTTP. A WebSocket call has no cookies object in the same place, so the login guard would answer `401`. The throttler docs also say not to use its guard through `APP_GUARD` for WebSockets. The chat gateway needs its **own** login check on connect and on every message, and its own message rate limit. **Built in Part 21:** the gateway reads the access cookie from the handshake, checks the token expiry and the account state on every event, and handles its events with `socket.on()`, so the HTTP guards never run on chat.

---

# Part 8 — Housekeeping, Shared App Setup, and Auth E2E Tests (ADDED)

**What problem this solves:** the auth routes are the front door of StudyCircle. Until this part, the e2e tests built a bare app that skipped `main.ts`, so they did not check the app that students really use: no `/api/v1` prefix, no key change, no `data` wrapper, no error shape, and no cookie reader. A test could pass for the wrong reason. This part makes the tests use the exact same setup as the real server, then adds 15 tests that prove from the outside that students can sign up and stay logged in safely. It also cleans up two leftovers in the repository before more commits pile on top of them.

> **Status (19 November 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing and `npm run build` has no errors. `npm test` passes 111 tests in 12 suites. `npm run test:e2e` passes 20 tests in 3 suites, and the output names `studycircle_test`. `npm run start:dev` still works, and `GET http://localhost:3000/api/v1` still gives `{"data":"Hello World!"}`. The development database kept its demo data (33 users: the 31 from the seed plus 2 accounts registered by hand in the Postman round). `git status` shows no `.env`, `node_modules`, `dist`, `src/generated`, or the old `backend/generated` folder. The work was saved in three commits.

**Part 8 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `package.json`, or `package-lock.json`.** No new packages were installed. `supertest` and `@types/supertest` were already in the scaffold.

## Step 44 — Housekeeping Check

Three small checks, all run from `backend/`.

**1. The old Prisma folder outside `src/`.** The folder `backend/generated/prisma/` was an old copy of the Prisma client. The real client is `backend/src/generated/prisma/`, because `schema.prisma` has `output = "../src/generated/prisma"`.

Search every code and config file for an import of either folder. The first command searches `src`, `prisma`, and `test` and skips the real client. The second searches only the config files at the top of `backend/`, without going into `node_modules`:

```powershell
Get-ChildItem -Path src, prisma, test -Recurse -File | Where-Object { $_.FullName -notmatch '\\src\\generated\\' } | Select-String -Pattern 'generated/prisma' -SimpleMatch
```

```powershell
Select-String -Path *.json, *.ts -Pattern 'generated/prisma' -SimpleMatch
```

How to read each line: a relative path counts from the file's own folder. All 26 lines pointed to `src/generated`. For example, `src/auth/guards/` uses `../../generated/prisma`, and two steps up from `guards` is still `src/`. The second command printed nothing. So nothing used the outer folder.

Then check whether Git tracks the folder (it printed nothing, so it was only on the disk) and which rule hides it:

```powershell
git ls-files generated
```

```powershell
git check-ignore -v generated/prisma
```

The second command printed `backend/.gitignore:5:/generated/prisma`. A rule already blocked the folder, so no new rule was needed. The rule stays as a guard. Delete the folder, then check the result. `Test-Path` must print `False` for the old folder and `True` for the real client:

```powershell
Remove-Item -Recurse -Force .\generated
```

```powershell
Test-Path .\generated, .\src\generated\prisma
```

**2. The Prisma skill folders.** `backend/.agents/skills`, `backend/.claude/skills`, and `backend/.windsurf/skills` hold the same Prisma tips for AI coding tools (Codex and Cursor, Claude Code, and Windsurf). `backend/skills-lock.json` lists what was installed and where it came from. The `npx skills add` tool writes one copy per tool. They are not app code: NestJS, the build, and the tests never read them.

| Choice | Result |
|---|---|
| A. Keep them in Git | The same text three times in the repo, and large diffs on every Prisma update |
| **B. Ignore them (chosen)** | The repo holds only app code and docs. On a new machine the skills are installed again by hand. |
| C. Commit only the lock file | Unclear value, because the tool cannot yet rebuild the folders from the lock file alone |

Git did not track any of them (`git ls-files .agents .claude .windsurf skills-lock.json` printed nothing). `prisma init` had already added unanchored rules for them under `# AI Tooling generated by Prisma`. Those lines were replaced by one anchored, commented set, so each path has one rule. The final `backend/.gitignore`:

```gitignore
node_modules
# Keep environment variables out of version control
.env

/generated/prisma

# ai helper skill folders.
# these hold prisma's tips for ai coding tools (claude code, windsurf, codex, cursor).
# they are not app code, so nestjs, the build and the tests never read them.
# the "npx skills add" tool writes the same text into three folders, which would only clutter the repo.
# the leading "/" ties each rule to the backend/ folder, so a folder with the same name deeper inside is not affected.
# safety: .claude/ can also hold personal files such as settings.local.json, which must never be committed.
/.agents/
/.claude/
/.windsurf/

# the list of installed skills and their sources.
# it is ignored too, because the folders above are not kept in git anyway.
/skills-lock.json
```

Check it. All four paths must print a line from `backend/.gitignore`:

```powershell
git check-ignore -v .agents .claude .windsurf skills-lock.json
```

**3. Tracked files.** Check which rule ignores each key path, and that `.env` and the build cache were never committed. The second command must print nothing:

```powershell
git check-ignore -v .env tsconfig.build.tsbuildinfo dist node_modules src/generated coverage/
```

```powershell
git ls-files .env tsconfig.build.tsbuildinfo
```

| Path | Ignored by |
|---|---|
| `.env` | `backend/.gitignore` |
| `node_modules` | `backend/.gitignore` |
| `tsconfig.build.tsbuildinfo` | root `.gitignore` (`*.tsbuildinfo`) |
| `dist` | root `.gitignore` |
| `src/generated` | root `.gitignore` (`backend/src/generated/`) |
| `coverage/` | root `.gitignore` |

Note: a rule with a trailing `/` (like `coverage/`) matches only a folder. If the folder does not exist yet, ask with a trailing `/` (`coverage/`), or Git treats the name as a file and prints nothing.

## Step 45 — Share the App Setup

**The problem.** An e2e test builds the app with `Test.createTestingModule({ imports: [AppModule] })` and `createNestApplication()`. That skips `main.ts`, so every line there was missing in tests:

| Setup line | What a test missed without it |
|---|---|
| `FRONTEND_URL` check | (only a start-up check) |
| `cookieParser()` | The guard could not read the login cookie |
| `enableCors(...)` | No CORS headers |
| `setGlobalPrefix('api/v1')` | Routes lived at `/auth/login`, not `/api/v1/auth/login` |
| `SnakeToCamelPipe`, then the `ValidationPipe` | No key change, and no refusal of unknown fields |
| `ResponseInterceptor` | No `data` wrapper, no snake_case keys |
| `AllExceptionsFilter` | No three-key error shape |

The guards were not affected, because `AuthModule` registers them with `APP_GUARD`.

**The options and the decision:**

| Option | Summary | Verdict |
|---|---|---|
| **a. One shared function (chosen)** | Move the setup lines into `configureApp(app)` in `src/app.setup.ts`. `main.ts` and the tests both call it. | The tests and the real app can never drift apart. |
| b. Repeat the lines in the tests | Copy the setup into the test files. | Two copies of the same rules. A later change to `main.ts` would leave the tests on the old setup, and they would still pass. |
| c. Register the pipes, interceptor, and filter in `AppModule` | Use `APP_PIPE`, `APP_INTERCEPTOR`, and `APP_FILTER`. | It does not cover the prefix, the cookie reader, or CORS, so the setup would live in two places in two styles. |

**What goes where:**

| File | Holds |
|---|---|
| `src/app.setup.ts` | `configureApp(app)`: the `FRONTEND_URL` check, `cookieParser()`, CORS for `FRONTEND_URL` only with credentials, the `api/v1` prefix, the two pipes in the same order, the response interceptor, and the exception filter |
| `src/main.ts` | `NestFactory.create(AppModule)`, then `configureApp(app)`, then `app.enableShutdownHooks()` and `app.listen(...)` |

`enableShutdownHooks()` and `listen()` stay in `main.ts`, because only a real running server gets a stop signal and opens a port. A test calls `app.init()` and `app.close()` itself.

`configureApp()` must run after the app is built and before `listen()` or `init()`, because Nest reads these settings while it starts up. The order of the lines inside the function is exactly the old order in `main.ts`, so nothing changed for the real server.

Check: `npx tsc --noEmit`, `npm run build`, then `npm run start:dev`. `http://localhost:3000/api/v1` must show `{"data":"Hello World!"}`, and `http://localhost:3000/api/v1/nothing-here` must show the three-key 404.

## Step 46 — Add the Test App Helper and Update the Starter Test

**`test/support/create-test-app.ts`** has one function, `createTestApp()`. It builds the module tree from `AppModule`, calls `createNestApplication()`, calls `configureApp(app)`, then `app.init()`, and returns the app. Every e2e file that needs the app calls this one function, so no test repeats setup lines.

**`test/app.e2e-spec.ts`** was replaced. The old test asked for `GET /` and expected the plain text `Hello World!`. That only passed because the setup was missing. The two new tests:

| Test | What it proves |
|---|---|
| `GET /api/v1` gives the wrapped hello reply | The prefix and the `data` wrapper are on: the body is `{ "data": "Hello World!" }`. |
| An unknown route gives the three-key error shape | The exception filter is on: the body has exactly `status_code`, `message`, and `errors`. |

After this step, `npm run test:e2e` passed 5 tests in 2 suites.

## Step 47 — Add the Auth E2E Tests

**Rate limits in tests.** Login and register allow 5 calls per minute per address. In tests every request comes from the same address, so 6 logins in one minute would give `429` by accident. Two facts about `@nestjs/throttler` help: the counts live in the app's memory, so a new app starts at 0; and each route has its own count, because the key is built from the controller, the route method, and the address.

| Choice | Verdict |
|---|---|
| **1. A new app for every test (chosen)** | `beforeEach` calls `createTestApp()` and `afterEach` closes the app. The real throttler runs untouched, and no app code changes. It costs a few extra seconds. |
| 2. Swap or reset the throttler storage | Depends on the throttler's inner storage, which is not a clearly documented public API. |
| 3. Turn the throttler off in tests | The tests would no longer check the real app. |
| 4. Read the limits from `.env` | **Not allowed.** It weakens the real app. A wrong `.env` on a live server would turn off the login protection. |

**`test/jest-e2e.json`** gets one more key, `"testTimeout": 30000`. bcrypt with 12 rounds takes about a quarter of a second per hash, and every test builds a fresh app. The 429 test does 6 password checks, which can pass Jest's default limit of 5 seconds.

**`test/auth.e2e-spec.ts`** holds 15 tests. Each test starts with `cleanDatabase()` and a fresh app. The messages below are the Part 9 texts (with a capital letter):

| Group | Test | Expected |
|---|---|---|
| register | safe fields only | `201`. The keys are exactly `academic_year`, `bio`, `department`, `id`, `name`, `role`. No `email`, no `password_hash`. The role is `student`. |
| register | same email again | `409`, `This email is already registered` |
| register | extra `role` field | `400`, an `errors` item `{ field: "role", message: "property role should not exist" }`, and no user row is created |
| register | short password | `400`, and the `errors` list names `password` |
| register | snake_case input | `academic_year: 3` comes back as `academic_year: 3`, and the database row has `academicYear = 3` |
| login | correct login | `200`. `access_token` (path `/`) and `refresh_token` (path `/api/v1/auth`) are both HttpOnly. Neither token is in the JSON body. The body has the person's own email. |
| login | wrong password and unknown email | The same `401`, `Email or password is not correct`, and no cookies |
| login | 6 wrong logins | `401` five times, then `429` with a `Retry-After` header and the full body `{ status_code: 429, message: "Too many requests. Please try again later", errors: [] }` (the message check was added in Part 9) |
| me | with the access cookie | `200`, own data, no `password_hash` |
| me | without a cookie | `401`, `Please log in to continue` |
| refresh | valid refresh cookie | `200`, two new cookies, and the new refresh token differs from the old one |
| refresh | old token used again | `401`, `The session is not valid. Please log in again`. The newer token is refused too, and the database has no active refresh token left for that user. |
| logout | logout | `200`. Both cookies come back cleared (empty value, `Expires=Thu, 01 Jan 1970`). The refresh token is cancelled in the database, the cancelled token cannot refresh, and `/auth/me` without a cookie gives `401`. |
| suspended | `/auth/me` with a valid access cookie | `401`, `Please log in to continue` |
| suspended | login with the right password | The general `401`, and no cookies |

**Rules inside the test file:**
1. The messages and cookie names are written out in full, not imported from the code. An e2e test checks the contract with the frontend, so a changed message must make the test fail and force a decision.
2. **Tokens are never printed.** A normal check like `expect(text).not.toContain(token)` prints the token when it fails. Every check that touches a token or a `Set-Cookie` line compares to `true` or `false` instead, so a failed test shows only `true` or `false`.
3. The test database client (`createTestPrisma()`) is used only to set up a state (a suspended account) and to read rows back (active refresh tokens). All other work goes through the real routes.
4. The suspended status comes from `UserStatus.suspended` in the generated client, never typed by hand.
5. The logout test checks what a browser does. It does not claim the old access token is dead (see Known Limits in Part 7).

## Step 48 — Verify Part 8

Run from `backend/` unless noted:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Build | `npm run build` | No errors |
| Unit tests | `npm test` | 111 tests pass in 12 suites |
| E2E tests | `npm run test:e2e` | `preparing the database "studycircle_test"`, Prisma lines that name `studycircle_test`, and 20 tests pass in 3 suites (`app.e2e-spec.ts` 2, `database-rules.e2e-spec.ts` 3, `auth.e2e-spec.ts` 15) |
| Real server | `npm run start:dev`, then open `http://localhost:3000/api/v1` | `{"data":"Hello World!"}` |
| Development data | DBeaver on `studycircle`: `SELECT COUNT(*) FROM users;` | Not `0` |
| Git (repository root) | `git status --short` | No `.env`, `node_modules`, `dist`, `src/generated`, `backend/generated`, or skill folders |
| `package.json` | `git --no-pager diff package.json` | No change |

The auth test file takes about 27 seconds, because each test builds a fresh app and bcrypt is slow on purpose.

Prisma may print an "Update available 7.10.1 -> 8.0.0-rc..." box during the e2e run. Ignore it. An `rc` (release candidate) is a test version before a real release, and Prisma 8 is a major update. The project stays on `7.10.1`.

---

# Part 9 — Plain 429 Message and Capital-Letter Auth Messages (ADDED)

**What problem this solves:** every error message is shown to a student as it is, because the API shape rules say `message` is safe to show on screen. A student who logs in too many times saw `ThrottlerException: Too Many Requests`, which is a code name, not a sentence. The auth messages also started with a lowercase letter, while every other message (the filter defaults and the database messages) started with a capital letter. This part gives the student one clear, polished style in every error, before the frontend starts showing them.

> **Status (19 November 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing and `npm run build` has no errors. `npm test` passes 114 tests in 12 suites (it was 111). `npm run test:e2e` passes 20 tests in 3 suites, and the output names `studycircle_test`. `npm run start:dev` still works, and `GET http://localhost:3000/api/v1` still gives `{"data":"Hello World!"}`. The development database kept its demo data. The work was saved in two commits.

**Part 9 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.module.ts`, the throttler settings, `package.json`, or `package-lock.json`.** No new packages were installed. The 3-month plan and the schema file needed no change.

## Step 49 — Send a Plain Sentence for the 429 Reply

**Where the old message came from:**
1. The `ThrottlerGuard` counts the calls. On the 6th login in one minute, it puts the `Retry-After` header on the reply, then throws a `ThrottlerException`. That is a normal NestJS `HttpException` with status `429` and the text `ThrottlerException: Too Many Requests`.
2. The exception filter treated it like any client error and sent that text as the `message`.
3. The filter already had the right sentence in `DEFAULT_MESSAGES[429]`, but a default is used only when an error has no message. The throttler always sends one, so the default never ran.

**The options and the decision:**

| Option | Summary | Verdict |
|---|---|---|
| **1. Fix it in the exception filter (chosen)** | In case 1 of `describe()`, any `429` uses `DEFAULT_MESSAGES[429]`. | All error wording stays in one place, the filter. It is a small change, it is easy to unit test, and it also covers the later rate limits on join requests, uploads, and chat messages. |
| 2. Set `errorMessage` in the throttler settings | `@nestjs/throttler` has an `errorMessage` option, but only in the object form of `ThrottlerModule.forRoot()`, not in the array form used in `app.module.ts`. | It would change the rate limit setup just to change a sentence, and the wording would live in two places. |

The one cost of option 1: if a service ever throws its own `429` with a special message, the filter replaces it with the plain sentence. No code does that today.

**Why `Retry-After` stays:** the guard sets the header before the error reaches the filter. The filter only calls `status()` and `json()`, never a header function. A unit test proves the filter never calls `setHeader` or `removeHeader`, and the e2e test proves the real header is still there.

**The files:**

| File | Change |
|---|---|
| `src/common/filters/all-exceptions.filter.ts` | A `TOO_MANY_REQUESTS` constant and one new check in case 1: a `429` returns the plain sentence and an empty `errors` list. The old comments that used "we" and "us" were also reworded to match the project's comment rule. |
| `src/common/filters/all-exceptions.filter.spec.ts` | 3 new tests: the real `ThrottlerException` gives the plain sentence, any other `429` gives the same sentence, and the filter never touches the reply headers. The 9 old tests are unchanged. |
| `test/auth.e2e-spec.ts` | The 429 test now checks the full body, `{ status_code: 429, message: "Too many requests. Please try again later", errors: [] }`, next to the `Retry-After` check. |

After this step, `npm test` passed 114 tests in 12 suites.

## Step 50 — Start the Auth Messages With a Capital Letter

The API shape rules (Section 3) write every message with a capital first letter, and so does the exception filter. The auth messages were the only ones in lowercase. The frontend is not built yet, so this was the cheapest moment to change them.

| Old | New | Where it is written |
|---|---|---|
| `email or password is not correct` | `Email or password is not correct` | `INVALID_CREDENTIALS_MESSAGE` in `auth.service.ts` |
| `the session is not valid. please log in again` | `The session is not valid. Please log in again` | `INVALID_SESSION_MESSAGE` in `auth.service.ts` |
| `this email is already registered` | `This email is already registered` | the new `EMAIL_TAKEN_MESSAGE` in `auth.service.ts` (it was written out before) |
| `please log in to continue` | `Please log in to continue` | `UNAUTHENTICATED_MESSAGE` in `jwt-auth.guard.ts` |

**Other changes in the same step:**
1. `auth.controller.ts`: `me()` now imports `UNAUTHENTICATED_MESSAGE` from the guard, instead of typing the same text a second time. One old comment (the throttler module was "a later step") was also fixed.
2. `auth.controller.spec.ts`: the fake errors now use the real message constants instead of written-out text.
3. `auth.service.spec.ts` and `jwt-auth.guard.spec.ts` needed no change, because they already import the constants.
4. `test/auth.e2e-spec.ts`: the message constants at the top now hold the new texts, and the 409 test uses `EMAIL_TAKEN_MESSAGE`. The e2e tests still write each message out in full, on purpose.

**What did not change:** the field messages inside the `errors` list, like `property role should not exist`. class-validator writes them, and they start with the field name in snake_case (API shape, Section 3, rule 4).

The unit count stays at 114 in 12 suites. The e2e count stays at 20 in 3 suites.

**Verify Part 9.** Run from `backend/` unless noted:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Build | `npm run build` | No errors |
| Unit tests | `npm test` | 114 tests pass in 12 suites |
| E2E tests | `npm run test:e2e` | 20 tests pass in 3 suites, and the output names `studycircle_test` |
| Real server | `npm run start:dev`, then open `http://localhost:3000/api/v1` | `{"data":"Hello World!"}` |
| Rate limit (Postman, optional) | 6 wrong logins in one minute | `401` five times, then `429` with `"message": "Too many requests. Please try again later"` and a `Retry-After` header |
| Development data | DBeaver on `studycircle`: `SELECT COUNT(*) FROM users;` | Not `0` |
| `package.json` | `git --no-pager diff package.json` | No change |

---

# Part 10 — Profile Routes (ADDED)

**What problem this solves:** step 2 of the main journey is "the student fills a short profile". When a student asks to join a group, the leader needs to see who is asking: a name, a department, a year, a short bio, and the subjects the student cares about. Without a profile, a leader would approve strangers blindly, and the platform would fall back to the "messy social media group" problem. This part lets each student build and edit their own profile, and lets other logged-in students see a safe public version of it, with no email and nothing that reveals a hidden account.

> **Status (20 November 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing and `npm run build` has no errors. `npm test` passes 163 tests in 16 suites (it was 114 in 12). `npm run test:e2e` passes 44 tests in 4 suites (it was 20 in 3), and the output names `studycircle_test`. `npm run start:dev` still works, the five new routes appear in the start-up log, and `GET http://localhost:3000/api/v1` still gives `{"data":"Hello World!"}`. A Postman round of 10 screenshots (tests 20 to 29) passed, and the two seed students used in it were put back and checked in DBeaver. `git diff -- package.json` printed nothing. The development database kept its demo data.

> **Update (21 November 2026):** Step 57 is written, committed, and checked. `npm test` now passes 165 tests in 17 suites. `npm run test:e2e` still passes 44 tests in 4 suites.

**Part 10 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.module.ts`, `app.setup.ts`, `package.json`, or `package-lock.json`.** No new packages were installed. Email change and password change are **not** part of this part. They belong in the auth module later, because they touch login details and tokens.

## Step 51 — The Profile Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Who may see a public profile? | Any logged-in user | Groups do not exist yet. A "share a group" rule would also block a leader from seeing a student who is only asking to join. |
| 2 | Which fields does the public profile show? | `id`, `name`, `department`, `academic_year`, `bio`, `subjects` (active subjects only, each as `id` and `name`). **No email and no role.** | Email is never shown to others. Hiding the role stops a stranger from finding the admin account. |
| 3 | How are subjects of interest changed? | `POST /users/me/subjects` adds one, `DELETE /users/me/subjects/:subjectId` removes one. At most **10** subjects. | Each error is clear (404, 409), and it fits the composite primary key of `user_subjects`. |
| 4a | Year range | `academic_year` is a whole number from **1 to 6** in both the register form and the profile edit | It matches the register form, and some programmes last longer than 4 years. |
| 4b | Clearing fields | `null` clears `department`, `bio`, and `academic_year`. `name` can never be null or empty. An empty body `{}` gives `400`. | Every account needs a name. An empty change is most likely a form mistake. |
| 4c | Empty text | `""` or only spaces becomes `null` for `department` and `bio`, in both DTOs | An HTML form sends `""` for an empty box. One meaning ("no value") is saved in the database. |
| 5 | Email and password change | Not in this part. Later, in the auth module, with the current password and all refresh tokens cancelled. | They are login details, not profile details. |

**The academic year.** The code allows 1 to 6, and `studycircle_database_schema_mvp.md` says the same. The column is a `smallint`.

## Step 52 — Shared Rules for Both Forms

The register form and the profile edit form must never disagree, so their rules live in one place.

| File | What it holds |
|---|---|
| `src/users/users.constants.ts` (NEW) | `USER_NAME_MAX_LENGTH` (100), `USER_DEPARTMENT_MAX_LENGTH` (100), `USER_BIO_MAX_LENGTH` (500), `ACADEMIC_YEAR_MIN` (1), `ACADEMIC_YEAR_MAX` (6), `MAX_SUBJECTS_PER_USER` (10), and the six profile messages |
| `src/common/utils/text-transforms.ts` (NEW, + spec) | `trimText` (removes outer spaces, for required text like a name) and `trimToNull` (removes outer spaces and turns empty text into `null`, for optional text) |
| `src/common/constants/database-limits.ts` (NEW) | `MAX_INT_ID` (2,147,483,647), the largest value of a PostgreSQL `integer` column. It is exported from the constants barrel, because groups and sessions will need it too. |
| `src/auth/dto/register.dto.ts` (CHANGED) | It now imports the shared numbers and `trimText`, uses `trimToNull` for `department`, and allows `null` for `department` and `academicYear`. The limits did not change. |
| `src/users/users.service.ts` (CHANGED) | `CreateStudentInput` now allows `null` for `department` and `academicYear`. |

**The profile messages** (each is a plain sentence with a capital letter, written once, in `users.constants.ts`):

| Constant | Text | Status |
|---|---|---|
| `NOTHING_TO_UPDATE_MESSAGE` | `Send at least one field to change` | `400` |
| `PROFILE_NOT_FOUND_MESSAGE` | `This profile does not exist` | `404` |
| `SUBJECT_NOT_FOUND_MESSAGE` | `This subject does not exist` | `404` |
| `SUBJECT_ALREADY_ADDED_MESSAGE` | `This subject is already in your list` | `409` |
| `SUBJECT_NOT_IN_LIST_MESSAGE` | `This subject is not in your list` | `404` |
| `SUBJECT_LIMIT_MESSAGE` | `You can add up to 10 subjects` (built from the limit) | `409` |

`PROFILE_NOT_FOUND_MESSAGE` was first written as `Not found`. It was changed, because the exception filter already uses `Not found` for `P2025`, and the same text must not be written in two code files.

## Step 53 — The DTOs and the Safe Id Pipe

| File | What it does |
|---|---|
| `src/users/dto/update-profile.dto.ts` (NEW) | The `PATCH /users/me` body. It lists **only** `name`, `department`, `academicYear`, and `bio`, all optional. It does **not** list `email`, `role`, `status`, `password`, or `id`, so the validation pipe refuses them with `400`. This is the first separate update DTO. |
| `src/users/dto/add-subject.dto.ts` (NEW) | The `POST /users/me/subjects` body: `subjectId`, a whole number from 1 to `MAX_INT_ID`. The client sends `subject_id`. A text like `"5"` is refused. |
| `src/common/pipes/parse-id.pipe.ts` (NEW, + spec) | Turns an id from the address into a safe number. Anything that can never be a row id gives `404` with the message the route chooses. |
| `src/users/dto/users-dto.spec.ts` (NEW) | Unit tests for both DTOs. One test runs the real validation pipe and proves `property role should not exist`. |

**The `@IsOptional()` trap.** `@IsOptional()` skips every check when a value is `undefined` **or `null`**. On `name` that would let `name: null` through, and the database would refuse it with a `500`. So `name` uses `@ValidateIf((body) => body.name !== undefined)` instead: a missing name is fine, but a sent name (even `null`) must pass `@IsString()`, `@IsNotEmpty()`, and `@MaxLength()`.

**Why a custom id pipe and not `ParseIntPipe`.** Nest's `ParseIntPipe` answers a bad id with a `400` in its own wording, and it lets a number like `99999999999` through. That number is bigger than the `integer` column, so Prisma throws and the reply is a `500`. `ParseIdPipe` gives a clean `404` instead, with a message from the route, for example `@Param('id', new ParseIdPipe(PROFILE_NOT_FOUND_MESSAGE)) id: number`.

**The pipe order trap (found by the e2e tests).** Global pipes run **before** a pipe written on one parameter. The global validation pipe has `transform: true`, so for a parameter declared as `number`, it already turns the text `"12"` into the number `12` (and `"abc"` into `NaN`). The first version of `ParseIdPipe` accepted only text, so it refused every real id with `404`. The unit tests did not catch it, because they called the pipe directly with text. The fix: the pipe accepts both text (strict digits only) and a number (a whole number from 1 to `MAX_INT_ID`). Some odd spellings like `007` or `1e3` now count as ids 7 and 1000, which is harmless. Two unit tests now copy the real situation. Docs: https://docs.nestjs.com/pipes#global-scoped-pipes

## Step 54 — The Users Service and the Response Shapes

`src/users/users.service.ts` keeps its old methods and adds the profile logic.

**Select lists and reply shapes:**

| Name | Fields |
|---|---|
| `SUBJECT_SUMMARY_SELECT` | `id`, `name` |
| `PUBLIC_PROFILE_SELECT` | `id`, `name`, `department`, `academicYear`, `bio`, and `userSubjects` (only subjects with `isActive: true`, sorted by name) |
| `OWN_PROFILE_SELECT` | The public list plus `email` and `role` |
| `PublicProfile` and `OwnProfile` | The reply shapes. Two small mapping functions write every field by hand and flatten the link rows into `subjects: [{ id, name }]`, so no database detail reaches a reply. |

**The new methods:**

| Method | What it does |
|---|---|
| `getOwnProfile(userId)` | Reads a live account (`deletedAt: null`) with the own shape. Returns `null` when the account is gone, and the controller answers `401`. |
| `getPublicProfile(id)` | Reads only a live **and** active account (`status: active`). An unknown, suspended, or deleted account gives the same `404`, `This profile does not exist`. |
| `updateOwnProfile(userId, dto)` | Copies the four allowed fields one by one (the DTO is never spread into the query). An empty change gives `400`. The update finds the row by id and `deletedAt: null`. A row deleted a moment ago gives `P2025`, which the filter turns into `404`. |
| `addSubject(userId, subjectId)` | One interactive transaction at the **Serializable** level: the subject must exist and be active (`404`), must not be in the list yet (`409`), and the list must have fewer than 10 active subjects (`409`). Then the link row is saved. A duplicate that slips through at the same moment gives `P2002`, which the service turns into the same exact `409`. |
| `removeSubject(userId, subjectId)` | `deleteMany` with the user id in the condition, so a person can only remove their own row. Zero deleted rows give `404`, `This subject is not in your list`. |

**Why the own profile returns `null` instead of throwing `401`:** the `401` message lives in `jwt-auth.guard.ts`, and the guard already imports the users service. If the service imported the guard's file, each file would wait for the other at load time. So the controller throws the `401`, the same way `/auth/me` does.

**Why Serializable:** it makes PostgreSQL act as if two transactions ran one after the other, so two quick clicks cannot push the list past 10. If two transactions collide, Prisma gives `P2034`, and the filter answers `409`, `The server was busy. Please try again`. Docs: https://www.prisma.io/docs/orm/prisma-client/queries/transactions#interactive-transactions

**Hidden subjects** (`is_active = false`) never show on any profile and do not count toward the limit of 10. Removing a hidden subject's row still works.

## Step 55 — The Users Controller and the Routes

`src/users/users.controller.ts` (NEW, + spec) is thin: it reads the input, calls the service, and returns the result. `src/users/users.module.ts` now lists it under `controllers`.

**The routes** (all start with `/api/v1`, all need a login, none has `@Public()`):

| Route | Body or address | Success reply | Errors |
|---|---|---|---|
| `GET /users/me/profile` | — | `200`, own profile with own `email`, `role`, and `subjects` | `401` |
| `PATCH /users/me` | `name`, `department`, `academic_year`, `bio` (all optional) | `200`, the new own profile | `400` (bad value, extra field, empty body), `401` |
| `GET /users/:id/profile` | id in the address | `200`, public profile (no email, no role) | `401`, `404` (unknown, suspended, deleted, or a bad id) |
| `POST /users/me/subjects` | `subject_id` | `201`, the added subject `{ id, name }` | `400`, `401`, `404` (unknown or inactive subject), `409` (already added, or the list is full) |
| `DELETE /users/me/subjects/:subjectId` | subject id in the address | `200`, `{ "data": null }` | `401`, `404` (not in the list, or a bad id) |

**Safety rules in the controller:**
1. Every route that changes data has `me` in the address and no user id. The user id always comes from `@CurrentUser()`, so nobody can edit another person's profile.
2. The `me` routes are declared **before** `:id/profile`, so the word `me` is never read as an id. Even if it were, `ParseIdPipe` would give `404`.
3. `@Param()` reads one route parameter by name. The rule "always take the whole object" is about the body and the query, not route parameters.

## Step 56 — Tests and Verify Part 10

**Unit tests** (`npm test`): 163 tests in 16 suites.

| File | Tests |
|---|---|
| `src/common/utils/text-transforms.spec.ts` (NEW) | 8 |
| `src/common/pipes/parse-id.pipe.spec.ts` (NEW) | 6 |
| `src/users/dto/users-dto.spec.ts` (NEW) | 14 |
| `src/users/users.service.spec.ts` (CHANGED) | 25 (10 old, 15 new) |
| `src/users/users.controller.spec.ts` (NEW) | 6 |

**E2E tests** (`npm run test:e2e`): 44 tests in 4 suites (`app` 2, `database-rules` 3, `auth` 15, `users` 24).

`test/support/login-helper.ts` (NEW) registers and logs in an account through the real routes and gives back the user id and a ready `Cookie` value. It never prints a token. `test/users.e2e-spec.ts` (NEW) holds 24 tests. Subjects are created in each test through the test Prisma client, because `cleanDatabase()` empties the `subjects` table too.

| Group | What is proved |
|---|---|
| Login is required | All five routes give `401`, `Please log in to continue`, without a cookie |
| Own profile | `200`, exactly the 8 own keys, own email |
| Edit | The row really changes, `academic_year` goes in as snake_case and reaches the code as `academicYear`, `null` and `""` clear fields, `role`, `email`, and `status` are refused with nothing saved, a bad year or a long bio names the field, a `null` name is refused, an empty body gives the plain sentence, and an `id` in the body is refused while one person's change never touches another person's row |
| Public profile | Exactly the 6 safe keys, no email anywhere, hidden subjects left out, and the same `404` for a suspended account, a deleted account, an unknown id, a word, and a huge number |
| Subjects | Add (`201`), add twice (`409`), unknown (`404`), inactive (`404`, no row made), the 11th subject (`409`, list stays at 10), remove (`200`, `{ "data": null }`), not in the list or a word (`404`), a subject hidden later disappears from the own profile, and one person cannot remove another person's subject |
| Register | An empty `department` is saved as `null` (decision 4c) |

**A lesson from the e2e run:** in the first run, three tests passed for the wrong reason. They expected `404`, and the broken id pipe gave `404` to everything. Only the two tests that needed a valid id showed the bug. A test that expects an error can hide a bug, so every error case should have a matching success case.

**Verify.** Run from `backend/` unless noted:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Build | `npm run build` | No errors |
| Unit tests | `npm test` | 163 tests pass in 16 suites (165 in 17 after Step 57) |
| E2E tests | `npm run test:e2e` | 44 tests pass in 4 suites, and the output names `studycircle_test` |
| Real server | `npm run start:dev` | The five `Mapped {/api/v1/users/...}` lines appear, and `http://localhost:3000/api/v1` gives `{"data":"Hello World!"}` |
| Postman | Tests 20 to 29 in `postman_manual_api_tests_1_to_100.md` | All pass. The screenshots are saved in `screenshots/postman_manual_api_testing/` |
| Development data | DBeaver on `studycircle`: `SELECT COUNT(*) FROM users;` | Not `0` |
| `package.json` | `git --no-pager diff package.json` | No change |

## Step 57 — Use the Shared Login Message in @CurrentUser()

**What problem this solves:** the "please log in" reply must look the same everywhere. If a future route forgets its guard, the student still gets the same clean, capital-letter sentence as on every other route, and the code keeps only one copy of the text.

**The problem.** `current-user.decorator.ts` threw its own text, `please log in to continue`, when no person was on the request. The guard uses `UNAUTHENTICATED_MESSAGE` (`Please log in to continue`). So the code had two copies of the same message, and one copy broke the capital-letter rule from Part 9. The fallback fires only when a route misses its guard, so no user saw it.

**The files:**

| File | Change |
|---|---|
| `src/auth/decorators/current-user.decorator.ts` (CHANGED) | Imports `UNAUTHENTICATED_MESSAGE` from the guard and throws it. The inner function is now a named export, `currentUserFactory`, and `CurrentUser` is built from it with `createParamDecorator(currentUserFactory)`. |
| `src/auth/guards/jwt-auth.guard.ts` (CHANGED) | `import { AuthUser }` became `import type { AuthUser }`. Nothing else changed. |
| `src/auth/decorators/current-user.decorator.spec.ts` (NEW) | 2 tests: the function gives back the person that the guard put on the request, and with no person it throws an `UnauthorizedException` with status `401` and exactly `UNAUTHENTICATED_MESSAGE`. |

**Why `currentUserFactory` is exported:** a finished decorator made by `createParamDecorator` cannot be called like a normal function in a test. Exporting the inner function lets a unit test call it with a small fake context. Docs: https://docs.nestjs.com/custom-decorators

**Why `import type` in the guard:** the decorator now imports a value from the guard, and the guard imports `AuthUser` from the decorator. Two files that import each other can load in a loop, and then one value can be `undefined` at start-up. `AuthUser` is only a type, and TypeScript drops type-only imports from the built code, so the loop never happens at run time. `import type` writes that promise into the code, so a later edit cannot break it by accident. Docs: https://www.typescriptlang.org/docs/handbook/modules/reference.html#type-only-imports-and-exports

**The optional cleanup that was dropped.** `test/auth.e2e-spec.ts` could have used `test/support/login-helper.ts`. It was checked and not done:
1. The helper gives back only the user id and the access cookie. Most auth tests also need the refresh cookie, the full `Set-Cookie` lines (to check `HttpOnly` and `Path`), and the raw reply.
2. Only 2 of the 15 auth tests could use it. The other tests still need `findCookieLine`, `cookieValue`, `hasCookieSetting`, and `loginStudent`, so nothing would be deleted, and the file would mix two login styles.
3. The auth tests check the login route itself, so their own detailed login code is on purpose.

**Verify Step 57.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Lint | `npm run lint` | 0 errors. At that time it also showed 19 older `unbound-method` warnings in `jwt-auth.guard.spec.ts` and `roles.guard.spec.ts`. Step 60 removed them, so it now shows 0 warnings. |
| Unit tests | `npm test` | 165 tests pass in 17 suites (it was 163 in 16) |
| E2E tests | `npm run test:e2e` | 44 tests pass in 4 suites (no change), and the output names `studycircle_test` |

**About the 19 lint warnings:** those tests pass a method like `DemoController.prototype.closed` to a fake context, only so the guard can read the `@Public()` or `@Roles()` mark on it. The method is never called, so the "may lose `this`" risk cannot happen there. They were cleaned up on 22 November 2026 in Step 60.

## Known Limits of the Profile Routes

| Limit | Plain-English explanation |
|---|---|
| Any logged-in user can read any active student's public profile | Ids are numbers, so profiles can be read one by one. The public view holds only safe fields, so this is accepted for now. When groups exist, the rule could become "share a group, or have a pending request to my group". |
| Odd id spellings count as ids | After the global pipe, `007` becomes 7 and `1e3` becomes 1000. Every bad case still gives `404`, never a `500`. |

---

# Part 11 — Subject and Level Lists (ADDED)

**What problem this solves:** a student who creates a group must pick a subject and a level, and a student who edits a profile must pick subjects of interest. Both forms need dropdowns filled with the real lists. Without these routes, the frontend would have to type the lists by hand, and a subject the admin hides would still be offered. These two routes give the frontend the live lists, so every choice a student makes is a real, active one.

> **Status (21 November 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 errors (the 19 old `unbound-method` warnings were still there, and none was in a `lookups` file. Step 60 removed them later). `npm test` passes 171 tests in 19 suites (it was 165 in 17). `npm run test:e2e` passes 48 tests in 5 suites (it was 44 in 4), and the output names `studycircle_test`.

**Part 11 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.setup.ts`, `package.json`, or `package-lock.json`.** No new packages were installed. Only `app.module.ts` changed, to list the new module.

## Step 58 — Add the Subject and Level Routes

A **lookup** is a short, fixed list of choices that the app reads from but that students never create. StudyCircle has two: subjects and levels. Only the admin adds, edits, or hides them (week 9).

**The decisions:**

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Where does the code live? | A new module, `src/lookups/` | Groups and profiles both use the lists, so they belong to neither. The seed already uses the same name (`seed-lookups.ts`). |
| 2 | Who may read the lists? | Logged-in users only. There is no `@Public()`. | The register form does not need them. Every route is locked by default. |
| 3 | Which rows are sent? | Only rows with `is_active = true` | A hidden subject or level must act as if it does not exist, the same rule as on profiles. |
| 4 | Which fields are sent? | Subjects: `id`, `name`, `category`, `course_code`. Levels: `id`, `name`, `description`. | A dropdown needs nothing else. `is_active`, `sort_order`, and the dates stay on the server. |
| 5 | In which order? | Subjects by `name` (a to z). Levels by `sort_order`, then `id`. | The dropdown looks the same every time. The admin chooses the level order (beginner, intermediate, advanced). |
| 6 | Paging? | None. The reply is `{ "data": [...] }`, with no `meta` block. | The lists are small (12 subjects and 3 levels in the seed). |

**The files:**

| File | What it does |
|---|---|
| `src/lookups/lookups.service.ts` (NEW, + spec) | `SUBJECT_OPTION_SELECT` and `LEVEL_OPTION_SELECT` list the safe fields. `listActiveSubjects()` and `listActiveLevels()` read the active rows in the fixed order. It only reads. |
| `src/lookups/lookups.controller.ts` (NEW, + spec) | `@Controller()` with no name, so the routes sit right after `/api/v1`. Two thin `GET` routes that call the service. |
| `src/lookups/lookups.module.ts` (NEW) | Lists the controller and the service. It does not import `PrismaModule`, because that module is global. |
| `src/app.module.ts` (CHANGED) | Imports `LookupsModule`. |
| `test/lookups.e2e-spec.ts` (NEW) | 4 e2e tests (below). |

**The routes** (both start with `/api/v1`, both need a login):

| Route | Success reply | Errors |
|---|---|---|
| `GET /subjects` | `200`, `{ "data": [{ "id", "name", "category", "course_code" }, ...] }`, active subjects only, sorted by name | `401` without a login |
| `GET /levels` | `200`, `{ "data": [{ "id", "name", "description" }, ...] }`, active levels only, in sort order | `401` without a login |

An empty list gives `200` with `{ "data": [] }`, never an error, so the frontend can show an empty state.

**The tests:**

| File | Tests | What is proved |
|---|---|---|
| `src/lookups/lookups.service.spec.ts` (NEW) | 4 | Each method sends exactly the right query (active only, the right order, the safe select list) and gives back the rows unchanged. Two tests check that each select list holds only the dropdown fields, so a field added later forces a decision. |
| `src/lookups/lookups.controller.spec.ts` (NEW) | 2 | Each route gives back the service result unchanged. |
| `test/lookups.e2e-spec.ts` (NEW) | 4 | Both routes give `401` without a cookie. Subjects and levels come back active only, in the right order, with exactly the expected snake_case keys (the rows are created out of order on purpose, and a hidden row sits between them). With no rows, both give `{ "data": [] }`. |

The unit tests use small hand-written fakes instead of `jest.fn()`. Each fake saves the arguments of every call, so a test can check the exact query.

**Verify Step 58.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Lint | `npm run lint` | 0 warnings and 0 errors (since Step 60) |
| Unit tests | `npm test` | 171 tests pass in 19 suites |
| E2E tests | `npm run test:e2e` | 48 tests pass in 5 suites, and the output names `studycircle_test` |
| Postman (optional) | Log in, then `GET http://localhost:3000/api/v1/subjects` and `GET http://localhost:3000/api/v1/levels` | `200`. With the seed data: 12 subjects sorted by name and 3 levels (Beginner, Intermediate, Advanced). |

## Known Limits of the Subject and Level Lists

| Limit | Plain-English explanation |
|---|---|
| The lists have no paging | Every active row is sent at once. That is fine for a few dozen subjects. If the admin ever adds hundreds, add paging or a search box later. |
| Admin changes live in another file | Adding, editing, and hiding subjects and levels is done through the admin routes (Part 24, in `nestjs_setup_5_admin.md`). |

---

## Final Folder Structure (After Authentication) (ADDED)

This shows only what is **new or changed** after Part 7. Everything else stays as in the trees above.

```text
studycircle-peer_study_group_finder/
├── screenshots/
│   └── postman_manual_api_testing/   (19 screenshots, tests 01 to 19)
└── backend/
    ├── .env.example                  (CHANGED: JWT_ACCESS_SECRET and FRONTEND_URL added)
    ├── package.json                  (CHANGED: @nestjs/jwt, @nestjs/throttler, cookie-parser, @types/cookie-parser)
    └── src/
        ├── app.controller.ts         (CHANGED: @Public() on the starter route)
        ├── app.module.ts             (CHANGED: ThrottlerModule)
        ├── main.ts                   (CHANGED: cookie-parser, CORS for FRONTEND_URL only)
        ├── users/
        │   ├── users.module.ts       (CHANGED: provides and exports UsersService)
        │   ├── users.service.ts
        │   └── users.service.spec.ts
        └── auth/
            ├── auth.constants.ts
            ├── auth.module.ts        (CHANGED: JwtModule, UsersModule, three global guards)
            ├── auth.controller.ts
            ├── auth.controller.spec.ts
            ├── auth.service.ts
            ├── auth.service.spec.ts
            ├── auth-cookies.ts
            ├── auth-cookies.spec.ts
            ├── token.service.ts
            ├── token.service.spec.ts
            ├── dto/
            │   ├── register.dto.ts
            │   └── login.dto.ts
            ├── decorators/           (three files: public, roles, current-user)
            └── guards/
                ├── jwt-auth.guard.ts
                ├── jwt-auth.guard.spec.ts
                ├── roles.guard.ts
                └── roles.guard.spec.ts
```

## Final Folder Structure (After Shared Setup and Auth E2E Tests) (ADDED)

This shows only what is **new or changed** after Part 8. Everything else stays as in the trees above. `package.json` did not change.

```text
backend/
├── .gitignore                        (CHANGED: one anchored, commented set of rules for the skill folders)
├── generated/                        (REMOVED: an old, unused copy of the Prisma client. It was never tracked.)
├── src/
│   ├── app.setup.ts                  (NEW: configureApp(), the shared setup for main.ts and the e2e tests)
│   └── main.ts                       (CHANGED: calls configureApp(), then shutdown hooks and listen)
└── test/
    ├── app.e2e-spec.ts               (CHANGED: checks GET /api/v1 and the three-key 404)
    ├── auth.e2e-spec.ts              (NEW: 15 tests for the auth routes)
    ├── jest-e2e.json                 (CHANGED: testTimeout 30000)
    └── support/
        └── create-test-app.ts        (NEW: builds the test app with configureApp())
```

## Final Folder Structure (After Plain Messages) (ADDED)

This shows only what is **changed** after Part 9. No file was added or removed. `package.json` did not change.

```text
backend/
├── src/
│   ├── auth/
│   │   ├── auth.controller.ts        (CHANGED: me() reuses the guard's message)
│   │   ├── auth.controller.spec.ts   (CHANGED: uses the real message constants)
│   │   ├── auth.service.ts           (CHANGED: capital-letter messages, new EMAIL_TAKEN_MESSAGE)
│   │   └── guards/
│   │       └── jwt-auth.guard.ts     (CHANGED: capital-letter message)
│   └── common/
│       └── filters/
│           ├── all-exceptions.filter.ts       (CHANGED: every 429 gets the plain sentence)
│           └── all-exceptions.filter.spec.ts  (CHANGED: 3 new tests)
└── test/
    └── auth.e2e-spec.ts              (CHANGED: new message texts, full 429 body check)
```

## Final Folder Structure (After Profile Routes) (ADDED)

This shows only what is **new or changed** after Part 10, including Step 57. Everything else stays as in the trees above. `package.json` did not change.

```text
studycircle-peer_study_group_finder/
├── screenshots/
│   └── postman_manual_api_testing/   (CHANGED: 10 new screenshots, tests 20 to 29)
└── backend/
    ├── src/
    │   ├── auth/
    │   │   ├── decorators/
    │   │   │   ├── current-user.decorator.ts       (CHANGED in Step 57: shared message, exported currentUserFactory)
    │   │   │   └── current-user.decorator.spec.ts  (NEW in Step 57: 2 tests)
    │   │   ├── dto/
    │   │   │   └── register.dto.ts           (CHANGED: shared limits and helpers, empty department becomes null)
    │   │   └── guards/
    │   │       └── jwt-auth.guard.ts         (CHANGED in Step 57: type-only import of AuthUser)
    │   ├── common/
    │   │   ├── constants/
    │   │   │   ├── database-limits.ts        (NEW: MAX_INT_ID)
    │   │   │   └── index.ts                  (CHANGED: exports database-limits)
    │   │   ├── pipes/
    │   │   │   ├── parse-id.pipe.ts          (NEW: safe id from the address, or 404)
    │   │   │   └── parse-id.pipe.spec.ts     (NEW: 6 tests)
    │   │   └── utils/
    │   │       ├── text-transforms.ts        (NEW: trimText and trimToNull)
    │   │       └── text-transforms.spec.ts   (NEW: 8 tests)
    │   └── users/
    │       ├── dto/
    │       │   ├── add-subject.dto.ts        (NEW)
    │       │   ├── update-profile.dto.ts     (NEW)
    │       │   └── users-dto.spec.ts         (NEW: 14 tests)
    │       ├── users.constants.ts            (NEW: field limits, subject limit, profile messages)
    │       ├── users.controller.ts           (NEW: five profile routes)
    │       ├── users.controller.spec.ts      (NEW: 6 tests)
    │       ├── users.module.ts               (CHANGED: lists UsersController)
    │       ├── users.service.ts              (CHANGED: profile selects, reply shapes, five new methods)
    │       └── users.service.spec.ts         (CHANGED: 15 new tests)
    └── test/
        ├── users.e2e-spec.ts                 (NEW: 24 tests for the profile routes)
        └── support/
            └── login-helper.ts               (NEW: registers and logs in, gives the id and the cookie)
```

## Final Folder Structure (After Subject and Level Lists) (ADDED)

This shows only what is **new or changed** after Part 11. Everything else stays as in the trees above. `package.json` did not change.

```text
backend/
├── src/
│   ├── app.module.ts                     (CHANGED: imports LookupsModule)
│   └── lookups/
│       ├── lookups.module.ts             (NEW: lists the controller and the service)
│       ├── lookups.service.ts            (NEW: safe select lists, listActiveSubjects, listActiveLevels)
│       ├── lookups.service.spec.ts       (NEW: 4 tests)
│       ├── lookups.controller.ts         (NEW: GET /subjects and GET /levels)
│       └── lookups.controller.spec.ts    (NEW: 2 tests)
└── test/
    └── lookups.e2e-spec.ts               (NEW: 4 tests for the two list routes)
```

## Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| The app refuses to start and mentions `JWT_ACCESS_SECRET` | The variable is missing from `backend/.env`, or it is shorter than 32 characters. | Add a secret of at least 32 characters (Step 36). Never put it in `.env.example` or Git. |
| The app refuses to start and mentions `FRONTEND_URL` | The variable is missing from `backend/.env`. | Add it, for example `http://localhost:3001`. |
| `GET /api/v1/auth/me` gives `401` right after a login in Postman | The access cookie lives only 15 minutes, or Postman did not keep the cookie. | Log in again, then call `me` in the same Postman window. |
| The first register gives `409` | The test account already exists. | Continue from the duplicate test, or delete the row in DBeaver (Step 43). |
| A login or register call gives `429` | The limit is 5 calls per minute per address. | Wait 60 seconds. The reply has a `Retry-After` header with the wait time. |
| Refresh gives `401` after a put-back of an old cookie | A refresh token works once. Using a used or cancelled token cancels every refresh token of that user. | This is the rule working. Log in again. |
| A suspended person still seems logged in | The frontend shows old data. The server refuses every request at once. | Check the server reply. It must be `401`. |
| Postman shows an orange or purple "Fix 401" or "Add tests" bar | A Postman helper, not part of the project. | Click **Decline**. Do not "fix auth". Close the bar before a screenshot. |
| The browser does not send the cookie to the API | CORS is not set for credentials, or the frontend address does not match `FRONTEND_URL`, or the frontend is on a different site. | Check `FRONTEND_URL`, use `withCredentials` in Axios, and read the deployment notes in Part 7. |
| `@nestjs/throttler` does not work with Nest 12 | An old version is installed. | Use `6.6.0` or newer (`^6.7.1` was used). |
| A `429` reply shows `ThrottlerException` again | The 429 check in `all-exceptions.filter.ts` was removed, or the app was started without `configureApp()`. | Put the check back (Part 9, Step 49) and run `npm test`. The filter unit tests and the e2e 429 test catch this. |
| An e2e test fails on a `message` right after a wording change | The e2e tests write every message out in full, on purpose. | If the change was deliberate, update the constant at the top of `test/auth.e2e-spec.ts` in the same commit. If not, fix the code. |
| An e2e test gets `404` on every `/api/v1` route, or replies have no `data` wrapper | The test built its app without `configureApp()`. | Build the app with `createTestApp()` from `test/support/create-test-app.ts` (Step 46). |
| An e2e test gets `401` on `/auth/me` right after a login | The test did not send the cookie back, or the app was built without the cookie reader. | Send the cookie in a `Cookie` header, and build the app with `createTestApp()`. |
| An e2e test gets `429` by accident | One test calls login or register more than 5 times, or one app is shared by many tests. | Build a fresh app in `beforeEach` (Step 47). Never raise or turn off a rate limit for tests. |
| `Exceeded timeout of 5000 ms` in an e2e test | bcrypt is slow on purpose, and every test builds a fresh app. | Keep `"testTimeout": 30000` in `jest-e2e.json`. |
| The app refuses to start inside the e2e tests and mentions `FRONTEND_URL` | `configureApp()` checks it for tests too, and it is missing from `backend/.env`. | Add `FRONTEND_URL` to `backend/.env`. Do not remove the check. |
| `.agents`, `.claude`, `.windsurf`, or `skills-lock.json` shows up in `git status` | The ignore rules in `backend/.gitignore` are missing. | Add them back (Step 44), then run `git check-ignore -v .agents .claude .windsurf skills-lock.json` from `backend/`. |
| A `backend/generated/` folder comes back | An old Prisma setting with a different `output` was used. | Check that `schema.prisma` has `output = "../src/generated/prisma"`. The folder is ignored. Delete it (Step 44). |
| `git check-ignore -v coverage` prints nothing, but the root `.gitignore` has `coverage/` | A rule with a trailing `/` matches only a folder, and the folder does not exist yet. | Ask with a trailing slash: `git check-ignore -v coverage/`. |
| A route with an id in the address gives `404` for every id, even a real one | A pipe on the parameter expects text, but the global validation pipe (`transform: true`) has already turned the text into a number. | Accept a number in the parameter pipe too, like `ParseIdPipe` (Part 10, Step 53). Test it with a real id in an e2e test, not only with text in a unit test. |
| `GET /users/12/profile` gives `500` for a very large id | The id went past the `integer` column limit and reached Prisma. | Use `ParseIdPipe` on every id in the address. It gives `404` above `MAX_INT_ID`. |
| `PATCH /users/me` gives `500` when `name` is `null` | `@IsOptional()` treats `null` as missing and skips every check. | Keep `@ValidateIf((body) => body.name !== undefined)` on `name` (Part 10, Step 53). |
| `PATCH /users/me` with `{}` gives `400`, `Send at least one field to change` | An empty change is refused on purpose. | Send at least one of `name`, `department`, `academic_year`, `bio`. |
| `POST /users/me/subjects` gives `404` for a subject that is in the database | The subject is hidden (`is_active = false`). A hidden subject acts as if it does not exist. | Pick an active subject, or have the admin show the subject again. |
| `POST /users/me/subjects` gives `409`, `You can add up to 10 subjects` | The list already holds 10 active subjects. | Remove one first. |
| `POST /users/me/subjects` gives `400` with `subject_id must be an integer number` | The id was sent as text, like `"5"`. | Send a JSON number: `{ "subject_id": 5 }`. |
| A public profile gives `404` for a student who exists | The account is suspended or deleted. This is on purpose, and the reply is the same as for an unknown id. | Check `status` and `deleted_at` in DBeaver. Restore the account if it was suspended for a test. |
| An e2e test that expects `404` passes, but the route is broken | An error test can pass for the wrong reason when everything gives the same error. | Pair every error test with a success test on the same route. |
| `GET /subjects` or `GET /levels` gives `{ "data": [] }` | No active rows exist. The development database may be empty, or every row is hidden (`is_active = false`). | Run `npm run seed` from `backend/`, or check `is_active` in DBeaver. An empty list is the correct reply, not a bug. |
| A subject is in the database but not in `GET /subjects` | The subject is hidden (`is_active = false`). Hidden rows are left out on purpose. | Show it again in DBeaver (`UPDATE subjects SET is_active = true WHERE id = ...;`). The admin can also do this with `PATCH /admin/subjects/:id` (Part 24, Step 105). |

## Quick Cheat Sheet

| Purpose | Command or action |
|---|---|
| Run only the auth e2e tests | `npm run test:e2e -- auth.e2e-spec` |
| Make a strong secret for `JWT_ACCESS_SECRET` (copy it into `.env` by hand, never paste it anywhere) | `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| Install the auth packages | `npm install @nestjs/jwt @nestjs/throttler cookie-parser` and `npm install --save-dev @types/cookie-parser` |
| Check that an open route is open | `curl.exe http://localhost:3000/api/v1` (expect `200`) |
| Check that a locked route is locked | `curl.exe http://localhost:3000/api/v1/auth/me` (expect `401`) |
| Check refresh token hashes (DBeaver, `studycircle`) | The query in Part 7, Step 43 (it never selects `token_hash`) |
| Check password hashes (DBeaver, `studycircle`) | The query in Part 7, Step 43 (it shows only `left(password_hash, 4)`) |
| Run only the profile e2e tests | `npm run test:e2e -- users.e2e-spec` |
| Check the two seed students after a Postman round (DBeaver, `studycircle`) | The query in `postman_manual_api_tests_guide.md`, "Check the two seed students after round 2" |
| See the own profile (Postman, logged in) | `GET http://localhost:3000/api/v1/users/me/profile` |
| See another student's public profile (Postman, logged in) | `GET http://localhost:3000/api/v1/users/3/profile` |
| Run only the subject and level e2e tests | `npm run test:e2e -- lookups.e2e-spec` |
| See the active subjects (Postman, logged in) | `GET http://localhost:3000/api/v1/subjects` |
| See the active levels (Postman, logged in) | `GET http://localhost:3000/api/v1/levels` |

## Rules to Never Forget

- Every route is locked by default (global guards). A route is open only when it has `@Public()`. Never remove the global guards to "make a route work".
- Keep the global guard order: `ThrottlerGuard`, `JwtAuthGuard`, `RolesGuard`.
- Tokens live only in HttpOnly cookies. Never put a token in a JSON reply, a log, a screenshot, or a chat message.
- Never store a raw refresh token. Store only its SHA-256 hash in `refresh_tokens.token_hash`.
- A refresh token works once. A cancelled token used again cancels all refresh tokens of that user.
- The role and the account status are read from the database on every request. Never trust the role inside the token.
- Every login failure gives the same `401` message. Never say whether the email or the password was wrong.
- Register never accepts a `role` field. Keep `role` out of every input DTO.
- Never send `password_hash`, `token_hash`, or another person's `email` in any reply. Use response shapes that list only safe fields.
- The password rules for a new password live only in `src/auth/auth.constants.ts` (`PASSWORD_STRENGTH_REGEX` and `PASSWORD_ALLOWED_CHARACTERS_REGEX`). A later change-password or reset route must reuse them. Never give either one a `g` flag.
- Login never checks the password rules. It must not hint at what a good password looks like, and older accounts must still log in.
- `JWT_ACCESS_SECRET` must be at least 32 characters and lives only in `backend/.env`. `FRONTEND_URL` must be set. The app refuses to start without them.
- CORS allows only `FRONTEND_URL`, with credentials. Never use `*` with cookies.
- Set `NODE_ENV=production` in deployment (it turns on the `Secure` cookie flag), and set Express `trust proxy` behind a proxy.
- The rate limit is per address and in memory. Raise the login limit to 10 per minute before a classroom demo.
- Never show cookie values, `.env`, or real passwords in a screenshot. Click **Decline** on Postman helper bars before a screenshot.
- App-wide setup (the prefix, the pipes, the interceptor, the filter, the cookie reader, and CORS) goes only in `configureApp()` in `src/app.setup.ts`. `main.ts` and the e2e tests both call it. Never add an app-wide setting to `main.ts` alone.
- Every e2e test that starts the app builds it with `createTestApp()`. Never build a bare app in a test.
- E2E tests build a fresh app before each test, so the rate limit counts start at 0. Never raise, read from `.env`, or turn off a rate limit to make a test pass.
- Never print a token or a cookie value in test output. Compare tokens with `true` or `false` checks only.
- E2E tests check the exact messages and cookie names as written text. When a message changes on purpose, change the test in the same commit.
- The Prisma skill folders (`.agents`, `.claude`, `.windsurf`) and `skills-lock.json` are not committed. `backend/.gitignore` blocks them.
- Every top-level error `message` starts with a capital letter and is a plain sentence that is safe to show on screen. Field messages inside `errors` start with the snake_case field name.
- Write each error message once, as a constant, and import it where it is needed. Never type the same message text in two code files. (The e2e tests are the one exception: they write messages out in full on purpose.)
- Every `401` for "not logged in" uses `UNAUTHENTICATED_MESSAGE` from `jwt-auth.guard.ts`, including the fallback in `@CurrentUser()`.
- When two files import from each other and one side needs only a type, use `import type` on that side, so the two files never load each other in a loop.
- Export the inner function of a custom decorator (like `currentUserFactory`), so a unit test can call it directly.
- Every `429` reply gets its sentence from the exception filter. Do not set the message in the throttler settings, so the wording stays in one place.
- Every route that changes a person's own data uses `me` in the address and takes the user id from `@CurrentUser()`. Never accept a user id in the body or the address for "my own" changes.
- A public profile never shows `email`, `role`, `status`, or `password_hash`. A suspended or deleted person is hidden from every public view with the same `404` as an unknown id.
- Every id in the address goes through `ParseIdPipe` with a route message. Never pass an unchecked address id to Prisma.
- Global pipes run before parameter pipes. With `transform: true`, a parameter declared as `number` arrives as a number. Test every id route with a real, valid id in an e2e test.
- Field limits shared by two forms live in one constants file (`src/users/users.constants.ts`). Never write the same limit number in two DTOs.
- Use `@ValidateIf` instead of `@IsOptional()` for a field that may be missing but must never be `null`.
- Update DTOs list only the fields a person may change. Never list `email`, `role`, `status`, `password`, or `id` in a profile DTO.
- Copy allowed fields into a Prisma `data` object one by one. Never spread a DTO into a query.
- Every error test needs a matching success test, so a test cannot pass for the wrong reason.
- Lists of choices (subjects, levels) send only active rows and only the fields a dropdown needs. A hidden row must act as if it does not exist everywhere.
