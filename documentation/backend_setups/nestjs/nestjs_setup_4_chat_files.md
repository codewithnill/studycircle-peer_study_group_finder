# StudyCircle — Backend Setup: NestJS 4, Chat and Files

**What this file is for:** the UTC database connection, password rules, real-time chat, group files and photos, and closing groups.

**Last change (1 January 2027):** added the limit for `join_group` and `leave_group` (Known Limits), and the new setup file in the table. Before that (1 January 2027): the table of setup files now lists Steps 140 to 144. Before that (29 December 2026): added the chat list tools (Step 137). Before that (29 December 2026), added the messages inbox (Step 134). Before that (29 December 2026), the table of setup files now lists Step 126 of the admin file. Before that (28 December 2026), the table of setup files now lists the admin file up to Step 122 and the new `nestjs_setup_6_reviews.md`. Before that (27 December 2026), the table of setup files now lists `nestjs_setup_5_admin.md`. Before that (26 December 2026), the pointer to the API shape file in Part 20 no longer names a version. Before that, this file was split out of the old single backend setup file, `nestjs_setup_v11.md`. No setup step, command, warning, or rule was rewritten. Commit notes were removed.

## The Backend Setup Files

| File | Steps |
|---|---|
| `postgresql_setup.md` | 8, 28 |
| `prisma_setup.md` | 9 to 13, 15, 140 |
| `nestjs_setup_1_foundation.md` | 1 to 7, 14, 16 to 27, 29 to 34, 141 |
| `nestjs_setup_2_accounts.md` | 35 to 58 |
| `nestjs_setup_3_groups.md` | 59 to 85, 136, 142 |
| `nestjs_setup_4_chat_files.md` (this file) | 86 to 101, 134, 137 |
| `nestjs_setup_5_admin.md` | 102 to 122, 126 |
| `nestjs_setup_6_reviews.md` | 123 to 125 |
| `nestjs_setup_9_account_security.md` | 131 to 133, 135, 138 |
| `nestjs_setup_10_production_readiness.md` | 145 to 148 |

A Step or Part named in the text may be in another file. Use the table above. The words "the rules at the end" mean the "Rules to Never Forget" lists at the end of these files (the Prisma version rule is in `prisma_setup.md`). The words "the tree above" or "the trees above" can mean a folder tree in an earlier file, starting with `nestjs_setup_1_foundation.md`. The tool versions are under "Prerequisites" in `nestjs_setup_1_foundation.md`.

## What Is in This File

- Part 19 — Every Database Connection Runs on UTC (ADDED)
- Step 86 — Put Every Connection on UTC and Repair the Old Rows
- Part 20 — The Password Strength Rule for Register (ADDED)
- Step 87 — Add the Password Rules to Register
- Part 21 — The Real-Time Group Chat (ADDED)
- Step 88 — The Chat Decisions
- Step 89 — Install the Chat Packages
- Step 90 — The Origin Rule and the Login Check
- Step 91 — The Gateway, the Events, and the Removed-Member Cut-Off
- Step 92 — History, Delete, and the Rate Limit
- Step 93 — Tests and Verify Part 21
- Known Limits of the Chat
- Part 22 — Group Files and Profile Photos (ADDED)
- Step 94 — The File and Photo Decisions
- Step 95 — Install the Packages
- Step 96 — The Storage Service, Group Files, and Photos
- Step 97 — Tests and Verify Part 22
- Step 98 — ZIP Files and No Duplicate Uploads (25 December 2026)
- Known Limits of Files and Photos
- Part 23 — Group Rule Fixes and Closing a Group (ADDED)
- Step 99 — Three Rule Fixes
- Step 100 — Close, Archive, and Reopen
- Step 101 — Tests and Verify Part 23
- Step 134 — The Messages Inbox
- Known Limits of Closing a Group
- Final Folder Structure (After the UTC Connection) (ADDED)
- Final Folder Structure (After the Real-Time Chat) (ADDED)
- Final Folder Structure (After Files and Photos) (ADDED)
- Final Folder Structure (After Group Closing) (ADDED)
- Troubleshooting
- Quick Cheat Sheet
- Rules to Never Forget

---

# Part 19 — Every Database Connection Runs on UTC (ADDED)

**What problem this solves:** a time saved by the app must mean the same moment for every tool that reads it. Postman round 7 showed that it did not: the development database runs on `Asia/Dhaka` time, and Prisma sends every date and time as text with no zone (for example `2026-12-17 08:46:39`). PostgreSQL read that text in the zone of the connection, so 08:46 UTC was stored as 08:46 in Dhaka, which is 6 hours too early. Reading it back made the same mistake the other way, so every API reply and every test looked right. But DBeaver showed the stored times 6 hours early, the old note in test 39 of the Postman file called it a "display quirk", and a start time written in DBeaver with `now()` was read 6 hours late, so "Mark as completed" refused a session that had already started. A server in another country, a report written in SQL, or the admin tools of week 10 would all have seen wrong times.

> **Status (17 December 2026):** the work in this part is written and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors (on 148 files). `npm test` passes 427 tests in 42 suites. `npm run test:e2e` passes 152 tests in 13 suites. The development database was repaired once, and the API gave the same times before and after the repair.

**Part 19 did not change the schema, any migration, `package.json`, or any feature code.** It changed only the three places that open a database connection.

## Step 86 — Put Every Connection on UTC and Repair the Old Rows

| File | What it does |
|---|---|
| `src/prisma/postgres-adapter.ts` (NEW, + spec) | `createPostgresAdapter(connectionString)` builds the Prisma adapter with `options: '-c timezone=UTC'`. This connection setting is the same as running `SET TIME ZONE 'UTC'` at the start of every connection, so the text Prisma sends and the stored moment always mean the same thing. `DATABASE_SESSION_OPTIONS` holds the setting. |
| `src/prisma/prisma.service.ts` (CHANGED) | The app connection uses the helper. The comments now follow the project's comment style. |
| `prisma/seed/client.ts` (CHANGED) | The seed connection uses the helper, so seeded times are stored the same way as app times. |
| `test/support/clean-database.ts` (CHANGED) | The e2e test client uses the helper, so a time written by a test means the same moment as in the app. |
| `test/time-zone.e2e-spec.ts` (NEW) | 3 tests: the app connection and the test connection both report `UTC`, a time saved by the app is within 60 seconds of PostgreSQL's own `now()` and a fixed moment compares equal to the same moment in SQL, and a time written with `now()` in SQL is read by the app as the true moment. Before the fix, the drift was 21600 seconds (6 hours). |

The setting is per connection, not per database, so it works on every computer of the team and on any server, whatever its own time zone. DBeaver still shows times in its own zone (`+0600`), but now with the right moment. Docs: https://www.postgresql.org/docs/current/runtime-config-client.html#GUC-TIMEZONE

**The one-time repair of the development database.** The fix stores new times correctly, but the rows already saved were 6 hours early. With the backend stopped, this block was run once in DBeaver on `studycircle`. It moves every date-and-time column of every table 6 hours forward and skips Prisma's migration history. Columns that hold only a date (like `exam_date`) have no time, so they are not touched:

```sql
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND data_type = 'timestamp with time zone'
      AND table_name <> '_prisma_migrations'
  LOOP
    EXECUTE format('UPDATE %I SET %I = %I + interval ''6 hours'' WHERE %I IS NOT NULL',
      r.table_name, r.column_name, r.column_name, r.column_name);
  END LOOP;
END $$;
```

**Run it only once, and only on a database that was filled before this fix.** A second run moves everything another 6 hours. A fresh `npm run seed` after the fix needs no repair. The test database needs none either, because it is wiped before every test. Check before and after with `SELECT id, created_at FROM study_sessions WHERE id = 56;`: on 17 December 2026 it showed `08:46:39 +0600` before and `14:46:39 +0600` after, the real moment in Dhaka. The API reply of `GET /sessions/56` was the same before and after (`created_at` `2026-12-17T08:46:39.987Z`).

**Verify.** Run from `backend/`: `npx tsc --noEmit`, `npm run lint` (0 warnings and 0 errors), `npm test` (427 in 42 suites), and `npm run test:e2e` (152 in 13 suites, or only `npm run test:e2e -- time-zone`). `git --no-pager diff package.json` shows no change.

---

# Part 20 — The Password Strength Rule for Register (ADDED)

**What problem this solves:** a study group platform holds names, groups, and chat. A weak password like `password1` makes one stolen account easy, and that account can see every group the person is in. The frontend register page will show a rules card and a strength meter, but those run in the browser, so anyone can skip them by calling the API straight from Postman. Now the server checks the same rules, so a weak password is refused whatever tool sends it.

> **Status (18 December 2026):** the work in this part is written, committed, and checked. `npm run lint` shows 0 warnings and 0 errors (on 149 files). `npm run build` has no errors. `npm test` passes 477 tests in 43 suites (it was 427 in 42). `npm run test:e2e` passes 155 tests in 13 suites (it was 152 in 13), and the output names `studycircle_test`. Postman test 99 comes next.

**Part 20 did not change the schema, any migration, `login.dto.ts`, the validation pipe, the seed, `package.json`, or `package-lock.json`.** No new packages were installed.

## Step 87 — Add the Password Rules to Register

**The rule (register only):**
1. 8 to 72 characters (this was already built).
2. At least one uppercase English letter (A to Z).
3. At least one lowercase English letter (a to z).
4. At least one number (0 to 9).
5. At least one English keyboard symbol. There are 32: `` ! " # $ % & ' ( ) * + , - . / : ; < = > ? @ [ \ ] ^ _ ` { | } ~ ``
6. Every character must be an English letter, a number, a plain space, or one of the 32 symbols. A space is allowed but never counts as the symbol. A Bangla letter or digit, an emoji, a tab, and a line break are refused.

**The decisions:**

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | One check or four for rules 2 to 5? | One combined `@Matches()` with one message | The validation pipe adds one `errors` item per broken rule, so four checks could give 4 items for one field. The frontend rules card already shows which rule is missing. |
| 2 | Which characters count as a symbol? | All 32 symbols of an English keyboard | People often use `%`, `_`, and `.`. Refusing them would be confusing. |
| 3 | What about other characters? | Refused by a second `@Matches()` with its own message | The frontend can say "only these symbols", and the server says the same. It also means 72 characters are always 72 bytes, so bcrypt never cuts a long password. |
| 4 | Line breaks inside a password | Refused by the allowed-characters rule | Nobody types one on purpose. It is most likely a paste mistake. |
| 5 | Where the unit tests go | A new file, `src/auth/auth.constants.spec.ts`, that tests the two rules directly | The e2e tests already prove that the DTO uses them. |
| 6 | The e2e test password `correct-horse-9` | Changed to `Correct-horse-9` in every e2e suite | The old one has no uppercase letter, so every register in the tests would give `400`. |
| 7 | The seed passwords | No change to `prisma/seed/guards.ts` | The seed writes the bcrypt hash straight to the database and never goes through register. Login stays loose, so every seed account still logs in. `Student@12345` passes the rule anyway. |
| 8 | Login | `login.dto.ts` stays loose on purpose | Login must not hint at what a good password looks like, and older accounts must still log in. |

**The files:**

| File | What it does |
|---|---|
| `src/auth/auth.constants.ts` (CHANGED) | Adds `PASSWORD_STRENGTH_REGEX` and `PASSWORD_STRENGTH_MESSAGE` (rules 2 to 5), and `PASSWORD_ALLOWED_CHARACTERS_REGEX` and `PASSWORD_ALLOWED_CHARACTERS_MESSAGE` (rule 6). |
| `src/auth/dto/register.dto.ts` (CHANGED) | Adds the two `@Matches()` checks to `password`, next to `@MinLength` and `@MaxLength`. The password is still not trimmed. |
| `src/auth/auth.constants.spec.ts` (NEW) | Unit tests: strong passwords pass, each missing rule fails on its own, a space alone does not count as the symbol, all 32 symbols count, Bangla letters and digits, an emoji, a tab, and a line break are refused, and neither rule has a `g` flag. |
| `test/auth.e2e-spec.ts` (CHANGED) | 3 new tests and the stronger test password (see below). |
| The other 9 e2e suites that register through the API (CHANGED) | `correct-horse-9` became `Correct-horse-9`. Nothing else changed. |

**How the two rules work.** Both are regular expressions (text patterns).
1. `PASSWORD_STRENGTH_REGEX` is `/^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E])/`. Each `(?=...)` is a lookahead: it checks "this appears somewhere" without moving forward, so all four checks look at the whole password. The four symbol ranges are character codes, written this way so no symbol needs a backslash. A space (`\x20`) is in none of them.
2. `PASSWORD_ALLOWED_CHARACTERS_REGEX` is `/^[\x20-\x7E]+$/`. This range is every printable English keyboard character, from the space to `~`.
3. Neither has the `g` flag. A regular expression with `g` remembers where it stopped last time, so a shared constant with `g` could give a wrong answer on the next password. Docs: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/lastIndex

**The two messages** (field messages start with the snake_case field name, `studycircle_api_shape.md`, Section 3, rule 4):

| Constant | Text |
|---|---|
| `PASSWORD_STRENGTH_MESSAGE` | `password must contain an uppercase letter, a lowercase letter, a number, and a special character` |
| `PASSWORD_ALLOWED_CHARACTERS_MESSAGE` | `password can only use English letters, numbers, spaces, and keyboard symbols` |

Each broken rule adds its own item to `errors`. A short and weak password like `abc` gives two `password` items: the length message and the strength message.

**The new e2e tests in `test/auth.e2e-spec.ts`:**

| Test | Expected |
|---|---|
| A weak but long password (`correct-horse-9`) | `400`, exactly one `password` item with the strength message, and no user row |
| A password with a character that is not allowed (`Shapla ফুল 2026!`) | `400`, exactly one `password` item with the allowed-characters message, and no user row |
| A strong password with spaces (`Shapla Flower 26!`) | `201`, one user row, and a login with the same password gives `200`, so the password was saved untrimmed |

**Postman test 99** (in `postman_manual_api_tests_1_to_100.md`):

| # | Test | Expected |
|---|---|---|
| 99 | Register with a weak but long password | `400`, one `errors` item for `password` with the strength message, and no account |

Postman test 04 (`Ab@12`) still gives only the length message, because that password meets every other rule.

**Verify.** Run from `backend/`: `npm run lint` (0 warnings and 0 errors), `npm run build`, `npm test` (477 in 43 suites), and `npm run test:e2e` (155 in 13 suites, or only `npm run test:e2e -- auth.e2e-spec`). `git --no-pager diff package.json` shows no change.

**For later routes.** Email change, password change, and password reset are not built yet. A new password there must pass the same two rules: import the constants from `src/auth/auth.constants.ts`, never write a second copy.

---

# Part 21 — The Real-Time Group Chat (ADDED)

**What problem this solves:** today a study group talks in a messy outside chat app, where a removed member or a stranger can still read along. Now each StudyCircle group has its own live chat. Only active members can read or send. A removed member is cut off at once, even with a browser tab still open. Members can scroll back to earlier advice, the author or the leader can delete a wrong message, and one account cannot flood the group.

> **Status (22 December 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors (on 178 files). `npm test` passes 569 tests in 56 suites (it was 477 in 43). `npm run test:e2e` passes 176 tests in 14 suites (it was 155 in 13), and the output names `studycircle_test`. Postman tests 100 to 116 passed.

**Part 21 did not change the schema or any migration.** The `messages` table with its `(group_id, id)` index already existed (schema v4). `package.json` and `package-lock.json` changed: four packages were added (Step 89).

The chat was built in two parts:
1. **Part A (Steps 88 to 91):** the connection, its login check, the origin rule, rooms, sending, receiving, and the removed-member cut-off.
2. **Part B (Step 92):** message history with cursor pages, deleting a message, and the message rate limit.

## Step 88 — The Chat Decisions

**Part A (the live connection):**

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Socket.IO or plain WebSocket | Socket.IO, through `@nestjs/websockets` and `@nestjs/platform-socket.io` | Rooms are built in (one room per group), the client reconnects by itself, and every event can get a reply (an "ack"), like an HTTP reply. Postman supports it. |
| 2 | How the login reaches the gateway | The gateway reads the HttpOnly `access_token` cookie from the handshake headers and checks it with the same `TokenService` and account check as `JwtAuthGuard` | Ports 3000 and 3001 count as the same site, and the cookie path is `/`, so the browser sends the cookie by itself (`withCredentials: true`). Page JavaScript never sees the token. |
| 3 | The origin rule | A custom Socket.IO adapter, `ChatIoAdapter`, set up in `configureApp()`. A handshake whose `Origin` is not exactly `FRONTEND_URL` is refused, and a missing `Origin` counts as wrong. | The Socket.IO `cors` option only guides browsers. It does not stop a script. Because the adapter lives in `configureApp()`, the e2e tests get the same rule. |
| 4 | When the 15-minute token runs out | The connection notes the token's expiry time and closes itself at that moment, after sending `session_expired`. Every event also checks the expiry. | The frontend then calls `/auth/refresh` over HTTP and connects again with the new cookie. A logged-out person never keeps receiving messages. |
| 5 | Address and rooms | Port 3000, namespace `/chat` (`http://localhost:3000/chat`). Rooms `group:26` and a private room per person, `user:34`. One connection may join several groups. | No second port and no second CORS rule. The private room lets the server find every open tab of one person. |
| 6 | An archived group | Joining still works, so its history stays readable. Sending and deleting are refused with `409`. | An archived group is kept only for history. |
| 7 | How a removed member's open connection is cut | The member routes call `ChatRoomsService` after the transaction commits. It pulls every socket of `user:34` out of `group:26` and sends `removed_from_group`. A leave pulls the sockets out with no event. | `ChatModule` exports the service and `GroupsModule` imports it, so there is no circular import. The per-message database check stays as a second safety net. |
| 8 | Event names and payloads | `join_group`, `leave_group`, `send_message` (client to server), and `new_message`, `removed_from_group`, `message_deleted`, `session_expired` (server to client). Keys in snake_case, the message id as text. | The same rules as the API shape file (Sections 5 and 7). |
| 9 | Replies to client events | Every client event gets an ack. Success is `{ "data": ... }`. An error has the same three keys as an HTTP error. A refused connection gives `connect_error` with the error in `data`. | The frontend reads one shape everywhere and can match each error to the message that caused it. |
| 10 | Message length | 1 to 2,000 characters after trimming the spaces at both ends. A message of only spaces is refused. | The schema's example, and the same limit as a post body. |
| 11 | The e2e tests | A new helper, `createListeningTestApp()`, starts the app on a free local port, and a real `socket.io-client` connects with the `Cookie` and `Origin` headers. | `supertest` talks to an app in memory, but a socket needs a real port. The other suites keep using `createTestApp()`. |

**Part B (history, delete, and the rate limit):**

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | History: a route or a socket event | A REST route, `GET /groups/:id/messages?before_id=9007&limit=30` | The schema says old messages are loaded through a normal API call. The route gets the login guard, the `data` and `meta` wrapper, and the error shape for free. |
| 2 | The shared cursor helper | `src/common/pagination/cursor.ts`, next to the page helper. It reads one extra row to know whether older items exist, and gives `meta: { limit, next_cursor }`. | Any later fast-growing list can reuse it. One extra row saves a second query. |
| 3 | Bad cursor input | `limit` is lenient like the page style (a bad value uses 30, a big value is cut down to 50). `before_id` is strict: anything that is not plain digits inside the bigint range gives `400`. | A wrong cursor is a bug in the caller, and quietly ignoring it would show the wrong messages. |
| 4 | Order inside one page | Oldest first. `next_cursor` is the oldest id on the page, as text, or `null` at the end. | The frontend shows each page top to bottom as it is, and puts older pages above it. |
| 5 | Who can delete | The author or the group leader, with `DELETE /messages/:id`. A soft delete (`deleted_at`), then `message_deleted` goes to the group room. The reply is `{ "id": "9007", "deleted": true }`, the same shape as a deleted post. | The schema says "the sender, the leader, or an admin". The admin part comes with the admin weeks. |
| 6 | A deleted message | It disappears from the history and from open screens. There is no "This message was deleted" line. | API shape Section 7: soft-deleted rows are never shown. |
| 7 | Suspended, deleted, and former members | Messages of suspended or deleted accounts are hidden, the same as posts. Messages of people who left or were removed stay, with their name. | The same visibility rule as posts. |
| 8 | A removed member and the history | Every history request checks the active member row, so a removed member gets `404` at once with their own login. A member approved again later sees the whole history. | The same check as posts and sessions. The leader chose to let them back in. |
| 9 | The message rate limit | 10 messages per person in any 10 seconds, counted by user id. Every `send_message` attempt counts, even a refused one. The 11th gets `429`. The history route keeps the default of 100 per minute, and delete has 20 per minute. | Counting by user id avoids the campus problem of one shared address, and a second tab does not double the limit. |
| 10 | A "can delete" flag | No flag on the messages | The live `new_message` goes to the whole room, so it cannot carry a flag per person. The frontend works it out from the author and its own role, and the server checks every delete. |

**Why the gateway uses `socket.on()` and not `@SubscribeMessage()`:** the app-wide guards, pipes, interceptor, and exception filter are written for HTTP. On a `@SubscribeMessage()` handler they would run too and fail (the login guard looks for the express cookie object, and the filter calls `response.status()`). Handling the three client events with `socket.on()` inside `handleConnection()` keeps those HTTP pieces away from chat. The gateway does its own login check, input check (with the same class-validator DTOs), and error replies, in the same shapes as HTTP.

## Step 89 — Install the Chat Packages

Run these from the `backend/` folder, one at a time:

```powershell
npm install --save-exact @nestjs/websockets@12.3.2 @nestjs/platform-socket.io@12.3.2 cookie@2.0.2
```

```powershell
npm install --save-exact --save-dev socket.io-client@4.8.4
```

| Package | Plain-English job |
|---|---|
| `@nestjs/websockets` (`12.3.2`) | The NestJS gateway tools (`@WebSocketGateway()` and the connection hooks). It must match the installed `@nestjs/core` version (`npm ls @nestjs/core`). |
| `@nestjs/platform-socket.io` (`12.3.2`) | Connects NestJS to Socket.IO. It brings `socket.io` 4.8.4. |
| `cookie` (`2.0.2`) | Reads the `Cookie` header of a socket handshake. `cookie-parser` works only on express requests. |
| `socket.io-client` (`4.8.4`, dev only) | The real socket client of the e2e tests, the same version as the server. |

`--save-exact` writes the version with no `^`, so a later install cannot move it. Check `git --no-pager diff package.json`: it must show only these 4 added lines.

**The audit on 22 December 2026.** `npm audit --omit=dev` reported 4 findings (`cross-spawn` and `effect`), none of them from the chat packages. `npm explain` showed where they come from: `cross-spawn` from `jest` and the `prisma` command-line tool, and `effect` from the `prisma` command-line tool. They are development tools that never run inside the server. npm still lists them, because `@prisma/client` names `prisma` as an optional partner package. **Never run `npm audit fix --force`**: it would downgrade Prisma 7 to Prisma 6 and break the backend. The safe update of `cross-spawn` is a separate small step, and any finding left after it goes into the README "Known issues" table.

**The blocked `esbuild` script.** npm skipped esbuild's own setup script (`esbuild` comes from `tsx`, which runs the seed). That script only checks the program file, which arrives in a separate package. `npx tsx --version` still prints the versions, so nothing broke.

## Step 90 — The Origin Rule and the Login Check

| File | What it does |
|---|---|
| `src/chat/chat-io.adapter.ts` (NEW, + spec) | `ChatIoAdapter` extends the standard `IoAdapter`. It sets `cors` to the one exact frontend address with credentials, checks every handshake with `allowRequest` and `isAllowedOrigin()`, turns off the served client script (`serveClient: false`), and caps one packet at 64 KB (`maxHttpBufferSize`). |
| `src/app.setup.ts` (CHANGED) | Works out `allowedOrigin` once (without a trailing slash), uses it for `enableCors()`, and calls `app.useWebSocketAdapter(new ChatIoAdapter(app, allowedOrigin))`. The HTTP rule and the chat rule can never disagree. |
| `src/chat/chat-auth.service.ts` (NEW, + spec) | `authenticate(cookieHeader)` reads `access_token` with `parseCookie()`, checks it, and refuses a suspended or deleted account. `isAccountActive(userId)` is the per-event account check. Both reuse `UsersService.findAuthStateById()`, like the HTTP login guard. |
| `src/auth/token.service.ts` (CHANGED) | Adds `verifyAccessTokenWithExpiry(token)`. It runs the full `verifyAccessToken()` check first, then reads `exp`, and gives the expiry time as a date. |
| `src/auth/auth.module.ts` (CHANGED) | Exports `TokenService`, so the chat module can use it. |

How a refused connection looks:

| Case | What the client sees |
|---|---|
| A wrong or missing `Origin` | The handshake is refused before the login is read. The client gets `connect_error`. Postman shows `400 Bad Request`. |
| No cookie, a bad token, a suspended or deleted account | `connect_error` with the message `Please log in to continue` and `data` holding `{ status_code: 401, message, errors: [] }` |
| The check itself fails (for example the database is down) | `connect_error` with `Something went wrong on our side`. The details go only to the server log. |

## Step 91 — The Gateway, the Events, and the Removed-Member Cut-Off

| File | What it does |
|---|---|
| `src/chat/chat.constants.ts` (NEW) | The namespace, the event names, the room name helpers (`groupRoom()`, `userRoom()`), the limits, and every chat message. |
| `src/chat/chat.gateway.ts` (NEW, + spec) | `@WebSocketGateway({ namespace: '/chat' })`. `afterInit()` adds the login middleware and hands the namespace to `ChatRoomsService`. `handleConnection()` joins the person's private room, starts the expiry timer, and adds the three `socket.on()` handlers. `handleDisconnect()` stops the timer. |
| `src/chat/chat-payload.ts` (NEW, + spec) | `parseChatPayload()`: the socket twin of the global snake-to-camel pipe and validation pipe. It refuses data that is not an object, drops `__proto__`, `constructor`, and `prototype`, changes snake_case keys to camelCase, runs the DTO rules with unknown keys refused, and names each field in snake_case. |
| `src/chat/chat-errors.ts` (NEW, + spec) | `toChatErrorReply()` turns any error into the three-key reply. A service rule keeps its status and sentence. An unknown error is logged and gives the generic `500` sentence. |
| `src/chat/dto/chat-group.dto.ts` (NEW) | `group_id`: a whole number from 1 to `MAX_INT_ID`. Text like `"26"` is refused, the same as a JSON body. |
| `src/chat/dto/send-message.dto.ts` (NEW) | Extends `ChatGroupDto` and adds `body`: trimmed with the shared `trimText`, then 1 to 2,000 characters. |
| `src/chat/messages.service.ts` (NEW, + spec) | `findReadableGroup()` (an active member of a group that is not removed or deleted) and `createMessage()` (`404` for a non-member, `409` in an archived group). `toMessagePayload()` builds the socket shape by hand: the id as text and the time as UTC text. |
| `src/chat/chat-rooms.service.ts` (NEW, + spec) | `removeUserFromGroup()` sends `removed_from_group` and pulls every socket of the person out of the group room. `removeLeaverFromGroup()` does the same with no event. A socket problem is only logged, because the member change is already saved. |
| `src/chat/chat.module.ts` (CHANGED) | Imports `AuthModule` and `UsersModule`, lists the gateway and the services, and exports `ChatRoomsService`. |
| `src/groups/groups.module.ts` (CHANGED) | Imports `ChatModule`. |
| `src/groups/group-members.service.ts` (CHANGED) | Calls `removeUserFromGroup()` after a removal and `removeLeaverFromGroup()` after a leave, both after the transaction, so a rolled-back change never touches the chat. |

**One event, step by step:**
1. A client may send only an ack function and no data. The two arguments are swapped back, so every event can get a reply.
2. (Part B, `send_message` only) The rate limit is checked first, before any database work.
3. The login is checked again: the token's expiry time, then the account state from the database. A failure replies `401` and closes the connection.
4. The data is read and checked with `parseChatPayload()`.
5. The work runs: join (checked before and after joining, to catch a removal at the same moment), leave (no check needed), or send (saved first, then sent to the whole group room, the sender's own connection too).
6. The reply goes to the ack function: `{ data }` or the three-key error.

**Event payloads:**

| Event | Direction | Data |
|---|---|---|
| `join_group`, `leave_group` | client to server | `{ "group_id": 26 }`, reply `{ "data": { "group_id": 26 } }` |
| `send_message` | client to server | `{ "group_id": 26, "body": "Hi" }`, reply `{ "data": <the message> }` |
| `new_message` | server to the group room | `{ "id": "9007", "group_id": 26, "body": "Hi", "author": { "id": 2, "name": "Anika Rahman" }, "created_at": "...Z" }` |
| `removed_from_group` | server to one person | `{ "group_id": 26 }` |
| `message_deleted` | server to the group room | `{ "id": "9007", "group_id": 26 }` |
| `session_expired` | server to one connection | `{ "status_code": 401, "message": "Please log in to continue", "errors": [] }`, then the connection closes |

**The chat messages:**

| Status | Message | When |
|---|---|---|
| `400` | `Validation failed` | A field failed its check (the field is named in `errors`) |
| `400` | `The request could not be understood` | The event data is not an object |
| `401` | `Please log in to continue` | No login, the token ran out, or the account is suspended or deleted |
| `403` | `Only the author or the group leader can delete this message` | Part B, delete |
| `404` | `This group does not exist` | A non-member, a removed member, an unknown, removed, or deleted group |
| `404` | `This message does not exist` | Part B, every hidden case of a message |
| `409` | `Messages cannot be sent in an archived group` | Sending in an archived group |
| `409` | `Messages cannot be deleted in an archived group` | Part B, deleting in an archived group |
| `429` | `Too many requests. Please try again later` | Part B, the 11th message in 10 seconds |
| `500` | `Something went wrong on our side` | Any unexpected problem |

## Step 92 — History, Delete, and the Rate Limit

| File | What it does |
|---|---|
| `src/common/pagination/cursor.ts` (NEW, + spec) | `isCursorIdText()`, `getCursorParams()` (limit default 30, maximum 50, `take` is one more), `cursorPage()` (drops the extra row and sets `nextCursor`), and the `CursorPage` box. |
| `src/common/pagination/cursor-query.dto.ts` (NEW, + spec) | `before_id` (checked with `@ValidateBy()`, kept as text) and `limit` (only `@IsOptional()`). Any other key is refused. |
| `src/common/interceptors/response.interceptor.ts` (CHANGED) | A `CursorPage` reply is sent as `{ data, meta }`, the same way as a `PaginatedResult`. |
| `src/common/interceptors/response.interceptor.cursor.spec.ts` (NEW) | The cursor reply: snake_case keys, bigint ids as text, and `next_cursor` kept as text or `null`. |
| `src/common/constants/database-limits.ts` (CHANGED) | Adds `MAX_BIGINT_ID` (9,223,372,036,854,775,807, written as a JavaScript bigint). |
| `src/common/pipes/parse-big-id.pipe.ts` (NEW, + spec) | The bigint twin of `ParseIdPipe`. It gives a real bigint, or `404` with the route's message for anything that can never be a row id. It accepts text and a bigint, because the global validation pipe runs first. |
| `src/chat/messages.controller.ts` (NEW, + spec) | `GET /groups/:id/messages` and `DELETE /messages/:id` (20 per minute). |
| `src/chat/messages.service.ts` (CHANGED) | Adds `listHistory()` and `deleteMessage()`, the shared `VISIBLE_AUTHOR` filter, and `leaderId` in the group select. The delete runs in `runSerializable`, then calls `announceMessageDeleted()`. |
| `src/chat/chat-rooms.service.ts` (CHANGED) | Adds `announceMessageDeleted()`. |
| `src/chat/chat-rate-limiter.ts` (NEW, + spec) | A sliding window per user id: the times of the last attempts inside the last 10 seconds. A refused attempt is not stored, so clicking again never makes the wait longer. |
| `src/chat/chat.gateway.ts` (CHANGED) | `send_message` checks the rate limit before the login check and any database work. |
| `src/chat/chat.constants.ts` and `src/chat/chat.module.ts` (CHANGED) | The new event, messages, and limits, and the controller and the limiter in the module. |

| Route | Success reply | Errors |
|---|---|---|
| `GET /groups/:id/messages` | `200`, one page oldest first, with `meta: { limit, next_cursor }` | `400` (a bad `before_id` or an unknown key), `401`, `404` |
| `DELETE /messages/:id` | `200`, `{ "id": "9007", "deleted": true }`, and `message_deleted` to the group room | `401`, `403`, `404`, `409`, `429` (20 per minute) |

## Step 93 — Tests and Verify Part 21

**Unit tests** (`npm test`): 569 tests in 56 suites. 13 new suites: the adapter, the login check (which also tests `verifyAccessTokenWithExpiry()`), the payload reader, the error replies, the messages service, the rooms service, the gateway, the rate limiter, the messages controller, the cursor helper, the cursor query DTO, the bigint id pipe, and the cursor reply of the interceptor. `group-members.service.spec.ts` now checks that a removal and a leave call the chat rooms service after the transaction, and never on a refused change.

**E2E tests** (`npm run test:e2e`): 176 tests in 14 suites. `test/chat.e2e-spec.ts` (NEW) holds 21 tests over real connections on the real test database:

| Group | What is proved |
|---|---|
| Connecting | No cookie is refused with the `401` data, a wrong and a missing origin are refused even with a good cookie, and a suspended and a deleted account cannot connect. |
| Sending and receiving | Two members join, one sends, both get the same saved and trimmed message with exactly 5 keys and no email, and the row is in PostgreSQL. A stranger gets `404` on join and send, bad data gets `400` with the field named, and an archived group can be joined but refuses new messages with `409`. |
| Losing access while connected | The leader removes a member through the real route: the member's own connection gets `removed_from_group`, receives nothing after that, and gets `404` on send and join. A member who left receives nothing, with no event. An account suspended while connected gets `401` and is disconnected. |
| The rate limit | 10 messages in a burst pass, the 11th gets `429`, only 10 rows are saved, and the connection stays open. |
| History | 35 messages in two cursor pages, a fixed limit, a refused `before_id` and unknown key, hidden deleted messages and suspended authors, kept messages of a member who left, a stranger and a removed member refused with `404`, and an archived group's readable history. |
| Delete | The author's soft delete with the live `message_deleted` and the history update, a member refused with `403`, the leader allowed, the same `404` for every hidden or impossible id, and `409` in an archived group. |

**Postman tests 100 to 116** (in `postman_manual_api_tests_1_to_100.md` and `postman_manual_api_tests_101_to_200.md`). Postman does not send its cookie jar with a Socket.IO request, so a small post-response script on the login request copies the cookie into a Postman global variable, and the Socket.IO request sends it as a `Cookie` header. The variable and the script are removed after the tests.

**Verify.** Run from `backend/`: `npx tsc --noEmit` (prints nothing), `npm run lint` (0 warnings and 0 errors), `npm test` (569 in 56 suites), and `npm run test:e2e` (176 in 14 suites, or only `npm run test:e2e -- chat`). `npm run start:dev` lists `Mapped {/api/v1/groups/:id/messages, GET}` and `Mapped {/api/v1/messages/:id, DELETE}`.

## Known Limits of the Chat

| Limit | Plain-English explanation |
|---|---|
| One server only | The rooms and the rate limit counts live in the memory of one server. More servers would need a shared Socket.IO adapter (for example Redis) and a shared counter. |
| A suspension does not close an open connection by itself | A suspended account is refused on its next event and closes then, and every connection closes when its 15-minute token runs out. The admin suspend route can call the chat rooms service later. |
| The limits are counted in memory | `send_message` allows 10 per person in any 10 seconds, and `join_group` and `leave_group` together allow 30. The rules are in `src/chat/chat-rate-limiter.ts` (+ spec). A restart clears the counts. |
| No edit, reply, mention, or unread count | Planned for later (schema v4). |
| No live typing or "who is online" | Not in the MVP. |
| Deleted messages stay in the table | On purpose, for reports later. A clean-up job can come later. |
| The bell is still not live | The chat gateway could push notifications later. |

---

# Part 22 — Group Files and Profile Photos (ADDED)

**What problem this solves:** study material gets lost in outside chat apps, and a removed member keeps a copy of the link. Now files live inside the group and only active members can get them. Profile and cover photos help students see who they may study with, without leaking where a photo was taken.

> **Status (23 December 2026):** the work in this part is written and checked. `npx tsc --noEmit` prints no errors. `npm run lint` shows 0 warnings and 0 errors (on 200 files). `npm test` passes 620 tests in 61 suites (it was 569 in 56). `npm run test:e2e` passes 211 tests in 16 suites (it was 176 in 14). Postman tests 117 to 138 were run.

## Step 94 — The File and Photo Decisions

| Question | Decision |
|---|---|
| Where are files saved? | On the server disk, in a private folder, under a random name. One small storage service does all reading and writing. |
| Which group file types? | PDF, PNG, JPEG, DOCX, PPTX, TXT, and ZIP (ZIP since Step 98). The name ending **and** the real content are checked. Office files with macros are refused. |
| Group file size | 10 MB. |
| Who can do what with group files? | Active members upload, list, and download. The uploader or the leader deletes. An archived group refuses upload and delete. |
| Deleting a group file | A soft delete (`deleted_at`). The bytes stay on disk for now. |
| Which photo types? | PNG and JPEG only, checked by content. No WebP for now. |
| Photo size limit | 5 MB for both photos. |
| Saved photo | Always a JPEG. Profile 512×512, cover 1500×500, cut from the centre. See-through parts become white. |
| Hidden photo data | Removed by saving the picture again. |
| Who sees photos? | Any logged-in person. Photos of a suspended or deleted account give `404`. |
| Changing or removing a photo | The old file is deleted from disk. |
| Folders for group files | Not now. `file_folders` is a later release. |

## Step 95 — Install the Packages

Run from `backend/`:

```powershell
npm install -D @types/multer
```

```powershell
npm install --save-exact sharp@0.35.6
```

`multer` (reads an uploaded file) already comes with `@nestjs/platform-express`. `sharp` (reads, resizes, and saves pictures) is pinned to the exact version `0.35.6`.

**Optional setting:** `UPLOAD_DIR` in `backend/.env` changes the private upload folder. When it is missing, the folder is `backend/uploads/`. The line is listed in `backend/.env.example`. The root `.gitignore` already blocks `backend/uploads/`.

## Step 96 — The Storage Service, Group Files, and Photos

**The storage service** (`src/storage/`): `save()`, `open()`, and `remove()`. It knows three folders: `group-files`, `profile-photos`, and `cover-photos`. It makes the random name itself and refuses any other name shape, so a name can never point outside the folder.

**Group files** (`src/files/`):

| Route | Who | Limit per minute |
|---|---|---|
| `POST /groups/:id/files` (form-data: `file`, optional `title`, `description`) | Active member | 10 |
| `GET /groups/:id/files` | Active member | Default 100 |
| `GET /files/:id/download` | Active member | Default 100 |
| `DELETE /files/:id` | Uploader or leader | 20 |

The membership check reads the database on every request, so a removed member loses access at once. Upload saves the bytes first, then writes the row inside a Serializable transaction that checks the membership again. When the row cannot be saved, the bytes are removed.

**Photos** (`src/users/photos/`):

| Route | Who | Limit per minute |
|---|---|---|
| `PUT /users/me/avatar` and `PUT /users/me/cover` (form-data: `file`) | The logged-in person | 5 each |
| `DELETE /users/me/avatar` and `DELETE /users/me/cover` | The logged-in person | Default 100 |
| `GET /users/:id/avatar` and `GET /users/:id/cover` | Any logged-in person | 300 |

Both profile replies now show `avatar_url` and `cover_url`, or `null`.

**The migration.** `20261223152000_add_profile_photo_columns` adds two optional columns to `users`: `avatar_path` and `cover_path`. They hold only the random file name and are never sent. This is schema **v5**. Password reset will be v6 with the migration `add_password_reset_tokens`.

On your own database, run from `backend/`:

```powershell
npx prisma migrate deploy
```

```powershell
npx prisma generate
```

After a new migration, check that the two hand-written indexes are still there (DBeaver, database `studycircle`, expect 2 rows):

```sql
SELECT indexname FROM pg_indexes
WHERE indexname IN (
  'group_members_one_active_leader_per_group',
  'join_requests_one_pending_per_user_group'
);
```

## Step 97 — Tests and Verify Part 22

| Test file | What it proves |
|---|---|
| `src/storage/storage.service.spec.ts` | Saving, opening, removing, and refusing a bad name. |
| `src/files/file-content.spec.ts`, `file-name.spec.ts`, `files.service.spec.ts` | The content checks, the safe file names, and the group file rules. |
| `src/users/photos/photo-image.spec.ts` | GPS data is removed, the fixed sizes, and refused content. |
| `test/group-files.e2e-spec.ts` | The four routes, blocked types, a wrong name ending, the 10 MB limit, non-members, removed members, archived groups, and the rate limit. |
| `test/profile-photos.e2e-spec.ts` | Upload, view, change, remove, the GPS data, blocked types, the 5 MB limit, hidden accounts, and the rate limit. |

The e2e tests save files under `backend/uploads/test`.

**Verify.** Run from `backend/`: `npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run test:e2e`.

## Step 98 — ZIP Files and No Duplicate Uploads (25 December 2026)

No package and no migration. `group_files.mime_type` is plain text, so no table changes.

| Question | Decision |
|---|---|
| Are ZIP files allowed? | Yes, up to 10 MB, as `application/zip`. |
| What makes a ZIP refused? | A damaged list, a password, another archive inside, or a program, script, or Office file with macros inside. |
| Is a ZIP unpacked? | No. Only the list of names and the lock mark are read, so a "zip bomb" (a tiny file that grows huge) cannot fill the memory. |
| What counts as a duplicate? | The same bytes in the same group, under any name. A deleted file does not count. |
| The reply for a duplicate | `409`, `This file is already in this group as "<name>"`. |

| File | Change |
|---|---|
| `src/files/files.constants.ts` | `zip` in the allowed list, the blocked endings inside a ZIP, and the new messages |
| `src/files/file-content.ts` | Reads the ZIP list, and `zipProblem()` gives the reason for a refusal |
| `src/files/files.service.ts` | The ZIP message, and the duplicate check inside the upload transaction |
| `src/storage/storage.service.ts` | `hasSameContent()` compares a saved file with the new bytes |
| `src/common/constants/file-upload.ts` | `application/zip` |
| `files.service.spec.ts`, `file-content.spec.ts` | Duplicate and ZIP cases |
| `test/group-files.e2e-spec.ts`, `test/support/sample-files.ts` | A ZIP upload, a duplicate upload, and sample ZIP files |

Only files of the same size are compared, so most uploads read no old file.

## Known Limits of Files and Photos

| Limit | Plain-English explanation |
|---|---|
| Server disk only | More than one server would need cloud storage. Only the storage service changes. |
| Deleted group files stay on disk | A clean-up job can come later. |
| No virus scan | The type and content are checked, but the file is not scanned. |
| ZIP contents are judged by name | A program with a harmless looking ending inside a ZIP is not found. |
| Only exact copies are refused | The same words saved as Word and as PDF have different bytes, so both are accepted. |
| No folders for group files | Later release. |
| No WebP photos | Can be added later. |

---

# Part 23 — Group Rule Fixes and Closing a Group (ADDED)

**What problem this solves:** a finished or full group should not keep collecting requests from students who are still looking. Now the leader can close or archive it, waiting students get a clear answer, and old records cannot be changed by a direct API call.

No package and no migration. `groups.status` already had `closed` and `archived`, and `notifications.type` is plain text.

## Step 99 — Three Rule Fixes

| Rule | Reply |
|---|---|
| Approving a join request in a group that is not `active` | `409`, `This group is not open`. A group that is really full still gives `This group is full`. The "open" check comes first. |
| `PATCH /groups/:id` on an archived group | `409`, `An archived group cannot be edited`. The leader check comes first. A closed group can still be edited. |
| `PATCH /sessions/:id` after the session has ended | `409`, `A session that has ended cannot be edited`. The end is the saved start plus the saved length. |

| File | Change |
|---|---|
| `src/join-requests/join-requests.constants.ts`, `join-requests.service.ts` | `GROUP_NOT_OPEN_MESSAGE` |
| `src/groups/groups.constants.ts`, `groups.service.ts` | `GROUP_ARCHIVED_EDIT_MESSAGE` |
| `src/sessions/sessions.constants.ts`, `sessions.service.ts` | `SESSION_ENDED_EDIT_MESSAGE` |
| Their specs and e2e tests | One case or more for each rule |

## Step 100 — Close, Archive, and Reopen

| Question | Decision |
|---|---|
| Who can do it? | Only the active leader. A member gets `403`. A non-member gets `404`. This check comes before the status check. |
| Which moves are allowed? | `active` to `closed` or `archived`, and `closed` to `archived` or `active`. Nothing leaves `archived`. |
| Waiting join requests | Close and archive reject them, with the reason `This group was closed` or `This group was archived`. Each student is told. |
| Sessions | Close and archive cancel scheduled sessions that have not started, with the same reason. A running or past session stays as it is. No notification is sent for each session. |
| Members | Every other active member gets one `group_status_changed` notification, like `<title> was closed by the leader`. |
| Reopen | The status goes back to `active`. Rejected requests and cancelled sessions stay as they are. |
| A closed group | Members keep the chat, posts, and files. It takes no new session and no new session time. |

| Route | Success | Limit | Wrong status |
|---|---|---|---|
| `POST /groups/:id/close` | `200` with the group page | 10 per minute | `409`, `Only an open group can be closed` |
| `POST /groups/:id/archive` | `200` with the group page | 10 per minute | `409`, `This group is already archived` |
| `POST /groups/:id/reopen` | `200` with the group page | 10 per minute | `409`, `Only a closed group can be reopened` |

| File | Change |
|---|---|
| `src/groups/group-status.service.ts` (NEW, + spec) | The three actions, in one Serializable transaction that locks the group row |
| `src/groups/groups.controller.ts` (+ spec), `groups.module.ts`, `groups.constants.ts` | The three routes, the wiring, and the messages |
| `src/groups/leadership.service.ts` | `rejectPendingRequests()` is now public, so close, archive, and the system archive share it |
| `src/common/constants/notification-types.ts`, `src/notifications/notifications.service.ts` | The 8th type, `group_status_changed` |
| `src/sessions/sessions.constants.ts`, `sessions.service.ts` (+ spec) | `New sessions cannot be planned in a closed group`, on create and on a changed start time |
| `test/group-status.e2e-spec.ts` (NEW), `test/sessions.e2e-spec.ts` | The rules through the real routes |

## Step 101 — Tests and Verify Part 23

| Check | Result |
|---|---|
| `npx tsc --noEmit` | No errors |
| `npm run lint` | 0 warnings and 0 errors (on 203 files) |
| `npm test` | 650 tests in 62 suites |
| `npm run test:e2e` | 224 tests in 17 suites |
| Postman | Tests 139 to 149 (see `postman_manual_api_tests_101_to_200.md`) |

> **Status (26 December 2026):** the work in this part is written and checked, with the results above.

## Known Limits of Closing a Group

| Limit | Plain-English explanation |
|---|---|
| No button in the frontend yet | The routes work. The page comes in a separate piece of work. |
| Reopen does not bring things back | The leader plans new sessions, and students send new requests. |
| A running session cannot get a new time in a closed group | Its other details can still be edited until it ends. |

---

# The Messages Inbox (ADDED)

**What problem this solves:** a student in several study groups can see at once which group has new messages, so no plan or question is missed.

## Step 134 — The Messages Inbox

### Decisions

| Decision | Why |
|---|---|
| One column, `group_members.last_read_message_id` | One number for each member is enough. No table with a row for every read message. |
| No foreign key on that column | The number is only a marker. A removed message must not break it. |
| Active and closed groups are listed, archived groups are not | A closed group is still in use. |
| A group with no message is shown at the bottom | A new group should not look missing. |
| Only messages after the join count as unread | A new member does not start with a large number. |
| `inbox_message` carries the sender and the text | The header can show it without asking again. |

### Database

Backend terminal:

```powershell
npx prisma migrate dev
```

```powershell
npx prisma generate
```

The migration `20261229100000_inbox_last_read` adds the column. Old messages count as read.

### Routes and events

| Item | Result |
|---|---|
| `GET /api/v1/users/me/inbox` | The groups with the last message and the unread count, in pages |
| `GET /api/v1/users/me/inbox/unread-count` | The total unread number |
| `POST /api/v1/groups/:id/messages/read` | Marks the chat of one group as read |
| `inbox_message` (event) | A new message, to every active member, also with no chat open |
| `inbox_changed` (event) | The inbox must be loaded again: after a read, or a deleted message |

The full shapes are in `studycircle_api_shape.md` (Sections 8 and 10).

### Files

| File (in `backend/`) | Job |
|---|---|
| `src/chat/inbox.service.ts` | Builds the list, counts unread messages, marks as read, sends the two events |
| `src/chat/inbox.controller.ts` | The three routes |
| `src/chat/inbox.service.spec.ts` | Unit tests |
| `test/inbox.e2e-spec.ts` | 7 e2e tests |

Changed: `chat.constants.ts`, `chat-rooms.service.ts`, `chat.gateway.ts`, `chat.module.ts`, `messages.service.ts`, `prisma/schema.prisma`.

### Safety rules

1. The member rows are read on every request and before every event, so a removed member loses the row, the count, and the live events at once.
2. The user id always comes from the login.
3. Messages that were deleted, or written by a suspended or deleted account, are not shown and not counted.

### Verify

Backend terminal, one at a time: `npm run test`, `npm run test:e2e`, `npm run lint`, `npm run build`. After this step 782 unit tests and 319 e2e tests passed, and lint and build passed. Postman tests 258 to 263 cover the inbox by hand.

---

## Step 137 — Search, Pin, Mute, and Mark as Unread

**What problem this solves:** a student in many groups can find a chat, keep the important ones on top, and silence the busy ones.

### Database

Backend terminal:

```powershell
npx prisma migrate dev
```

```powershell
npx prisma generate
```

| Migration | Column in `group_members` |
|---|---|
| `20261229120000_inbox_mute` | `muted_at` |
| `20261229200000_inbox_marked_unread` | `marked_unread` |
| `20261229210000_inbox_pin` | `pinned_at` |

### Routes

All need an active member, else `404`.

| Route | Result |
|---|---|
| `GET /api/v1/users/me/inbox?search=` | Only groups whose name holds the words. Pinned chats first |
| `POST /api/v1/groups/:id/messages/unread` | Marks the chat as unread. `409` for a chat with no message |
| `GET`, `POST`, `DELETE /api/v1/groups/:id/mute` | Reads, sets, and removes the mute |
| `POST`, `DELETE /api/v1/groups/:id/pin` | Sets and removes the pin. `409` for a fourth pin |

A muted chat does not count in the header number. A pin older than `joined_at` is ignored.

Changed (in `backend/src/chat/`): `inbox.controller.ts`, `inbox.service.ts`, `inbox.service.spec.ts`, and the new `dto/inbox-query.dto.ts`. Also `prisma/schema.prisma`.

### Verify

Backend terminal, one at a time: `npm run test`, `npm run lint`, `npm run build`. After this step 794 unit tests passed, and lint and build passed (29 December 2026). The e2e tests were not run for this step.

---

## Final Folder Structure (After the UTC Connection) (ADDED)

This shows only what is **new or changed** after Part 19. `package.json` did not change.

```text
backend/
├── prisma/
│   └── seed/
│       └── client.ts                     (CHANGED: uses createPostgresAdapter)
├── src/
│   └── prisma/
│       ├── postgres-adapter.ts           (NEW: the adapter with the UTC setting)
│       ├── postgres-adapter.spec.ts      (NEW)
│       └── prisma.service.ts             (CHANGED: uses createPostgresAdapter)
└── test/
    ├── time-zone.e2e-spec.ts             (NEW: 3 tests)
    └── support/
        └── clean-database.ts             (CHANGED: uses createPostgresAdapter)
```

## Final Folder Structure (After the Real-Time Chat) (ADDED)

This shows only what is **new or changed** after Part 21. `package.json` and `package-lock.json` changed (four packages, Step 89).

```text
backend/
├── package.json                                   (CHANGED: the four chat packages, exact versions)
├── package-lock.json                              (CHANGED)
├── src/
│   ├── app.setup.ts                               (CHANGED: the chat adapter with the CORS origin)
│   ├── auth/
│   │   ├── auth.module.ts                         (CHANGED: exports TokenService)
│   │   └── token.service.ts                       (CHANGED: verifyAccessTokenWithExpiry)
│   ├── chat/
│   │   ├── chat.constants.ts                      (NEW: events, rooms, limits, messages)
│   │   ├── chat.gateway.ts                        (NEW: the /chat gateway, + spec)
│   │   ├── chat.module.ts                         (CHANGED: gateway, services, controller, exports the rooms service)
│   │   ├── chat-auth.service.ts                   (NEW: the cookie login check, + spec)
│   │   ├── chat-errors.ts                         (NEW: the three-key error replies, + spec)
│   │   ├── chat-io.adapter.ts                     (NEW: the origin rule and the packet cap, + spec)
│   │   ├── chat-payload.ts                        (NEW: the event data reader, + spec)
│   │   ├── chat-rate-limiter.ts                   (NEW: 10 messages per 10 seconds, + spec)
│   │   ├── chat-rooms.service.ts                  (NEW: the removed-member cut-off and the delete event, + spec)
│   │   ├── messages.controller.ts                 (NEW: history and delete routes, + spec)
│   │   ├── messages.service.ts                    (NEW: send, history, delete, + spec)
│   │   └── dto/
│   │       ├── chat-group.dto.ts                  (NEW)
│   │       └── send-message.dto.ts                (NEW)
│   ├── common/
│   │   ├── constants/
│   │   │   └── database-limits.ts                 (CHANGED: MAX_BIGINT_ID)
│   │   ├── interceptors/
│   │   │   ├── response.interceptor.ts            (CHANGED: the cursor page reply)
│   │   │   └── response.interceptor.cursor.spec.ts (NEW)
│   │   ├── pagination/
│   │   │   ├── cursor.ts                          (NEW: the shared cursor helper, + spec)
│   │   │   └── cursor-query.dto.ts                (NEW: before_id and limit, + spec)
│   │   └── pipes/
│   │       └── parse-big-id.pipe.ts               (NEW: bigint ids in the address, + spec)
│   └── groups/
│       ├── groups.module.ts                       (CHANGED: imports ChatModule)
│       ├── group-members.service.ts               (CHANGED: cuts the chat after a removal or a leave)
│       └── group-members.service.spec.ts          (CHANGED)
└── test/
    ├── chat.e2e-spec.ts                           (NEW: 21 tests over real connections)
    └── support/
        └── create-test-app.ts                     (CHANGED: createListeningTestApp)
```

## Final Folder Structure (After Files and Photos) (ADDED)

This shows only what is **new or changed** after Part 22.

```text
backend/
├── .env.example                                   (CHANGED: optional UPLOAD_DIR)
├── package.json                                   (CHANGED: sharp, @types/multer)
├── package-lock.json                              (CHANGED)
├── prisma/
│   ├── schema.prisma                              (CHANGED: avatarPath, coverPath)
│   └── migrations/
│       └── 20261223152000_add_profile_photo_columns/
│           └── migration.sql                      (NEW)
├── src/
│   ├── app.module.ts                              (CHANGED: FilesModule)
│   ├── storage/
│   │   ├── storage.module.ts                      (NEW)
│   │   └── storage.service.ts                     (NEW, + spec)
│   ├── files/
│   │   ├── files.constants.ts                     (NEW)
│   │   ├── file-content.ts                        (NEW, + spec)
│   │   ├── file-name.ts                           (NEW, + spec)
│   │   ├── files.service.ts                       (NEW, + spec)
│   │   ├── files.controller.ts                    (NEW)
│   │   ├── files.module.ts                        (CHANGED)
│   │   └── dto/
│   │       └── upload-file.dto.ts                 (NEW)
│   └── users/
│       ├── users.module.ts                        (CHANGED)
│       ├── users.service.ts                       (CHANGED: photo addresses, + spec)
│       └── photos/
│           ├── photo-kinds.ts                     (NEW)
│           ├── photo-image.ts                     (NEW, + spec)
│           ├── photos.service.ts                  (NEW)
│           └── photos.controller.ts               (NEW)
└── test/
    ├── group-files.e2e-spec.ts                    (NEW)
    ├── profile-photos.e2e-spec.ts                 (NEW)
    ├── users.e2e-spec.ts                          (CHANGED: the two new reply keys)
    └── support/
        ├── sample-files.ts                        (NEW)
        ├── sample-photos.ts                       (NEW)
        └── test-env.ts                            (CHANGED: the test upload folder)
```

## Final Folder Structure (After Group Closing) (ADDED)

Only the new and changed files are shown.

```text
backend/
├── src/
│   ├── common/constants/notification-types.ts     (CHANGED)
│   ├── groups/
│   │   ├── group-status.service.ts                (NEW, + spec)
│   │   ├── groups.constants.ts                    (CHANGED)
│   │   ├── groups.controller.ts                   (CHANGED, + spec)
│   │   ├── groups.module.ts                       (CHANGED)
│   │   ├── groups.service.ts                      (CHANGED, + spec)
│   │   └── leadership.service.ts                  (CHANGED)
│   ├── join-requests/
│   │   ├── join-requests.constants.ts             (CHANGED)
│   │   └── join-requests.service.ts               (CHANGED, + spec)
│   ├── notifications/notifications.service.ts     (CHANGED: comments)
│   └── sessions/
│       ├── sessions.constants.ts                  (CHANGED)
│       └── sessions.service.ts                    (CHANGED, + spec)
└── test/
    ├── group-status.e2e-spec.ts                   (NEW)
    ├── groups.e2e-spec.ts                         (CHANGED)
    ├── join-requests.e2e-spec.ts                  (CHANGED)
    └── sessions.e2e-spec.ts                       (CHANGED)
```

## Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| A chat connection gives `connect_error` with `Please log in to continue` | No `access_token` cookie reached the handshake, the token is older than 15 minutes, or the account is suspended or deleted. | Log in again. In Postman, send the cookie as a `Cookie` header, because Postman does not use its cookie jar for Socket.IO (Part 21, Step 93). The HTTP guards never run on chat (Part 21, Step 88). |
| A time written in DBeaver is read 6 hours late or early by the app | The app connection is not on UTC. Before Part 19, it used the time zone of the database server (`Asia/Dhaka`), and Prisma sends times without their zone. | Check that `prisma.service.ts`, `prisma/seed/client.ts`, and `test/support/clean-database.ts` all build the adapter with `createPostgresAdapter()`. Run `npm run test:e2e -- time-zone`. In DBeaver, write times with plain `now()`, never with `now() AT TIME ZONE 'UTC'`. |
| A chat connection fails with `400 Bad Request` in the handshake | The `Origin` header is missing or is not exactly `FRONTEND_URL`. The chat adapter refuses the handshake before it reads the login. | In the browser, open the frontend at `http://localhost:3001`. In Postman, add the header `Origin: http://localhost:3001`. |
| A chat event gives `404`, `This group does not exist`, for a group in the database | The person is not an active member (a stranger, or someone who left or was removed), or the group is removed or deleted. | Log in as an active member. This is on purpose. |
| A member stops receiving messages right after a removal | The member routes pull every connection of the removed person out of the group room and send `removed_from_group`. | This is on purpose. The person can come back only through a new join request. |
| A chat connection closes by itself after about 15 minutes, with `session_expired` | The access token ran out. The gateway closes the connection at the token's expiry time. | Call `POST /auth/refresh` (or log in again), then connect again. |
| Sending gives `429`, `Too many requests. Please try again later` | The person sent more than 10 messages in 10 seconds. Refused attempts count too. | Wait a few seconds. The counts are in memory and reset when the server restarts. |
| The history gives `400` for `before_id` | The cursor is not plain digits inside the bigint range, or the key appears twice. | Send the `next_cursor` text from the last page exactly as it came. |
| A chat message is in the database but not in the history | `deleted_at` is filled (a soft delete), or the author's account is suspended or deleted. | Check `deleted_at` in `messages` and `status` in `users` in DBeaver. This is on purpose. |
| Postman's Socket.IO tab connects as the wrong person | The tab connected again after a new login, and the `Cookie` header read the newest login. | Give each person their own Socket.IO tab, and after a new login never connect a tab that belongs to someone else. |
| A chat gateway change makes every event fail, or the HTTP filter logs `response.status is not a function` | An event was moved to `@SubscribeMessage()`, so the HTTP guards, pipes, interceptor, and filter ran on it. | Keep the chat events in `socket.on()` inside `handleConnection()` (Part 21, Step 88). |
| A file or photo upload gives `413`, `File too large` | A group file is over 10 MB, or a photo is over 5 MB. | Use a smaller file. |
| An upload gives `400`, `Please choose a file to upload` or `Please choose a photo to upload` | The form-data row is missing, is not named `file`, or its type is **Text**. | Name the key `file` and set its type to **File**. |
| An upload gives `400`, `The file content does not match its name ending` | The file was renamed. | Use the real file with its real ending. |
| A download gives `404`, `This file does not exist`, but the row exists | The person is not an active member, the file is soft deleted, or the bytes are missing from the upload folder. | Check the membership, `deleted_at`, and the server terminal. |
| A photo view gives `404`, `This photo does not exist` | No photo, or the account is suspended or deleted. | Check `status`, `avatar_path`, and `cover_path` in DBeaver. |
| TypeScript says `avatarPath` does not exist | The Prisma client is old. | Run `npx prisma generate` in `backend/`. |
| Approve gives `409`, `This group is not open` | The group is closed or archived. | The leader reopens a closed group with `POST /groups/:id/reopen`. An archived group stays archived. |
| `PATCH /sessions/:id` gives `409`, `A session that has ended cannot be edited` | The start plus the length is in the past. | This is on purpose. Create a new session. |

## Quick Cheat Sheet

| Purpose | Command or action |
|---|---|
| Run only the time zone e2e tests | `npm run test:e2e -- time-zone` |
| Run only the chat unit tests | `npm run test -- chat` |
| Run only the chat e2e tests | `npm run test:e2e -- chat` |
| Open a live chat connection (Postman, Socket.IO, client v4) | `http://localhost:3000/chat` with the headers `Origin: http://localhost:3001` and `Cookie` |
| Join a group room (Postman, event with Ack) | `join_group` with `{ "group_id": 26 }` |
| Send a chat message (Postman, event with Ack) | `send_message` with `{ "group_id": 26, "body": "Hi" }` |
| Read the chat history (Postman) | `GET http://localhost:3000/api/v1/groups/26/messages?limit=30`, then `?before_id=<next_cursor>` |
| Delete a chat message (Postman, as the author or the leader) | `DELETE http://localhost:3000/api/v1/messages/9007` |
| Check which package brings in an audit finding | `npm explain cross-spawn` |
| Upload a group file (Postman, as a member) | `POST http://localhost:3000/api/v1/groups/27/files`, form-data `file` |
| List or download group files | `GET /api/v1/groups/27/files`, `GET /api/v1/files/1/download` |
| Upload a profile or cover photo (Postman) | `PUT http://localhost:3000/api/v1/users/me/avatar` or `/cover`, form-data `file` |
| Run only the file and photo e2e tests | `npm run test:e2e -- group-files profile-photos` |
| Close, archive, or reopen a group (Postman, as the leader) | `POST http://localhost:3000/api/v1/groups/26/close`, `/archive`, or `/reopen`, no body |
| Run only the group status e2e tests | `npm run test:e2e -- group-status` |

## Rules to Never Forget

- WebSocket chat needs its own login check on connect and on every message. The HTTP guards do not cover it. The gateway handles its events with `socket.on()`, never with `@SubscribeMessage()`, so the HTTP guards, pipes, interceptor, and filter never run on chat.
- An archived group refuses every change to the group, its sessions, and its posts with `409`. A closed group still allows posts and edits, but takes no new session and no new session time.
- A group status changes only through `GroupStatusService`: `active` to `closed` or `archived`, and `closed` to `archived` or `active`. `archived` is final for a leader.
- A session that has ended cannot be edited. The server checks the saved start time and length, not the new ones.
- A test that builds a DTO with `plainToInstance()` and uses `@Type()` imports `reflect-metadata` at the top.
- Every database connection (the app, the seed, and the e2e tests) is built with `createPostgresAdapter()`, so it runs on UTC. Never build a `PrismaPg` adapter by hand.
- In DBeaver, write a time with plain `now()` or with a full time and its zone (like `2026-12-20 18:00+06`). Never write a time with no zone.
- The chat accepts a connection only from `FRONTEND_URL`, through `ChatIoAdapter` in `configureApp()`. A missing `Origin` is refused too. Never set the chat `cors` to `*`.
- The chat reads the login only from the HttpOnly `access_token` cookie. Never send a token, a password hash, or an email in any chat event or ack.
- Every chat event checks the token expiry and the account state again, and every chat read or send checks the active member row. Never cache membership in the socket.
- Every removal or leave calls the chat rooms service after its transaction, so an open connection loses the group at once. Never call it inside the transaction.
- The sender of a message comes only from the connection's session, never from the event data. Unknown keys in event data are refused.
- A message id is a bigint. It travels as text in every reply and event, uses `ParseBigIdPipe` in the address, and `MAX_BIGINT_ID` as its limit.
- Deleting a message is a soft delete. Every read of messages uses `deleted_at` empty and the `VISIBLE_AUTHOR` filter.
- The chat history uses the shared cursor helper (`before_id`, `limit`, `next_cursor` as text). A later fast-growing list reuses it, never a second copy.
- The message rate limit counts by user id and runs before any database work. Never raise it or turn it off to make a test pass.
- Pin the chat packages to exact versions that match the installed `@nestjs/core`. Never run `npm audit fix --force`, because it downgrades Prisma.
- Never put uploaded files in a public folder, and never save a file under the name the person sent.
- Check the real content of an upload, not only its name ending.
- Send a group file only after the membership check.
