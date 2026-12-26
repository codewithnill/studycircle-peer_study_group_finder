# StudyCircle — Backend Setup (NestJS + Prisma + PostgreSQL)

**Last updated:** 26 December 2026

## What Changed in This Version

This version keeps everything from v10 (Steps 1 to 50). It adds Part 10 (Steps 51 to 56): the profile routes, with the first separate update DTO, a safe id pipe, 49 new unit tests, and 24 new e2e tests. The v10 changes (Part 9: the plain `429` message and the capital-letter auth messages) are still described in Part 9. A small fix on 21 November 2026 adds Step 57: `@CurrentUser()` now uses the shared login message. Part 11 (Step 58) adds the read routes for the active subjects and levels. Part 12 (Step 59) adds creating, viewing, and editing study groups. Step 60 clears the 19 old lint warnings, so `npm run lint` now reports 0 warnings and 0 errors. Part 13 (Step 61) adds the group search (`GET /groups`) with filters, two sorts, pages, the shared `PaginationQueryDto`, and the first unit tests for the group service. Part 14 (Steps 62 to 68) adds join requests: send, cancel, list, approve, and reject, the shared `runSerializable` retry helper, and a small notification service. The approve step is the multi-table transaction with a rollback that the course asks for, and the real pending-request index was broken with a real request. Part 15 (Steps 69 to 73) adds the member routes: the member list, leave, remove a member, and hand over leadership, with one shared `LeadershipService` that locks the group row, changes both leader records together, and runs the auto-promote (or archives a group when nobody is left). The real one-leader index was broken with a real request, and a race test runs a handover and a "leader leaves" at the same moment. Part 16 (Steps 74 to 78) adds study sessions: create, edit, cancel, "Mark as completed", "I will attend", the attendance record, the group's session list, the dashboard list of upcoming sessions, and the "my groups" list for the home page, with a new `createMany()` in the notification service. Part 17 (Steps 79 to 82) adds group posts with pins and the "members can post" rule. Part 18 (Steps 83 to 85) adds the notification bell: the list, the unread count, and "mark as read". With Parts 16 and 17, all 7 notification types are saved. Part 19 (Step 86) runs every database connection on UTC, because Postman round 7 showed that every stored time was 6 hours early, and repairs the old rows of the development database. Part 20 (Step 87) adds the password strength rule for register: an uppercase letter, a lowercase letter, a number, and an English keyboard symbol, and only English keyboard characters. Part 21 (Steps 88 to 93) adds the real-time group chat: a Socket.IO gateway on `/chat` with its own login check and origin rule, rooms, live messages, the removed-member cut-off on an open connection, the history with cursor pages, the message delete, and a message rate limit.

| Type | What | Where in this file |
|---|---|---|
| ADDED | Part 10: the profile decisions (who sees a public profile, the public fields, the subject routes and the limit of 10, the year range 1 to 6, clearing fields, email and password change left out) | Part 10, Step 51 |
| ADDED | Part 10: shared field limits and text helpers for the register form and the profile form, and `MAX_INT_ID` | Part 10, Step 52 |
| ADDED | Part 10: `UpdateProfileDto`, `AddSubjectDto`, `ParseIdPipe`, the `@IsOptional()` trap, and the pipe order trap found by the e2e tests | Part 10, Step 53 |
| ADDED | Part 10: the profile service methods, the safe select lists and reply shapes, and the Serializable transaction for adding a subject | Part 10, Step 54 |
| ADDED | Part 10: `users.controller.ts` with five locked routes | Part 10, Step 55 |
| ADDED | Part 10: the new unit and e2e tests, the login helper, the Postman round 2, and the checks | Part 10, Step 56 |
| ADDED | Part 10: `@CurrentUser()` uses the shared `UNAUTHENTICATED_MESSAGE`, the guard uses a type-only import, a new decorator spec, and the dropped `auth.e2e-spec.ts` cleanup | Part 10, Step 57 |
| ADDED | Part 11: `GET /subjects` and `GET /levels` in a new `lookups` module, the decisions, the tests, and the known limits | Part 11, Step 58 |
| ADDED | Part 12: `POST /groups`, `GET /groups/:id`, and `PATCH /groups/:id`, the eight group decisions, the transaction for the leader row, the tests, and the known limits | Part 12, Step 59 |
| CHANGED | The demo controllers in `jwt-auth.guard.spec.ts` and `roles.guard.spec.ts` use `this: void`, so the 19 `unbound-method` lint warnings are gone | Part 12, Step 60 |
| ADDED | Part 13: `GET /groups` (the search), the nine search decisions, the shared `PaginationQueryDto`, `SearchGroupsDto`, the group card, why the search reads outside a transaction, the tests, Postman round 4, and the known limits | Part 13, Step 61 |
| REMOVED | The known-limit row "No group list or search yet", because Step 61 added the search | Known Limits of the Group Routes |
| ADDED | Folder tree after the group search | Final Folder Structure (After Group Search) |
| ADDED | Troubleshooting rows, cheat sheet rows, and rules for the group search | Troubleshooting, Quick Cheat Sheet, Rules to Never Forget |
| ADDED | Known limits of the profile routes | Part 10, end |
| REMOVED | Two known-limit rows (the lowercase decorator message, and the `auth.e2e-spec.ts` cookie helpers), because Step 57 settled both | Known Limits of the Profile Routes |
| REMOVED | The known-limit row "No route lists the subjects a person can pick", because Step 58 added that route | Known Limits of the Profile Routes |
| ADDED | Folder tree after the profile routes | Final Folder Structure (After Profile Routes) |
| ADDED | Folder tree after the subject and level lists | Final Folder Structure (After Subject and Level Lists) |
| ADDED | Folder tree after the group routes | Final Folder Structure (After Group Routes) |
| ADDED | Troubleshooting rows, cheat sheet rows, and rules for the profile routes | Troubleshooting, Quick Cheat Sheet, Rules to Never Forget |
| CHANGED | `register.dto.ts` now uses the shared limits and turns an empty `department` into `null` | Part 10, Step 52 |
| ADDED | Part 14: the 13 join request decisions and the small choices made while writing the code | Part 14, Step 62 |
| ADDED | Part 14: the shared `runSerializable` retry helper (Serializable transaction, up to 3 tries on `P2034`), and why it is needed | Part 14, Step 63 |
| ADDED | Part 14: the small `NotificationsService` and its module | Part 14, Step 64 |
| ADDED | Part 14: `join-requests.constants.ts`, `SendJoinRequestDto`, and `RejectJoinRequestDto` | Part 14, Step 65 |
| ADDED | Part 14: `JoinRequestsService` with send, cancel, two lists, approve, and reject, the reply shapes, and the approve transaction in order | Part 14, Step 66 |
| ADDED | Part 14: `JoinRequestsController` with six routes, `JoinRequestsModule`, and the wiring in `app.module.ts` | Part 14, Step 67 |
| ADDED | Part 14: the new unit and e2e tests, the checks, and Postman round 5 | Part 14, Step 68 |
| ADDED | Known limits of the join requests | Part 14, end |
| ADDED | Part 15: the member route decisions, `LeadershipService`, `GroupMembersService`, `HandoverLeadershipDto`, `GroupMembersController`, the tests, Postman round 6, and the known limits | Part 15, Steps 69 to 73 |
| CHANGED | The open item about breaking the two partial indexes is closed | Step 21 |
| CHANGED | The comment in `run-serializable.ts` no longer says the Serializable level replaces a row lock | Part 14, Step 63 |
| CHANGED | The known-limit rows about leaving, archiving, and members | Known Limits of the Group Routes and of the Join Requests |
| ADDED | Folder tree, troubleshooting rows, cheat sheet rows, and rules for the member routes | Final Folder Structure (After Member Routes), Troubleshooting, Quick Cheat Sheet, Rules to Never Forget |
| CHANGED | The known-limit row "Members are added only by tests for now" and the search decision row about full groups, because join requests now add members | Known Limits of the Group Routes, Part 13 decisions |
| CHANGED | The open item about breaking the two partial indexes: the pending-request index is done, the one-leader index is still open | Step 21 |
| ADDED | Folder tree after the join requests | Final Folder Structure (After Join Requests) |
| ADDED | Troubleshooting rows, cheat sheet rows, and rules for the join requests | Troubleshooting, Quick Cheat Sheet, Rules to Never Forget |
| ADDED | Part 16: the 20 session decisions, the session constants and five input shapes, `SessionsService` with the raw SQL page query for the two lists, `SessionsController` with ten routes, `createMany()` in the notification service, the "my groups" list (`MyGroupsService` and `MyGroupsController`), the tests, and the known limits | Part 16, Steps 74 to 78 |
| ADDED | Part 17: the 14 post decisions, the post constants and two input shapes, `PostsService` with the shared visibility filter and the 3-pin limit, `PostsController` with seven routes, `PostsModule` and the wiring in `app.module.ts`, the tests, and the known limits | Part 17, Steps 79 to 82 |
| ADDED | Part 18: the 11 bell decisions, `listMine()`, `countUnread()`, `markRead()`, and `markAllRead()` in the notification service, the safe payload reader, `NotificationsController` with four routes, the tests, and the known limits | Part 18, Steps 83 to 85 |
| ADDED | Folder trees, troubleshooting rows, cheat sheet rows, and rules for the sessions, the "my groups" list, the posts, and the bell | Final Folder Structure (After Sessions and My Groups, After Group Posts, After the Notification Bell), Troubleshooting, Quick Cheat Sheet, Rules to Never Forget |
| CHANGED | The rule about raw queries now allows two: the row lock and the page query of the session lists | Rules to Never Forget |
| ADDED | Part 19: every database connection runs on UTC through one shared helper, `createPostgresAdapter()`, used by the app, the seed, and the e2e tests, the one-time repair of the development database, and the new time zone tests | Part 19, Step 86 |
| CHANGED | The known-limit row about the 6-hour time shift is closed, and its troubleshooting row now explains the fix | Known Limits of the Sessions, Troubleshooting |
| ADDED | Part 20: the password strength rule for register, the two shared rules and messages in `auth.constants.ts`, the two `@Matches()` checks, the decisions, the tests, and Postman test 99 | Part 20, Step 87 |
| REMOVED | The known-limit row "Password length counts characters, but bcrypt reads only 72 bytes", because register now allows only English keyboard characters, which are one byte each | Known Limits of the Auth Layer |
| ADDED | Rules for the password rule | Rules to Never Forget |
| ADDED | Part 21: the chat decisions, the four chat packages, the origin adapter and the login check, the gateway with its events and replies, the removed-member cut-off, the history with the shared cursor helper, the message delete with the bigint id pipe, the message rate limit, the tests, Postman tests 100 to 116, and the known limits | Part 21, Steps 88 to 93 |
| CHANGED | `configureApp()` sets the chat adapter with the same allowed origin as CORS. `TokenService` gets `verifyAccessTokenWithExpiry()`, `AuthModule` exports `TokenService`, and the response interceptor sends a cursor page as `data` and `meta` | Part 21, Steps 90 and 92 |
| CHANGED | The chat note of the auth layer and its troubleshooting row now point to the built gateway | Known Limits of the Auth Layer, Troubleshooting |
| ADDED | Folder tree, troubleshooting rows, cheat sheet rows, and rules for the chat | Final Folder Structure (After the Real-Time Chat), Troubleshooting, Quick Cheat Sheet, Rules to Never Forget |
| UPDATED | The unit test count is now 569 in 56 suites (it was 477 in 43 after Step 87, 427 in 42 after Step 86, 114 in 12, 163 in 16 after Step 56, 165 in 17 after Step 57, 171 in 19 after Step 58, 185 in 21 after Step 59, 214 in 22 after Step 61, 267 in 27 after Step 68, 305 in 31 after Step 73, 378 in 36 after Step 78, 414 in 39 after Step 82, and 425 in 41 after Step 85). The e2e count is now 176 in 14 suites (it was 155 in 13 after Step 87, 152 in 13 after Step 86, 20 in 3, 44 in 4 after Step 56, 48 in 5 after Step 58, 62 in 6 after Step 59, 67 in 6 after Step 61, 85 in 7 after Step 68, 104 in 8 after Step 73, 130 in 10 after Step 78, 143 in 11 after Step 82, and 149 in 12 after Step 85) | Parts 10 to 21 |
| UPDATED | The API shape file is now `studycircle_api_shape_v6.md` | Whole file |
| UPDATED | The "What This Setup Produces" table counts the new files | What This Setup Produces |
| ADDED | Part 22: the shared file service, the group files routes, and the profile and cover photos, with `sharp` and one migration | Part 22, Steps 94 to 97 |
| ADDED | Step 98: ZIP group files and the refusal of duplicate uploads | Part 22, Step 98 |
| ADDED | Part 23: the four group rule fixes (a clear "not open" message, no edits to an archived group or an ended session) and closing, archiving, and reopening a group | Part 23, Steps 99 to 101 |
| ADDED | Folder tree after group closing | Final Folder Structure (After Group Closing) |
| ADDED | Folder tree, troubleshooting rows, cheat sheet rows, and rules for files and photos | Final Folder Structure (After Files and Photos), Troubleshooting, Quick Cheat Sheet, Rules to Never Forget |

## What This Setup Produces

StudyCircle is a peer study group finder platform maintained as one monorepo. This setup creates the NestJS backend, connects it to PostgreSQL through Prisma, and reserves folders for the planned Next.js frontend and project documentation.

| Location | Purpose | Final state |
|---|---|---|
| `backend/` | NestJS and TypeScript backend | Scaffolded, installed, runnable, connected to PostgreSQL through Prisma, with the shared API layer, one shared app setup function, the auth layer, the profile routes, the subject and level lists, the group create, view, edit, and search routes, the join request routes, the member routes (member list, leave, remove, handover, and the auto-promote), the study session routes with attendance and the dashboard list, the "my groups" list, the group post routes, the notification bell, the real-time group chat (a Socket.IO gateway, the history with cursor pages, the message delete, and a message rate limit), six feature modules and the `lookups`, `notifications`, `join-requests`, and `posts` modules, a seed script, and a test database setup for e2e tests |
| `backend/prisma/` | Prisma schema, migrations, and the seed script | 17 tables, 10 enums, 3 migrations, and `seed.ts` with 11 helper files in `seed/` |
| `backend/src/common/` | Shared fixed words, helpers, pipes, interceptor, and filter | 30 files that apply the API shape rules (15 from Part 3, 5 from Part 10: `database-limits.ts`, the text helpers, and the safe id pipe, each with its spec where it has one, 1 from Part 13: the shared `PaginationQueryDto`, 2 from Part 14: the retry helper `run-serializable.ts` and its spec, and 7 from Part 21: the cursor helper, the cursor query DTO, and the bigint id pipe, each with its spec, and the cursor test of the interceptor) |
| `backend/src/app.setup.ts` | The shared app setup | One function, `configureApp()`, used by `main.ts` and the e2e tests |
| `backend/test/` | End-to-end tests and the test database setup | 1 app setup test file, 1 database check test file, 1 auth test file, 1 users test file, 1 lookups test file, 1 groups test file, 1 join requests test file, 1 group members test file, 1 sessions test file, 1 my groups test file, 1 posts test file, 1 notifications test file, 1 time zone test file, 1 chat test file, and 6 support files in `support/` |
| `frontend/` | Planned Next.js frontend with React 19, TypeScript, and Tailwind CSS | Empty placeholder folder |
| `documentation/` | Project documentation | Contains this setup reference |
| `.git/` | Monorepo Git metadata | At the repository root only |

The backend data layer is PostgreSQL with Prisma ORM. Jest is included for tests. Unit tests need no database. E2E tests use a separate test database called `studycircle_test`. Every reply follows the API shape rules in `studycircle_api_shape_v6.md`. The four team areas are Auth & User Profiles; Groups & Search; Requests, Members & Chat; and Scheduling, Notes & Admin Panel.

## Prerequisites

Use Windows, PowerShell, and the VS Code terminal. Node.js 20 or later is required. The setup was completed with these versions:

| Tool | Version used |
|---|---:|
| Node.js | `v24.16.0` |
| npm | `12.0.2` |
| Git | `2.53.0.windows.1` |
| Nest CLI | `12.0.11` |
| TypeScript | `6.0.x` (scaffold range `^6.0.2`) |
| NestJS packages | `^12.0.1` |
| Jest | `^30.0.0` |
| PostgreSQL | `18.6` (port `5432`) |
| Prisma CLI (`prisma`) | `7.10.1` (exact) |
| Prisma Client (`@prisma/client`) | `7.10.1` (exact) |
| Prisma PostgreSQL adapter (`@prisma/adapter-pg`) | `7.10.1` (exact) |
| `pg` | `^8.23.1` |
| `@nestjs/config` | `^12.1.1` |
| `dotenv` | `^17.2.1` (dev only) |
| `class-validator` | `^0.15.1` |
| `class-transformer` | `^0.5.1` |
| `tsx` | `^4.23.15` (dev only) |
| `bcrypt` | `^6.0.0` |
| `@types/bcrypt` | `^6.0.0` (dev only) |
| `@nestjs/jwt` | `^12.0.5` |
| `@nestjs/throttler` | `^6.7.1` (`6.6.0` or newer is needed for Nest 12) |
| `cookie-parser` | `^1.4.7` |
| `@types/cookie-parser` | `^1.4.10` (dev only) |
| `supertest` | `^7.0.0` (dev only, from the scaffold) |
| `@types/supertest` | `^7.0.0` (dev only, from the scaffold) |

The three Prisma packages are pinned to the **exact** same version on purpose. See the rules at the end.

Run the required version checks as separate commands:

```bash
node --version
```

```bash
npm --version
```

```bash
git --version
```

## Step 1 — Create the Repository Folder Structure

Work from the repository root. Create the three monorepo folders before installing or scaffolding project code.

```bash
mkdir backend, frontend, documentation
```

The NestJS project must use the folder name `backend`. The `frontend/` and `documentation/` folders are reserved for later work.

## Step 2 — Add the Root .gitignore

Create and commit `.gitignore` at the repository root before creating any environment file or installing project dependencies. The `.gitignore` is committed because it is shared team configuration.

The first environment rule must block `.env` files before any `.env` can ever be created:

```gitignore
.env
.env.*
!.env.example
!.env.sample
```

The root `.gitignore` also blocks these categories:

| Category | Examples blocked |
|---|---|
| Secrets and environment files | `.env`, `.env.*`, private keys |
| Dependencies | `node_modules/`, package-manager logs |
| Build output | `dist/`, `build/`, `.next/`, `out/`, `*.tsbuildinfo` |
| Prisma and database artifacts | Generated Prisma client (`backend/src/generated/`), local database files, temporary migration files |
| Private uploads | `backend/uploads/`, `backend/private/`, upload folders |
| Test output | `coverage/`, `.nyc_output/`, coverage files |
| Logs and operating-system noise | Log files, `.DS_Store`, `Thumbs.db`, `Desktop.ini` |
| Editor and temporary files | Personal VS Code settings, `.idea/`, swap files, cache folders |

**The second ignore file, `backend/.gitignore`.** The scaffold and `prisma init` also wrote a small `backend/.gitignore`. After Part 8 (Step 44) it blocks these paths. A leading `/` ties a rule to the `backend/` folder only.

| Rule | What it blocks |
|---|---|
| `node_modules` | The installed packages |
| `.env` | The real environment file |
| `/generated/prisma` | An old Prisma output folder outside `src/`. It is not used, but the rule stays as a guard. |
| `/.agents/`, `/.claude/`, `/.windsurf/` | Prisma's helper skill folders for AI coding tools |
| `/skills-lock.json` | The list of installed skills |

**Team rule:** `.env` files are never committed. The `.gitignore` rule must exist before an `.env` file is created. If an environment file, dependency folder, build output, generated client, or private upload folder appears as an untracked item, stop and correct the ignore rules before committing.

## Step 3 — Install the NestJS CLI Globally

Install the exact Nest CLI version used for this setup:

```bash
npm install -g @nestjs/cli@12.0.11
```

A global install makes the `nest` command available machine-wide. It is a development tool, not application code stored in the repository.

Verify the CLI installation:

```bash
nest --version
```

The expected result is `12.0.11`.

## Step 4 — Create the NestJS Backend Project

From the repository root, create the project in `backend/` and prevent Nest from creating a second Git repository:

```bash
nest new backend --skip-git
```

Answer the two interactive prompts as follows:

| Prompt | Answer |
|---|---|
| Include `@nestjs/observe`? | `No` |
| Module system | `CJS (CommonJS)` |

The `--skip-git` option is required because `studycircle-peer_study_group_finder` already has `.git` at the monorepo root. Without this option, Nest creates a nested `.git` inside `backend/`. A nested repository prevents the root repository from tracking the backend normally.

The scaffold installs the backend dependencies and creates the standard source, test, configuration, and package files. The Nest 12 scaffold also includes `.oxlintrc.json`, `AGENTS.md`, `.prettierrc`, and `jest.config.ts`. These files are expected with Nest 12 even when older Nest documentation does not mention them.

## Step 5 — Configure TypeScript for Nest 12

Keep these values in `backend/tsconfig.json` from the start:

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "moduleResolution": "bundler",
    "resolvePackageJsonExports": true
  }
}
```

These are mandatory for the installed toolchain. TypeScript 6 deprecates the older `node` and `node10` module-resolution values. Nest 12's scaffold sets `resolvePackageJsonExports: true`, which requires `node16`, `nodenext`, or `bundler`. `bundler` satisfies that requirement while preserving CommonJS output for the backend.

The remaining compiler settings stay as generated by the Nest scaffold, including strict type checking, decorators, declarations, source maps, and the `dist/` output directory.

`backend/tsconfig.build.json` extends `backend/tsconfig.json` and only narrows the build root and included source files. No separate module or module-resolution change is needed there.

**The Prisma setup did not change `tsconfig.json`.** It was only changed in the scaffold commit.

## Step 6 — Run the Development Server

Move into the backend folder before running backend scripts:

```bash
cd backend
```

Start the Nest development server in watch mode:

```bash
npm run start:dev
```

`npm run start:dev` maps to `nest start --watch`. It is the correct development command for this project. `npm run dev` is not a NestJS script and does not exist in the generated `package.json`.

A successful startup includes a message similar to:

```text
Found 0 errors. Watching for file changes.
```

Open the following address in a browser. The address depends on whether Step 20 (the `/api/v1` prefix) is done yet:

| Stage | Address | Response |
|---|---|---|
| Before Step 20 | `http://localhost:3000/` | `Hello World!` |
| After Step 20 | `http://localhost:3000/api/v1` | `{"data":"Hello World!"}` |

After Step 20, `http://localhost:3000/` no longer shows the page. It shows Express's plain "Cannot GET /" page with a 404 status. This is the prefix working as planned. Only addresses that start with `/api/v1` use the standard error shape. A request to `/` never reaches the Nest router, so the exception filter does not see it.

The server remains active in watch mode until it is stopped. Press `Ctrl+C` in the terminal to stop it.

**Port note:** Next.js also defaults to port `3000`. When the frontend is added, one application must use a different port. The likely choice is to run Next.js on port `3001`.

## Step 7 — Verify the Setup

Run these checks from the repository root or the appropriate folder:

- The repository root contains `.git/`.
- `backend/` does not contain a nested `.git/` folder.
- `git status` shows the expected new project items and does not show ignored dependencies, build output, or environment files.
- The development server starts with `npm run start:dev`.
- The development log reports `Found 0 errors`.
- `http://localhost:3000/` displays `Hello World!`. (After Step 20, use `http://localhost:3000/api/v1`. It displays `{"data":"Hello World!"}`.)
- The backend build and tests can be run with the commands in the cheat sheet below.

---

# Part 2 — Database and Prisma Setup (ADDED)

**What problem this solves:** four students must build pieces that fit together. One shared database design, with rules enforced by the database itself, stops the pieces from breaking each other. It also supports the core promise of the project: students can find and manage study groups safely.

The schema itself (every table and column) is described in `studycircle_database_schema_mvp_v4.md`. The exact enum words are in `studycircle_fixed_values.md`. This part only explains how the database and Prisma are set up.

## Step 8 — Create PostgreSQL, the Databases, and the User

Install PostgreSQL (version `18.6` was used) and note the port (`5432`) and the password of the `postgres` admin user.

Create three things:

| Item | Name | Why |
|---|---|---|
| App user | `studycircle_user` | The app logs in with this user. It has **no superuser powers**, so a bug cannot damage the whole PostgreSQL server. |
| Main database | `studycircle` | Holds the real tables and data. |
| Shadow database | `studycircle_shadow` | A scratch database that Prisma uses only when creating migrations. It checks that the migration files really match the schema. Never put real data in it. |

Run this as the `postgres` admin user (for example in DBeaver). Use your own password. Never commit a real password.

```sql
CREATE USER studycircle_user WITH PASSWORD 'your_password_here';
CREATE DATABASE studycircle;
CREATE DATABASE studycircle_shadow;
GRANT ALL PRIVILEGES ON DATABASE studycircle TO studycircle_user;
GRANT ALL PRIVILEGES ON DATABASE studycircle_shadow TO studycircle_user;
```

Newer PostgreSQL versions do not let normal users create tables in the `public` schema. So connect to **each** database (`studycircle` and `studycircle_shadow`) and run this once in each:

```sql
GRANT ALL ON SCHEMA public TO studycircle_user;
```

Without this, Prisma fails with a "permission denied" error.

## Step 9 — Install the Prisma and Database Packages

Run these commands from the `backend/` folder, one at a time.

The Prisma packages are installed with `--save-exact`. That removes the `^` sign, so nobody gets a newer version by accident.

```bash
npm install --save-exact @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1
```

```bash
npm install --save-exact --save-dev prisma@7.10.1
```

```bash
npm install @nestjs/config pg
```

```bash
npm install --save-dev dotenv
```

What each package does:

| Package | Plain-English job |
|---|---|
| `prisma` | The command-line tool (generate, migrate, studio). Development only. |
| `@prisma/client` | The code the app uses to talk to the database. |
| `@prisma/adapter-pg` | Prisma 7 needs a "driver adapter". This one connects Prisma to PostgreSQL. |
| `pg` | The PostgreSQL driver that the adapter uses. |
| `@nestjs/config` | Lets NestJS read the `.env` file. NestJS does not read it by itself. |
| `dotenv` | Lets the Prisma command-line tool read the `.env` file. |

**Version warning:** never run `npm install prisma@latest`. The `latest` tag on npm now points to a Prisma 8 pre-release. It is a different tool and does not have the `prisma migrate` and `prisma generate` commands that this project uses.

If npm blocks the install scripts of Prisma, approve only the packages that need them:

```bash
npm install-scripts approve @parcel/watcher prisma @prisma/engines
```

After installing, open `backend/package.json` and check that `prisma`, `@prisma/client`, and `@prisma/adapter-pg` all show `7.10.1` with **no** `^` sign.

## Step 10 — Create the Environment Files

Create two files in `backend/`:

| File | Content | Committed? |
|---|---|---|
| `backend/.env` | Real database links with the real password | **No, never.** Blocked by `.gitignore`. |
| `backend/.env.example` | The same names with fake values | Yes. It tells teammates which variables to fill in. |

`backend/.env.example` looks like this:

```text
DATABASE_URL="postgresql://user:password@localhost:5432/studycircle?schema=public"
SHADOW_DATABASE_URL="postgresql://user:password@localhost:5432/studycircle_shadow?schema=public"
```

In `backend/.env`, replace `user` with `studycircle_user` and `password` with the real password.

Step 23 adds one more variable to both files: `SEED_ADMIN_PASSWORD`. Step 29 adds `TEST_DATABASE_URL`.

Before putting any real value in `.env`, prove that Git ignores it. Run this from the repository root. It must print the `.gitignore` rule:

```bash
git check-ignore -v backend/.env
```

## Step 11 — Create the Prisma Config File

Prisma 7 reads its settings from a file in `backend/`. The file name must be exactly `prisma.config.ts`.

```typescript
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
    shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
  },
});
```

What it says:

1. `schema` is where the schema file lives.
2. `migrations.path` is where the migration files are saved.
3. `datasource.url` is the main database link, read from `.env`.
4. `datasource.shadowDatabaseUrl` is the shadow database link, read from `.env`.

**Do not use another file name** (for example `prisma7.config.ts`). It is not the standard name, and it confuses teammates.

## Step 12 — Write the Schema File

The file is `backend/prisma/schema.prisma`. It starts with these two blocks:

```prisma
generator client {
  provider     = "prisma-client"
  output       = "../src/generated/prisma"
  moduleFormat = "cjs"
}

datasource db {
  provider = "postgresql"
}
```

Why the generator looks like this:

1. `prisma-client` is the current Prisma generator. The older `prisma-client-js` is marked as deprecated in Prisma 7.
2. `output` is required. The generated code goes into `backend/src/generated/prisma`.
3. `moduleFormat = "cjs"` says "this is a CommonJS project". NestJS in this repository uses CommonJS.
4. The `datasource` block has **no** `url`. In Prisma 7 the link comes from `prisma.config.ts`.

The generated folder is **not committed**. The root `.gitignore` blocks `backend/src/generated/`. Everyone must run `npx prisma generate` after cloning and after pulling changes to `schema.prisma`.

What the schema contains:

| Part | Summary |
|---|---|
| Models | 17: `User`, `RefreshToken`, `Subject`, `Level`, `UserSubject`, `Group`, `GroupMember`, `JoinRequest`, `StudySession`, `SessionAttendance`, `Review`, `Message`, `GroupPost`, `GroupFile`, `Notification`, `Report`, `AdminAction` |
| Enums | 10: `Role`, `UserStatus`, `Mode`, `GroupStatus`, `GroupMemberRole`, `GroupMemberStatus`, `JoinRequestStatus`, `SessionStatus`, `ReportTargetType`, `ReportStatus` |
| Names | Models are singular PascalCase. Tables and columns are snake_case (set with `@@map` and `@map`). |
| Not enums on purpose | `notifications.type`, `reports.reason`, `admin_actions.action`, `admin_actions.target_type` stay `varchar`. The code checks the allowed words later. |
| Reserved columns | `users.institution_id` and `groups.institution_id` have no relation yet. |
| Delete rules | Only `RefreshToken.user` and `UserSubject.user` use `Cascade`. Everything else uses `Restrict`, because the project uses soft deletes (`deleted_at`) and keeps history. |
| Named relations | Tables that point to `users` more than once use named relations (for example `GroupLeader`, `RemovedBy`, `ReviewedBy`). |

Check the file at any time:

```bash
npx prisma validate
```

```bash
npx prisma format
```

## Step 13 — Create the Migrations

A migration is a saved SQL file that builds or changes the tables. The files in `backend/prisma/migrations/` are committed, so everyone builds the same database.

There are two migrations:

| Migration | What it does |
|---|---|
| `20261106174645_init` | Creates all 17 tables, the enums, the foreign keys, the unique rules, and the normal indexes. It also holds **two hand-written SQL indexes** (below). |
| `20261107061259_change_delete_rules` | Changes three foreign keys from `Cascade` to `Restrict` (`session_attendance.session_id`, `reviews.session_id`, `notifications.user_id`). |

The two hand-written indexes were added at the end of the `init` migration file. Prisma cannot write this kind of index by itself (a "partial" index only covers rows that match a condition):

```sql
-- One pending join request per student per group.
CREATE UNIQUE INDEX "join_requests_one_pending_per_user_group"
ON "join_requests" ("group_id", "user_id")
WHERE "status" = 'pending';

-- Exactly one active leader per group.
CREATE UNIQUE INDEX "group_members_one_active_leader_per_group"
ON "group_members" ("group_id")
WHERE "role" = 'leader' AND "status" = 'active';
```

Why they matter: the **database itself** refuses a duplicate pending request and a second active leader, even if the code has a bug. Both rules were tested with real inserts. The database answered with error `23505` (duplicate key).

Commands (run from `backend/`):

| Purpose | Command |
|---|---|
| Create and apply a new migration | `npx prisma migrate dev --name short_name_here` |
| Apply migrations that a teammate committed | `npx prisma migrate dev` |
| Check migration status | `npx prisma migrate status` (it should say "Database schema is up to date!") |

**Migration rules:**
1. **Never edit a migration that was already applied or pushed.** Create a new migration instead.
2. Use `--create-only` only when you need to edit the SQL by hand before it runs.
3. After any migration, check that the two partial indexes still exist.

## Step 14 — Connect NestJS to the Database

Four small pieces connect the app to the database:

| File | Job |
|---|---|
| `backend/src/prisma/prisma.service.ts` | Extends the generated `PrismaClient`. It reads `DATABASE_URL` through `ConfigService`, stops with a clear error if it is missing, builds the PostgreSQL adapter, connects in `onModuleInit`, and disconnects in `onModuleDestroy`. It never prints the URL (it contains the password). |
| `backend/src/prisma/prisma.module.ts` | A `@Global()` module that provides and exports `PrismaService`. Only this module creates the database connection. Other modules just inject `PrismaService`. |
| `backend/src/app.module.ts` | Imports `ConfigModule.forRoot({ isGlobal: true })` (loads `.env`) and `PrismaModule`. |
| `backend/src/main.ts` | Calls `app.enableShutdownHooks()` so `onModuleDestroy` runs when the server stops. Then the database connection closes cleanly. This line stays in `main.ts` after Part 8, because only a real running server gets a stop signal. |

The import for the client is:

```typescript
import { PrismaClient } from '../generated/prisma/client';
```

**Do not** import it from `@prisma/client`. With the new generator, the client lives in the generated folder.

## Step 15 — Verify the Database

Run these checks:

- `npx prisma validate` says the schema is valid.
- `npx prisma migrate status` says "Database schema is up to date!".
- `npm run build` finishes with no errors (run it in `backend/`).
- `npm test` passes.
- `npm run start:dev` shows `Found 0 errors`, and `http://localhost:3000/` shows `Hello World!`. (After Step 20, use `http://localhost:3000/api/v1` instead.)
- Connect to the `studycircle` database and run these queries:

```sql
SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
```

The count should be `18` (17 tables plus Prisma's `_prisma_migrations` table).

```sql
SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE '%one_%';
```

This should list the two partial indexes.

```sql
SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY started_at;
```

This should list two migrations, both with a `finished_at` date.

- `git status` does not show `.env`, `node_modules/`, `dist/`, or anything in `src/generated/`.

---

# Part 3 — Shared API Layer and Feature Modules (ADDED)

**What problem this solves:** four students write routes at the same time. Without shared rules, each route would reply in its own shape, and one route could leak a database detail in an error. The shared layer makes every reply follow `studycircle_api_shape_v6.md`, so the frontend reads every reply the same way. It also creates the six feature folders, so each person works in a separate place.

> **Status (12 November 2026):** the code in this part is written and the Step 21 checks passed. The build has no errors, 38 unit tests pass (5 suites), the server starts with `Found 0 errors`, and the `/api/v1` reply and the 404 error shape were checked on the running server. One fix was needed: the folder `src/common/Pipes` had a capital letter and was renamed to `pipes` (see Troubleshooting). Most checks that needed a real route are now covered by the auth e2e tests (Part 8). The partial index check is still open (see the end of Step 21).

The rules for every reply are in `studycircle_api_shape_v6.md`. If the code and that file disagree, that file wins.

**The shared API layer did not change `tsconfig.json`.** The values `"module": "commonjs"` and `"moduleResolution": "bundler"` stay as they are.

## Step 16 — Install the Validation Packages

Run this from the `backend/` folder:

```bash
npm install class-validator class-transformer
```

What each package does:

| Package | Plain-English job |
|---|---|
| `class-validator` | Lets a DTO (a class that describes allowed input) carry rules, like "this must be an email". |
| `class-transformer` | Turns plain incoming data into a real DTO object. NestJS's `ValidationPipe` needs it. |

npm reports `added 5 packages`. That is the two packages above plus three small helper packages that `class-validator` needs itself. The helpers show up only in `package-lock.json`.

Check `backend/package.json` before the commit. It must show these two new lines, and no scaffold package may be missing:

```text
"class-transformer": "^0.5.1",
"class-validator": "^0.15.1",
```

Commit `package.json` and `package-lock.json` together.

npm may print a vulnerability warning after the install. **Never run `npm audit fix --force`.** It can upgrade packages across major versions and break NestJS or Prisma. Run `npm audit` and read the list first.

## Step 17 — Add the Fixed-Value Constants

The folder is `backend/src/common/constants/`. The fixed `varchar` lists (Part B of `studycircle_fixed_values.md`) become constants here. The Part A enums do not. They come from Prisma.

| File | What it holds |
|---|---|
| `notification-types.ts` | The 7 notification types, the 4 payload keys, and the `NotificationPayload` type. |
| `report-reasons.ts` | The 5 report reasons. |
| `admin-actions.ts` | The 17 admin actions, the 8 admin target types, and a table that says which target type each action uses. |
| `file-upload.ts` | The 7 allowed MIME types (6 before Step 98), the 10 MB limit, and the `isAllowedFileMimeType` check. |
| `index.ts` | One import point for all of the above. |

Rules:
1. Import the words from `src/common/constants`. Never type them by hand.
2. If a list changes, change `studycircle_fixed_values.md` and the constants file in the same pull request.
3. The table in `admin-actions.ts` is typed so that the build fails if an action has no target type. This is on purpose.

## Step 18 — Add the Shared API Helpers

All of these files are in `backend/src/common/`.

| File | What it does |
|---|---|
| `utils/case-converter.ts` | Changes object keys between camelCase and snake_case, deep inside objects and lists. It skips dates, file bytes, and streams. It drops the keys `__proto__`, `constructor`, and `prototype` (a safety rule against prototype pollution). |
| `pagination/pagination.ts` | Reads `page` and `limit`. Default limit 10, maximum 50, page at least 1 and at most 1,000,000. Builds the `meta` block. Gives services a `paginated()` helper for list replies. |
| `pipes/snake-to-camel.pipe.ts` | A global pipe. Changes the keys of the incoming body and query to camelCase. Route parameters are not changed. |
| `pipes/validation-pipe.factory.ts` | Builds the one `ValidationPipe` for the whole app. |
| `interceptors/response.interceptor.ts` | Wraps every success reply in `data`, adds `meta` for lists, turns bigint into strings, turns dates into UTC text, changes keys to snake_case, and skips file downloads. |
| `filters/all-exceptions.filter.ts` | Turns every error into the three-key error shape. Maps known database errors to friendly replies. Hides the details of server problems. |
| `utils/case-converter.spec.ts` | Jest tests for the case converter. |
| `pagination/pagination.spec.ts` | Jest tests for the pagination helper. |
| `interceptors/response.interceptor.spec.ts` | Jest tests for the response interceptor. |
| `filters/all-exceptions.filter.spec.ts` | Jest tests for the exception filter. |

**How one request moves through these files:**
1. The request arrives. Its address starts with `/api/v1`.
2. The snake-to-camel pipe changes the body and query keys to camelCase.
3. The validation pipe checks the data against the DTO.
4. The controller and the service do the work.
5. The response interceptor wraps the reply and changes its keys to snake_case.
6. If anything fails along the way, the exception filter builds the error reply.

**Validation pipe settings:**

| Setting | What it does |
|---|---|
| `whitelist: true` | Removes any field that the DTO does not list. This stops "mass assignment", where someone adds a field like `role: "admin"`. |
| `forbidNonWhitelisted: true` | Refuses the request with a 400 instead of dropping the field quietly. A DTO for a list route must therefore list `page` and `limit` (with `@IsOptional()` only). Since Part 13, a list DTO gets them by extending the shared `PaginationQueryDto`. |
| `transform: true` | Gives the controller a real DTO object after the checks pass. |
| `validationError: { target: false, value: false }` | Error objects never carry the input. A failed password check must not carry the password around. |
| `exceptionFactory` | Builds the `errors` list with snake_case field names. |

**Database errors the filter maps by default:**

| Code | Status | Message |
|---|---|---|
| `P2002` | 409 | This value is already in use |
| `P2003` | 409 | This item is still linked to other data |
| `P2025` | 404 | Not found |
| `P2034` | 409 | The server was busy. Please try again |
| Any other code | 500 | Something went wrong on our side |

The filter checks the error's name (`PrismaClientKnownRequestError`) and its code. It imports nothing from Prisma. Since Part 9 (Step 49), the filter also gives every `429` the plain sentence `Too many requests. Please try again later`. A service should still catch the cases it knows well (for example a second pending join request) and give an exact message.

**Rule for controllers:** always take the whole body or query as one DTO object, like `@Body() dto` and `@Query() dto`. Never pick one key by name, like `@Query('max_size')`.

## Step 19 — Create the Six Empty Feature Modules

Each feature gets its own folder and its own empty module. This is a modular monolith: one app and one database, split by feature inside.

| File | What it will hold later |
|---|---|
| `backend/src/auth/auth.module.ts` | Register, login, logout, refresh tokens, guards (week 2) |
| `backend/src/users/users.module.ts` | User profiles (week 2) |
| `backend/src/groups/groups.module.ts` | Groups, search, join requests, members, leadership rules (weeks 3 to 5) |
| `backend/src/sessions/sessions.module.ts` | Study sessions, "I will attend", attendance, mark as completed (week 6). Reviews come in week 10. |
| `backend/src/chat/chat.module.ts` | The WebSocket gateway and messages (weeks 6 and 7) |
| `backend/src/admin/admin.module.ts` | Dashboard, tables, moderation, activity log (weeks 9 and 10) |

Each file holds only `@Module({})` for now. Then `backend/src/app.module.ts` imports all six, next to `ConfigModule` and `PrismaModule`.

Rules for the modules:
1. Modules talk through services. If `groups` needs something from `users`, `UsersModule` exports a service and `GroupsModule` imports that module.
2. Tools that every feature needs go in `src/common/`.
3. Only `PrismaModule` makes the database connection. Other modules inject `PrismaService`.

The 3-month plan (Section 8) also names modules for posts, files, notifications, and reports. They are added in the weeks that build them.

## Step 20 — Wire the Helpers in main.ts

> **Update (Part 8, Step 45):** these lines moved out of `main.ts` into the `configureApp()` function in `backend/src/app.setup.ts`. `main.ts` now calls `configureApp(app)`, and the e2e tests call the same function. The lines and their order did not change. `app.enableShutdownHooks()` stays in `main.ts`. The text below shows the original step.

`backend/src/main.ts` switches everything on. The new lines come after `NestFactory.create(AppModule)` and before `app.listen(...)`:

```typescript
app.setGlobalPrefix('api/v1');
app.useGlobalPipes(new SnakeToCamelPipe(), createValidationPipe());
app.useGlobalInterceptors(new ResponseInterceptor());
app.useGlobalFilters(new AllExceptionsFilter());
app.enableShutdownHooks();
```

Notes:
1. The prefix is set only in one place. Since Part 8, that place is `configureApp()` in `src/app.setup.ts`. Controllers never repeat it.
2. The order of the two pipes matters. The snake-to-camel pipe must run first, because the DTO rules expect camelCase names.
3. After this step, the starter route moves from `http://localhost:3000/` to `http://localhost:3000/api/v1`.
4. CORS and the cookie reader are added together with login in Part 7 (Step 42).

## Step 21 — Verify the Shared API Layer

Run these checks:

- `npm run build` (in `backend/`) finishes with no errors.
- `npm test` passes, including the four new spec files (38 tests in 5 suites when checked on 12 November 2026).
- `npm run start:dev` shows `Found 0 errors`.
- `http://localhost:3000/api/v1` shows `{"data":"Hello World!"}`.
- `http://localhost:3000/` shows Express's plain "Cannot GET /" page with a 404 status. It is not the JSON error shape (see Step 6).
- `http://localhost:3000/api/v1/unknown` shows a 404 in the error shape (`status_code`, `message`, and an empty `errors` list).
- `git status` does not show `.env`, `node_modules/`, `dist/`, or anything in `src/generated/`.

Checks that need a real route:
- Send a body with a snake_case key. It must reach the code as camelCase and be validated. **Done:** the auth e2e test sends `academic_year` on register (Step 47).
- Send a body with a field that the DTO does not list. It must give a 400 with an `errors` item. **Done:** the auth e2e test sends `role` on register (Step 47).
- Break each of the two partial indexes (a second pending join request, a second active leader) with a real request. Check which database code comes back. The map above expects `P2002` and a 409 reply. **Done:** the pending-request index was broken with a real request in Part 14 (`P2002`, answered as `409`, with nothing extra saved). The one-leader index was broken with a real handover request in Part 15 (`P2002`, answered as `409` with `This group already has a leader. Please try again`, and the whole transaction rolled back).

---

# Part 4 — Seed Script (ADDED)

**What problem this solves:** the database is empty and no routes exist yet. Search, pagination, and the group pages cannot be tested on an empty database. The seed script fills it with fake demo data in one command, and it resets to a clean state in one command. It also makes the demo look alive, which is a Must in the 3-month plan.

> **Status (13 November 2026):** the seed script is written and checked. `npx tsc --noEmit` and `npm run build` pass with no errors. `npm run seed` passes 29 rule checks and prints the same counts on every run. Running it with `NODE_ENV` set to `production` is refused before anything is deleted. `group_files` rows are not seeded yet (see the end of Step 26).

The fixed words (statuses, modes, roles) come from `studycircle_fixed_values.md`. The tables come from `studycircle_database_schema_mvp_v4.md`. The seed uses the same words.

**The seed script did not change `tsconfig.json`.** The values `"module": "commonjs"` and `"moduleResolution": "bundler"` stay as they are. The seed files live in `backend/prisma/`, outside `src/`, so `npm run build` does not build them.

## Step 22 — Install the Seed Packages

Run these commands from the `backend/` folder, one at a time.

| Package | Type | Plain-English job |
|---|---|---|
| `tsx` | dev | Runs a TypeScript file directly, so `prisma/seed.ts` runs without a build. It does not touch `tsconfig.json`. |
| `bcrypt` | normal | Scrambles (hashes) passwords. The login code in week 2 will use it too. |
| `@types/bcrypt` | dev | Gives TypeScript the types for `bcrypt`. |

```bash
npm install --save-dev tsx
```

```bash
npm install bcrypt
```

```bash
npm install --save-dev @types/bcrypt
```

npm 12 blocks install scripts that are not approved. After the `bcrypt` install, npm warns that `bcrypt` had a blocked install script. Approve only `bcrypt`:

```bash
npm install-scripts approve bcrypt
```

npm also warns that the `esbuild` script (pulled in by `tsx`) is blocked. **Leave it blocked.** `tsx` works without it. The warning appears on each install, and that is harmless. Approve `esbuild` only if `tsx` stops working.

Check that both packages work. The first command should print the `tsx` and Node versions. The second should print `60`, the length of a bcrypt hash:

```bash
npx tsx --version
```

```bash
node -e "require('bcrypt').hash('test', 10).then(h => console.log(h.length))"
```

`bcrypt` is a runtime package, so also check the runtime audit. It should find `0 vulnerabilities`:

```bash
npm audit --omit=dev
```

The full `npm audit` lists 20 findings (4 low and 16 moderate, none high) after the review in Part 6. It listed 26 before that review. They are all in development tools. **Never run `npm audit fix --force`.** Read Step 34 before you change anything.

Before the commit, check the `package.json` diff. It must show only added lines: `bcrypt` under `dependencies`, `@types/bcrypt` and `tsx` under `devDependencies`, and `bcrypt@6.0.0` under `allowScripts`. No scaffold package may be missing. Commit `package.json` and `package-lock.json` together.

## Step 23 — Add the Seed Command and the Admin Password Variable

**1. `backend/prisma.config.ts`.** Add the `seed` line inside `migrations`, after `path`:

```typescript
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
```

Prisma 7 reads the seed command from this file. The command `npx prisma db seed` runs it. In Prisma 7, `migrate dev` and `migrate reset` do **not** run the seed by themselves. The seed runs only when you call it. Docs: https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding

**2. `backend/package.json`.** Add one line at the end of `scripts`, so that `npm run seed` works:

```json
"seed": "prisma db seed"
```

**3. `backend/.env.example`.** Add this variable with a fake value. Step 10 shows the first two lines of this file:

```text
# Demo only. The seed script uses this to set the admin password. Choose your own value in backend/.env.
SEED_ADMIN_PASSWORD="change_me_demo_only"
```

**4. `backend/.env`** (never committed). Add the same variable with your own real password of at least 8 characters. Do not reuse a password from anywhere else. The seed refuses to run when the value is missing, is the placeholder, or is shorter than 8 characters.

## Step 24 — Add the Safety Guards and the Seed Connection

Two small files in `backend/prisma/seed/`.

| File | Job |
|---|---|
| `guards.ts` | Two checks that run before anything else. `assertSafeToSeed()` refuses when `NODE_ENV` is `production`, and refuses when the host in `DATABASE_URL` is not `localhost`, `127.0.0.1`, or `[::1]`. `getAdminPassword()` reads `SEED_ADMIN_PASSWORD` and refuses a missing, placeholder, or short value. |
| `client.ts` | Builds the Prisma client for the seed with the PostgreSQL adapter. The client is imported from `src/generated/prisma/client`, never from `@prisma/client`. |

Why two guards: the seed deletes every row. The production check stops the worst mistake. The local-host check also stops a wipe of a remote or shared database when a wrong `.env` is loaded by mistake.

**The one allowed exception to the single-connection rule.** The rule says only `PrismaModule` creates the database connection. That rule is about the app code. The seed runs outside Nest, so it cannot use `PrismaService`. It builds its own client in `client.ts` and closes it at the end. No app code may copy this.

Safety rules the guards follow: error messages never print `DATABASE_URL` or the password, and a failed link check throws a new error so the original one (which can hold the link) is dropped.

## Step 25 — Add the Database Wipe

The file is `backend/prisma/seed/reset.ts`. It clears all 17 tables with one `TRUNCATE ... RESTART IDENTITY CASCADE` command. The ids start again at 1. The `_prisma_migrations` table is not listed, so the migration history stays safe. After the wipe, the file checks that the `users` table is empty and stops if it is not.

This is a justified use of raw SQL. Prisma has no single command that clears many linked tables and resets their id counters. The table names are fixed text in the code, and no user input is mixed in.

**Warning:** every seed run deletes all data in the development database, including accounts you made by hand. That is the point of "reset in one command". Never point the seed at data you want to keep.

## Step 26 — Add the Data Files

These files create the fake data. Each one has one job.

| File | What it does |
|---|---|
| `random.ts` | A small random number maker that starts from a fixed number (`SEED_NUMBER`). The same start gives the same data on every run. Change the number to get a different but still repeatable set. |
| `data.ts` | Every fake word list and setting: account settings, 3 levels, 12 subjects, names, bios, group titles, chat lines, and more. |
| `seed-users.ts` | 1 admin and 30 students. Every password is hashed with bcrypt. The demo student password is hashed once and reused, so the seed stays fast. |
| `seed-lookups.ts` | 3 levels, 12 subjects, and 2 to 4 subject interests for each student. |
| `seed-groups.ts` | 25 groups from a fixed plan, their members, and their join requests. |
| `seed-sessions.ts` | Study sessions, "I will attend" rows, and reviews. |
| `seed-chat.ts` | Chat messages and group posts. |
| `verify.ts` | Reads the finished data back and checks the project rules. It only reads. |
| `../seed.ts` | The entry file. It runs the guards, the wipe, each seed step in order, the checks, and then prints the counts. |

**What the data looks like:**

| Table | Result |
|---|---|
| `users` | 1 admin and 30 students. Emails use the reserved `.test` ending, so they can never be real. |
| `levels`, `subjects` | 3 levels (Beginner, Intermediate, Advanced) and 12 subjects. |
| `groups` | 25 groups: 20 active, 2 closed, 2 archived, and 1 removed. One is flagged. Two are full. Exam dates are in the past, in the future, or empty. Modes are a mix of online and in person. |
| `group_members` | Each group has one active leader. Some groups also have a member who left and a member who was removed. |
| `join_requests` | Requests in all four statuses. |
| `study_sessions` | Sessions in all three statuses. Online ones have a fake link on `example.com`. In-person ones have a place. |
| `session_attendance`, `reviews` | Attendance only from active members. Reviews only on completed sessions, only from members who attended. |
| `messages`, `group_posts` | Messages only from active members. Posts follow the posting and pinning rules. |
| `user_subjects` | The student interests. |

**Demo logins** (for when login is built in week 2):

| Account | Email | Password |
|---|---|---|
| Admin | `admin@studycircle.test` | The value of `SEED_ADMIN_PASSWORD` in your `.env` |
| Students | `student01@studycircle.test` to `student30@studycircle.test` | `Student@12345` (public on purpose, and safe only because the seed cannot run outside a local development database) |

**The rules the seed follows by itself.** The seed skips the app code, so it must keep the project rules on its own:

1. Every group has exactly one active leader. The group row (with `leader_id`) and the leader member row are created together in one database transaction.
2. Active members never go over `max_size`. The leader counts as a member.
3. A student has at most one pending request per group.
4. Every password is a bcrypt hash.
5. Only active members send chat messages, attend sessions, or write reviews.
6. `deleted_at` stays empty on every row.
7. Prisma Client fills `updated_at` by itself. Raw SQL would need to supply it.
8. All data is fake. No real person is used.

**Not seeded yet:** `group_files`, `refresh_tokens`, `notifications`, `reports`, and `admin_actions`. The `group_files` rows need real files on disk. The team decided that files are saved on the server disk behind one small file service. That service is built in week 7, so these rows are added then. The other four fill up when their features are built. Update the seed in week 11.

**When you change the group plan in `seed-groups.ts`:** also change `EXPECTED_GROUPS` in `verify.ts`, or the group count check fails.

## Step 27 — Run and Verify the Seed

Run from the `backend/` folder:

```bash
npm run seed
```

The expected output looks like this:

```text
seed: checks passed. wiping the development database...
seed: wipe done.
seed: verify passed. 29 checks ok.
seed: done. users 31, levels 3, subjects 12, groups 25, group members 113, join requests 109.
seed: sessions 55, attendance 149, reviews 44, messages 334, posts 26.
```

Run it a second time. Both summary lines must be **identical**, and there must be no duplicate errors. The counts stay the same until the seed number, the group plan, or the data lists change.

Then run these checks:

- `npx tsc --noEmit` prints nothing. The seed runs through `tsx`, which does not check types, so this catches mistakes that a normal run would miss.
- `npm run build` finishes with no errors.
- With `NODE_ENV` set to `production`, the seed is refused before anything is deleted. In PowerShell run these three commands one at a time. The last one clears the variable, or every later run will be refused:

```powershell
$env:NODE_ENV = "production"
```

```powershell
npm run seed
```

```powershell
Remove-Item Env:NODE_ENV
```

You can also check the leader and size rules by hand in DBeaver. Each query must return **0 rows**:

```sql
SELECT g.id, COUNT(gm.id) AS active_leaders
FROM groups g
LEFT JOIN group_members gm ON gm.group_id = g.id AND gm.role = 'leader' AND gm.status = 'active'
GROUP BY g.id
HAVING COUNT(gm.id) <> 1;
```

```sql
SELECT g.id, g.max_size, COUNT(*) AS active_members
FROM groups g
JOIN group_members gm ON gm.group_id = g.id AND gm.status = 'active'
GROUP BY g.id, g.max_size
HAVING COUNT(*) > g.max_size;
```

DBeaver shows a "123" icon on number columns. That is the column type, not a value. Look at the bottom of the result panel. It should say 0 rows fetched.

# Part 5 — Test Database (ADDED)

**What problem this solves:** the seed script wipes data in development. If tests ran on the development database, a test run could wipe the demo data, and old demo data could break a test. The permission and leadership tests (one leader per group, no duplicate pending request, a non-member gets 404) also need the real database rules, including the two hand-written partial unique indexes. A separate test database, built from the committed migrations, gives the tests a clean place with the same rules.

> **Status (13 November 2026):** the test database setup is written and checked. `npx tsc --noEmit`, `npm run build`, and `npm test` (38 tests in 5 suites) pass. `npm run test:e2e` passes 4 tests in 2 suites. The Prisma output names `studycircle_test`, and a second run says "No pending migrations". With a fake link that has no `_test` in the name, the run stops in the global setup before any database is touched. Both partial indexes exist in `studycircle_test`. The development database kept its demo data (31 users). Nothing is committed that should not be.

**Part 5 did not change `tsconfig.json`, `prisma.config.ts`, the schema, or any migration. No new packages were installed.** The test files live in `backend/test/`, outside `src/`, so `npm run build` does not build them.

**How one e2e run works:**
1. `npm run test:e2e` starts Jest with `test/jest-e2e.json`.
2. `global-setup.ts` runs once. It switches the link to the test database, runs the guard, and runs `prisma migrate deploy`.
3. `test-env.ts` runs before each test file. It switches the link again inside that test process, so the app and the test code use the test database.
4. Each test file builds its own client with `createTestPrisma()`, and `beforeEach` calls `cleanDatabase()`. Every test starts with empty tables.
5. Test files run one at a time (`maxWorkers: 1`), because they all share one database.

## Step 28 — Create the Test Database

Run this as the `postgres` admin user in DBeaver, connected to the default `postgres` database. The app user has no power to create databases.

```sql
CREATE DATABASE studycircle_test;
GRANT ALL PRIVILEGES ON DATABASE studycircle_test TO studycircle_user;
```

Newer PostgreSQL versions give schema permission per database. So connect to `studycircle_test` itself and run this once:

```sql
GRANT ALL ON SCHEMA public TO studycircle_user;
```

Without this, `prisma migrate deploy` fails with "permission denied for schema public".

The shadow database is not needed here. `prisma migrate deploy` does not use it.

Check it:

| Query (run in the database named in the first column) | Expected |
|---|---|
| `postgres`: `SELECT datname FROM pg_database WHERE datname LIKE 'studycircle%' ORDER BY datname;` | 3 rows: `studycircle`, `studycircle_shadow`, `studycircle_test` |
| `studycircle_test`: `SELECT has_schema_privilege('studycircle_user', 'public', 'CREATE');` | `true` |
| `studycircle_test`: `SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';` | `0` before the first test run |

## Step 29 — Add the Test Database Link

Add one line to the end of `backend/.env` (never committed). Use the same user and password as `DATABASE_URL`, and change only the database name to `studycircle_test`.

Add this line to `backend/.env.example` (committed), after `SHADOW_DATABASE_URL`, with fake values:

```text
# Used only by the e2e tests. The database name must end with _test. Never point this at the development database.
TEST_DATABASE_URL="postgresql://user:password@localhost:5432/studycircle_test?schema=public"
```

To print the line without the password, run this from `backend/`:

```powershell
(Select-String -Path .env -Pattern '^TEST_DATABASE_URL=').Line -replace ':[^:@]*@', ':***@'
```

To prove Git ignores the real file, run this from `backend/`:

```powershell
git check-ignore -v .env
```

## Step 30 — Add the Test Environment Helper and the Safety Guard

Two files in `backend/test/support/`.

| File | Job |
|---|---|
| `test-env.ts` | Loads `backend/.env` and copies `TEST_DATABASE_URL` into `DATABASE_URL`, inside the test process only. The app and Prisma read `DATABASE_URL`, so from then on they use the test database. It stops with a clear error when `TEST_DATABASE_URL` is missing. |
| `guard.ts` | `assertSafeTestDatabaseUrl()` stops the run unless the link passes every rule below. `getDatabaseName()` reads the database name out of a link. |

The guard rules:
1. The link must not be empty.
2. `NODE_ENV` must not be `production`.
3. The protocol must be `postgresql:` or `postgres:`.
4. The host must be `localhost`, `127.0.0.1`, or `[::1]`.
5. The database name must **end with** `_test`. A loose "contains test" rule is weaker, because a name like `latest_studycircle` would pass it.

The development database is called `studycircle`, which does not end with `_test`. So rule 5 also covers "the test database must not be the development database".

Safety rules these files follow: error messages never print the whole link (it holds the password), and a broken link throws a new error so the original one is dropped. The guard prints only the database name, which is not a secret.

## Step 31 — Add the Global Setup

The file is `backend/test/support/global-setup.ts`. Jest runs it once before all e2e tests. In this order, it:

1. Switches the link to the test database.
2. Runs the guard. **The guard must stay before the migrate command.** Nothing may touch a database before the guard says yes.
3. Prints `test setup: preparing the database "studycircle_test".` Only the name is printed.
4. Runs `npx prisma migrate deploy` inside `backend/`.

**Why `migrate deploy` and not `db push`:** `prisma migrate deploy` applies the committed migration files and does not compare or change the schema, so the test database gets exactly what the development database has, including the two hand-written partial indexes. `db push` would skip those indexes. Docs: https://docs.prisma.io/docs/cli/migrate/deploy

**Why the link reaches Prisma:** `prisma.config.ts` loads `.env` with `dotenv/config`, and `dotenv` does not replace a variable that is already set. So the test link, set by the helper, wins. This was proven by the Prisma output, which says `Datasource "db": PostgreSQL database "studycircle_test"`. Always read that line when you change the setup.

Because `migrate deploy` runs on every e2e run, a new migration from a teammate is applied to the test database by itself.

## Step 32 — Add the Test Client and the Table Cleaner

The file is `backend/test/support/clean-database.ts`.

| Function | What it does |
|---|---|
| `createTestPrisma()` | Runs the guard, then builds a Prisma client with the PostgreSQL adapter. The client is imported from `src/generated/prisma/client`, never from `@prisma/client`. |
| `assertConnectedToTestDatabase(prisma)` | Asks the database for its own name with `SELECT current_database()` and stops unless it ends with `_test`. This is the second check. The guard looks at the link text, and this looks at the database that really answered. |
| `cleanDatabase(prisma)` | Runs the second check, then reads all table names from the database (skipping `_prisma_migrations`) and clears them with one `TRUNCATE ... RESTART IDENTITY CASCADE`. The id counters start again at 1. |

**Why one `TRUNCATE`:** the delete rules use `Restrict`, so deleting table by table fails unless the order is perfect. One `TRUNCATE` over all linked tables avoids the order problem. Table names come from the database catalog, not from a person, and each name is wrapped in double quotes. Raw SQL is justified here for the same reason as in the seed: Prisma has no single command that clears many linked tables and resets their id counters.

**The second allowed exception to the single-connection rule.** Only `PrismaModule` creates the database connection in app code. The seed has its own client, and the test helpers have theirs. Tests that start the Nest app use `PrismaService` as usual. No app code may copy these.

**The seed never runs on the test database.** Each test creates only the rows it needs.

## Step 33 — Wire Jest, Add the Database Check Test, and Verify

**1. `backend/test/jest-e2e.json`.** Add three keys next to the scaffold keys. (Part 8, Step 47 adds a fourth key, `testTimeout`.)

```json
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": ".",
  "testEnvironment": "node",
  "testRegex": ".e2e-spec.ts$",
  "transform": {
    "^.+\\.(t|j)s$": "ts-jest"
  },
  "globalSetup": "<rootDir>/support/global-setup.ts",
  "setupFiles": ["<rootDir>/support/test-env.ts"],
  "maxWorkers": 1
}
```

What the new keys do: `globalSetup` runs the migrate step once, `setupFiles` switches the link before every test file, and `maxWorkers: 1` makes the files run one at a time. Without that last line, one test file could wipe another file's data.

**2. `backend/test/database-rules.e2e-spec.ts`.** Three tests prove the setup itself:

| Test | What it proves |
|---|---|
| uses a database whose name ends with `_test` | The database that answered has a test name and is not `studycircle`. |
| has both partial unique indexes | `pg_indexes` lists `group_members_one_active_leader_per_group` and `join_requests_one_pending_per_user_group`. A missing index fails loudly. |
| cleans tables and restarts ids | After `cleanDatabase`, a table is empty, and the next new row gets id 1. |

**3. Verify.** Run these from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Build | `npm run build` | No errors |
| Unit tests | `npm test` | 38 tests pass in 5 suites (111 in 12 after Part 7) |
| E2E tests | `npm run test:e2e` | The line `preparing the database "studycircle_test"`, Prisma lines that name `studycircle_test`, and 4 tests pass in 2 suites (20 in 3 after Part 8) |
| Guard stop | Set `$env:TEST_DATABASE_URL` to a fake link whose database name is `studycircle`, then run `npm run test:e2e` | The run stops in the global setup with the "does not end with" message, and no migrate output appears |

After the guard stop check, clear the variable, or every later run is refused:

```powershell
Remove-Item Env:TEST_DATABASE_URL
```

Then check the databases in DBeaver:

| Database | Query | Expected |
|---|---|---|
| `studycircle_test` | `SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';` | `18` (17 tables plus `_prisma_migrations`) |
| `studycircle_test` | `SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY started_at;` | 2 migrations, both with a `finished_at` date |
| `studycircle` | `SELECT COUNT(*) FROM users;` | Not `0`. It is `31` right after a fresh seed, and higher after manual Postman tests that register accounts (it was `33` on 19 November 2026). A count that is not `0` proves the tests never touched the development data. |

Also run `git status` from the repository root. It must not show `.env`, `node_modules/`, or anything in `src/generated/`.

**Known gap (solved in Part 8).** E2E tests used to build the app from `AppModule` and skip `main.ts`, so the `/api/v1` prefix, the global pipes, the interceptor, the filter, the cookie reader, and CORS were not active in tests. The team chose one shared setup function (option a). Since Part 8, `main.ts` and the e2e tests both call `configureApp()` from `src/app.setup.ts`, and every e2e test builds its app with `createTestApp()`. See Steps 45 and 46.

# Part 6 — Dependency Audit Review (ADDED)

**What problem this solves:** npm warns about vulnerabilities after almost every install. A teacher or a recruiter who runs `npm audit` on the repository should see a clear, explained result, not a scary number. This review also stops the wrong "fixes" that npm suggests, which can break the project.

> **Status (14 November 2026):** the review is done. The runtime audit shows 0 findings. The full audit went from 26 findings to 20 (4 low, 16 moderate, none high). After each change, the type check, the build, the 38 unit tests, and the 4 e2e tests all passed. The work was saved in two commits.

**Part 6 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, or any source file.** In `package.json`, one line was removed. `package-lock.json` changed too.

## Step 34 — Review and Reduce the Dependency Audit

**What the report showed at the start**

| Group of findings | Severity | Where it came from | Real risk |
|---|---|---|---|
| `tmp` and `undici` (about 20 advisories) | high | Only the `@nestjs/mau` package | Low. It is a development tool, and the live app never loads it. |
| `deepmerge`, `glob`, `minimatch`, and about 20 packages that depend on them | low and moderate | The Jest test tools, and the Nest CLI | Low. They run only on a developer computer during tests and builds. |

`@nestjs/mau` is the command-line tool for deploying a NestJS app with Mau, the official Nest platform for AWS. The project did not use it, so it was removed. If Mau is ever needed, its own instructions install it globally, outside the project.

**Results after each change**

| Moment | Runtime audit (`--omit=dev`) | Full audit |
|---|---|---|
| Start | 0 | 26 (6 low, 18 moderate, 2 high) |
| After removing `@nestjs/mau` | 0 | 21 (4 low, 17 moderate, 0 high) |
| After the safe `npm audit fix` | 0 | 20 (4 low, 16 moderate, 0 high) |

**The steps, in order.** Run every command from the `backend/` folder, one at a time.

1. Check the packages that run in the live app. It must say `found 0 vulnerabilities`:

```bash
npm audit --omit=dev
```

2. See the full list, and sort it into runtime and development-only:

```bash
npm audit
```

3. Find out which package needs the package in question. For `@nestjs/mau`, it showed one direct line under `backend`, so the project itself listed it:

```bash
npm ls @nestjs/mau
```

4. Preview the safe fix. This command changes nothing:

```bash
npm audit fix --dry-run
```

5. Remove the unused package:

```bash
npm uninstall @nestjs/mau
```

6. Check the `package.json` diff. It must show only one removed line, the `@nestjs/mau` line, and nothing else:

```bash
git --no-pager diff package.json
```

7. Run the four checks: `npx tsc --noEmit`, `npm run build`, `npm test`, and `npm run test:e2e`. All must pass. Commit `package.json` and `package-lock.json` together.

8. Apply the safe fix. It changed only `package-lock.json`, so `git diff package.json` printed nothing:

```bash
npm audit fix
```

9. Run the four checks again. Then run `git status`. Only `package-lock.json` should be changed. Commit that one file.

**Why `--force` stays forbidden.** The "fixes" that npm offered for the remaining findings were `jest@25.1.0` and `@nestjs/mau@0.0.6`. Jest 25 is five major versions older than the Jest 30 this project uses, and `@nestjs/mau@0.0.6` was older than the installed `0.2.9`. Both are downgrades that npm lists as fixes. They would break the tests.

**Questions to ask about every finding**

1. Is the package a runtime package or a development tool? The runtime audit answers this. Development tools are low priority.
2. Does a fix exist inside the same major version? If yes, take it with the plain `npm audit fix`, and read the `package.json` diff first.
3. Does the fix need a new major version of NestJS, Jest, or Prisma, or a downgrade? Then do **not** take it. Write it down instead.
4. Is the package used at all? An unused package should be removed, not fixed.

**What stays, and why.** The 20 remaining findings are all in the Jest tool chain (`deepmerge`, `glob`, `minimatch`). The only fix npm offers is a breaking downgrade of Jest. They stay until the Jest team releases a patched version. Run the audit again before submission, and after every big install, because the numbers change over time.

**Text for the README, under "Known issues":**

```text
Known issues: npm audit reports 20 low and moderate findings, all in the Jest test tool chain (deepmerge, glob, minimatch). They are development-only and never run in the live app (npm audit --omit=dev reports 0). The only available fix is a breaking downgrade to Jest 25, so they are kept until Jest ships a patched version.
```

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

The suspended-account answer is the same `401` as "not logged in", on purpose, so a stranger cannot tell the two cases apart. `studycircle_api_shape_v6.md` (Section 6) lists it under `401` too.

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
| `users.email` is unique across deleted rows too | A deleted person cannot register again with the same email. This needs a later schema change. |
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

Commit: `backend/.gitignore` only.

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

Commit: `src/app.setup.ts`, `src/main.ts`, `test/support/create-test-app.ts`, and `test/app.e2e-spec.ts`.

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

Commit: `test/jest-e2e.json` and `test/auth.e2e-spec.ts`.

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

Commit: the three files above.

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

Commit: `auth.service.ts`, `guards/jwt-auth.guard.ts`, `auth.controller.ts`, `auth.controller.spec.ts`, and `test/auth.e2e-spec.ts`.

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

**The schema has a small text difference.** `studycircle_database_schema_mvp_v4.md` says `academic_year` is "for example 1, 2, 3, or 4". The code allows 1 to 6. The column (`smallint`) needs no change, only the example text in the schema file.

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
| Postman | Tests 20 to 29 in `postman_manual_api_tests.md` | All pass. The screenshots are saved in `screenshots/postman_manual_api_testing/` |
| Development data | DBeaver on `studycircle`: `SELECT COUNT(*) FROM users;` | Not `0` |
| `package.json` | `git --no-pager diff package.json` | No change |

**Commits:** one for the profile code (11 files) and one for the profile tests (7 files), then one per Postman screenshot.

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

Commit: the three files above, with the subject `fix: use the shared login message in the current user decorator.`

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

Commit: the 7 files above, with the subject `feat: add read routes for the active subjects and levels.`

## Known Limits of the Subject and Level Lists

| Limit | Plain-English explanation |
|---|---|
| The lists have no paging | Every active row is sent at once. That is fine for a few dozen subjects. If the admin ever adds hundreds, add paging or a search box later. |
| No admin routes yet | Adding, editing, and hiding subjects and levels is built with the admin panel in week 9. Until then, the seed fills the lists. |

---

# Part 12 — Create, View, and Edit Study Groups (ADDED)

**What problem this solves:** this is the heart of StudyCircle. Without it, students fall back to messy social media posts that have no clear subject, no size, and no owner. Now a student can create a proper study group with a subject, a level, an exam date, a mode, and a size. Every group has exactly one leader from the first moment, only that leader can change the details, and other students see a clean group page with the seats that are still free.

> **Status (22 November 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 errors (the 19 old `unbound-method` warnings were still there, and none was in a `groups` file. Step 60 removed them the same day). `npm test` passes 185 tests in 21 suites (it was 171 in 19). `npm run test:e2e` passes 62 tests in 6 suites (it was 48 in 5), and the output names `studycircle_test`. `npm run start:dev` shows the three new `Mapped {/api/v1/groups...}` lines.

**Part 12 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.module.ts`, `app.setup.ts`, `package.json`, or `package-lock.json`.** No new packages were installed. `app.module.ts` already imported `GroupsModule`.

## Step 59 — Add the Group Routes

**The decisions:**

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Who may create a group? | Any active student. The creator becomes the leader. | The admin moderates groups and does not lead them. |
| 2 | Group size | `max_size` is a whole number from **2 to 30**, counting the leader | The example range in the schema file. 2 means the leader plus one partner. |
| 3 | Exam date | Optional. When it is sent, it must be **today or later** (by the server clock, UTC). | Search hides groups with a past exam date, so a new group with a past date would be invisible at once. |
| 4 | Location | Required for `in_person`, optional for `online` | The rule from the schema file. |
| 5 | What can the leader edit? | Every create field, with the same checks | One set of rules for both forms. |
| 6 | Size below the member count | Refused with `409` | A group must never hold more people than its size. |
| 7 | Who sees a group page? | Any logged-in user sees `active` and `closed` groups. Active members also see `archived` ones. `removed` and deleted groups give `404` to everyone. | Students must see a group before asking to join. Hidden groups give the same reply as a missing one. |
| 8 | Close or reopen a group | Not in this step | It comes with leaving, archiving, and the admin work. |

**Small defaults:** `title` up to 150 characters (required), `topic` up to 255 (optional), `description` up to 2000 (required, because the column has no size), `location` up to 255. The subject is required and the level is optional, and both must be active. Creating a group is limited to 10 calls per minute per address.

**The files:**

| File | What it does |
|---|---|
| `src/groups/groups.constants.ts` (NEW) | The text limits, the size range, and six messages. Two other messages (`This subject does not exist`, `Send at least one field to change`) are imported from `users.constants.ts`, never typed again. |
| `src/groups/dto/create-group.dto.ts` (NEW) | The `POST` body. It does **not** list `leader_id`, `status`, `is_flagged`, or `institution_id`, so the validation pipe refuses them with `400`. The exam date must match `YYYY-MM-DD` and be a real day (`@IsISO8601({ strict: true })` refuses `2026-02-30`). |
| `src/groups/dto/update-group.dto.ts` (NEW) | The `PATCH` body. Every field is optional. `title`, `subject_id`, `description`, `mode`, `max_size`, and `members_can_post` use `@ValidateIf`, so they may be missing but never `null`. `level_id`, `topic`, `exam_date`, and `location` may be cleared with `null`. |
| `src/groups/groups.service.ts` (NEW) | `createGroup`, `getGroup`, and `updateGroup`, the safe select list, the reply shape, and the rule checks. |
| `src/groups/groups.controller.ts` (NEW, + spec) | Three thin routes. `@Throttle()` lowers the create limit to 10 per minute. |
| `src/groups/groups.module.ts` (CHANGED) | Lists the controller and the service. |
| `src/groups/dto/groups-dto.spec.ts` (NEW) | 11 tests for both DTOs. |
| `test/groups.e2e-spec.ts` (NEW) | 14 e2e tests. |

**How create works:**
1. The service checks the location rule and the exam date first, before any database work.
2. Then one transaction checks that the subject and the level are active, creates the group row with `leader_id` taken from the login cookie, and creates the leader's `group_members` row (`role = leader`, `status = active`).
3. If any step fails, nothing is saved. The rule "every group has exactly one active leader" is true from the first moment.

**How edit works:** one transaction at the **Serializable** level.
1. The group is read again. A removed or deleted group gives `404`.
2. The leader is read from the database (`groups.leader_id`), never from the request. A stranger to an archived group gets `404`. Everyone else who is not the leader gets `403`.
3. The location rule uses the new value of each field, or the old value when the field was not sent. So switching to `in_person` without a location, or clearing the location of an in-person group, gives `400`.
4. The subject, the level, and the exam date are checked **only when they change**. A leader who resends an old exam date that is now in the past, or a subject the admin hid later, is not refused.
5. A new `max_size` is compared with the active member count (the leader counts too). Smaller gives `409`.
6. Serializable makes later join approvals and size changes act as if they ran one after the other, so the group can never go over its size. A collision gives `P2034`, which the filter answers with `409`.

**The reply shape (the group page):**

| Key | Meaning |
|---|---|
| `id`, `title`, `topic`, `description`, `mode`, `location`, `max_size`, `status`, `members_can_post`, `created_at` | The group's own fields |
| `exam_date` | Plain day text like `"2099-12-15"`, or `null`. It is sent as text, so no time zone can move the day. |
| `subject`, `level`, `leader` | Each as `{ id, name }`. `level` can be `null`. The leader's email is never sent. |
| `member_count` | The active members, counting the leader. Worked out with Prisma's `_count`, never stored. |
| `seats_left` | `max_size` minus `member_count`, never below 0 |
| `my_role` | The viewer's own role: `leader`, `member`, or `null`. The frontend uses it to show an "Edit" or a "Join" button. |

`is_flagged`, `institution_id`, and `deleted_at` are never sent.

**The routes** (all start with `/api/v1`, all need a login):

| Route | Success reply | Errors |
|---|---|---|
| `POST /groups` | `201`, the new group page with `my_role: "leader"` | `400` (bad field, extra field, past exam date, in-person without location), `401`, `404` (hidden or unknown subject or level), `429` (more than 10 per minute) |
| `GET /groups/:id` | `200`, the group page | `401`, `404` (unknown, a word, removed, deleted, or archived for a non-member) |
| `PATCH /groups/:id` | `200`, the new group page | `400` (bad field, empty body, past exam date, location rule), `401`, `403` (not the leader), `404`, `409` (size below the member count) |

**The tests:**

| File | Tests | What is proved |
|---|---|---|
| `src/groups/dto/groups-dto.spec.ts` (NEW) | 11 | A minimal valid body passes. Every missing required field is named. The title is trimmed, and a title of only spaces is refused. Sizes 2 and 30 pass, 1 and 31 fail. Only `online` and `in_person` pass. Only a real `YYYY-MM-DD` date passes. A subject id sent as text fails. In the edit DTO, `{}` passes the field checks, six fields refuse `null`, four fields accept `null`, and the size limits match. |
| `src/groups/groups.controller.spec.ts` (NEW) | 3 | Each route passes the logged-in person's id (never a body value), the group id, and the body to the service. |
| `test/groups.e2e-spec.ts` (NEW) | 14 | All three routes give `401` without a cookie. Create saves the group and exactly one leader row, with exactly the 17 safe keys. `leader_id`, `status`, and `is_flagged` in the body are refused and nothing is saved. The location and past-date rules give `400`. A hidden subject or level gives `404` and leaves no half-made rows. Another student sees the page with `my_role: null` and no email. Unknown, word, removed, and deleted ids give the same `404`. An archived group opens for its leader and gives `404` to others. The leader can edit, and the row really changes. An empty body gives `400`. A member and a stranger get `403` and nothing changes. A size below 3 active members gives `409`, and exactly 3 leaves `seats_left: 0`. The location rule holds when only the mode or only the location changes. An unchanged past exam date is accepted, and a new past date is refused. |

The service has no unit test of its own for create, view, and edit. Its real work is the transaction, the member count, and the hidden-group rules, and these are proved best against the real test database. (Part 13 adds `groups.service.spec.ts`, but only for the search.)

**Verify Step 59.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Lint | `npm run lint` | 0 warnings and 0 errors (since Step 60) |
| Unit tests | `npm test` | 185 tests pass in 21 suites |
| E2E tests | `npm run test:e2e` | 62 tests pass in 6 suites, and the output names `studycircle_test` |
| Real server | `npm run start:dev` | The three `Mapped {/api/v1/groups...}` lines appear |
| Postman (round 3) | Tests 30 to 39 in `postman_manual_api_tests.md` | All pass. The screenshots are saved in `screenshots/postman_manual_api_testing/` |

**Postman round 3 (22 November 2026).** Run as the seed students Anika Rahman (`student01`, id 2, the leader) and Rafi Sarker (`student02`, id 3). It created group 26 in the development database. Create gave `201` with `my_role: "leader"`, the three bad creates gave `400`, Rafi saw the group with `my_role: null` and no email, an unknown id gave `404`, Rafi's edit gave `403`, Anika's edit trimmed the title and set the size to 8 (`seats_left: 7`), an empty edit gave `400`, and DBeaver showed exactly one `group_members` row for group 26, with `role = leader`. The `409` size case needs more members, so it is covered only by the e2e test until join requests exist (week 5).

**DBeaver note:** DBeaver may show a `timestamptz` value with the UTC clock time and a `+06` label (for example `19:56:21 +06`). The stored value is right. The API shows the same moment as `19:56:21Z`, which is 01:56 in Dhaka.

Commit: the 9 files above, with the subject `feat: add create, view, and edit routes for study groups.`

## Step 60 — Remove the Old Lint Warnings

**What problem this solves:** `npm run lint` showed 19 warnings on every run. Old warnings that nobody fixes teach people to ignore the lint output, so a real new warning could be missed. Now the lint output is clean, and any new warning stands out at once.

**Where they came from.** The rule `typescript(unbound-method)` warns when a class method is passed around on its own (for example `DemoController.prototype.closed`), because a method that uses `this` breaks when it is called without its object. In `jwt-auth.guard.spec.ts` and `roles.guard.spec.ts`, the tests pass the methods of a small `DemoController` to a fake context, only so the guard can read the `@Public()` or `@Roles()` mark on them. The methods are never called, so the risk could not happen, but the rule cannot know that.

**The fix.** Each demo method now says `this: void`, for example `closed(this: void): void {}`. That tells TypeScript and the lint rule that the method never uses `this`, so passing it around on its own is safe. Only the demo classes changed. Every test is the same. Docs: https://www.typescriptlang.org/docs/handbook/2/functions.html#declaring-this-in-a-function

**Verify Step 60.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Lint | `npm run lint` | `Found 0 warnings and 0 errors.` |
| Types | `npx tsc --noEmit` | Prints nothing |
| Unit tests | `npm test` | 185 tests pass in 21 suites (no change) |

Commit: `src/auth/guards/jwt-auth.guard.spec.ts` and `src/auth/guards/roles.guard.spec.ts`.

## Known Limits of the Group Routes

| Limit | Plain-English explanation |
|---|---|
| Removing a group is not built | `removed` is set only by the admin, which comes in week 9. |
| A closed group can still be edited by its leader | An archived group is refused since Part 23. A closed group can be reopened, so its details stay editable. |
| "Today" means the server's UTC date | Late at night in Bangladesh (UTC+6), UTC can still be yesterday, so the check is a little kind and never unfair. |
| The leader's name is shown to every logged-in user | Only the name and id, the same as a public profile. The email is never sent. |
| The admin cannot open a removed group yet | Admin views come in week 9. |
| Members come in only through approved join requests | Part 14 added approve, and Part 15 added leaving, removing, handing over, and the auto-promote. Some e2e tests still add members straight in the test database. |

---

# Part 13 — Group Search (ADDED)

**What problem this solves:** this is the core promise of StudyCircle. A student who needs a study partner should not scroll through social media posts. Now a student can search the open groups by subject, level, exam window, mode, and place, sort them by the nearest exam or the newest, and page through the results. Groups whose exam has passed, and closed or hidden groups, never show up. When nothing matches, the reply is an empty list, so the frontend can show a "Create your own group" button instead of a dead end.

> **Status (22 November 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors. `npm test` passes 214 tests in 22 suites (it was 185 in 21). `npm run test:e2e` passes 67 tests in 6 suites (it was 62 in 6), and the output names `studycircle_test`. `npm run start:dev` shows the new `Mapped {/api/v1/groups, GET}` line. Postman round 4 (tests 40 to 48) passed.

**Part 13 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.module.ts`, `app.setup.ts`, the validation pipe, `package.json`, or `package-lock.json`.** No new packages were installed. No new index was added.

## Step 61 — Add the Group Search

**The decisions:**

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route path | `GET /api/v1/groups` | Plural nouns (API shape, Section 5). It does not clash with `GET /groups/:id`, which needs an id after it. |
| 2 | Which groups appear? | Only `active` groups that are not deleted. `closed`, `archived`, and `removed` are hidden. | The fixed values file (A4) says only `active` is shown in search. A closed group can still be opened by its id. |
| 3 | Full groups | Shown, with `seats_left: 0` | A student can still see that the group exists. Sending a join request to a full group is refused with `409` (Part 14). |
| 4 | Exam date filter | A range: `exam_from` and `exam_to`, either one or both, as `YYYY-MM-DD`. The same day in both means "exactly this day". A first day after the last day gives `400`. | One shape covers "before", "after", "between", and "on". |
| 5 | Location filter | "Contains", ignoring upper and lower case | Places are typed freely, for example "Dhaka University" and "dhaka". |
| 6 | No exam date in "exam soonest" | Goes last | A skill group has no deadline, so it is the least urgent. |
| 7 | Tie-break | The group `id` (ascending for `exam_soonest`, descending for `newest`) | Two groups with the same date always come in the same order, so pages never repeat or skip a group. |
| 8 | Hidden subjects or levels | Not checked | A group keeps showing if its subject is hidden later, the same as on the group page. |
| 9 | Days to exam | Not sent. The frontend works it out from `exam_date` with the student's own local day. | The server's UTC day can be one day behind Bangladesh late at night. Seats left is sent, because it needs the member count. |

**The files:**

| File | What it does |
|---|---|
| `src/common/pagination/pagination-query.dto.ts` (NEW) | The shared `PaginationQueryDto`: `page` and `limit` with `@IsOptional()` only, typed `unknown`. Every list route's query DTO extends it. A bad value is fixed later by `getPaginationParams()`, never refused (API shape, Section 4). |
| `src/groups/dto/search-groups.dto.ts` (NEW) | `SearchGroupsDto extends PaginationQueryDto`. It lists `q`, `subject_id`, `level_id`, `mode`, `location`, `exam_from`, `exam_to`, and `sort`. Any other key gives `400`. |
| `src/groups/groups.constants.ts` (CHANGED) | One new message: `The first exam day cannot be after the last exam day`. |
| `src/groups/groups.service.ts` (CHANGED) | `GROUP_CARD_SELECT`, the `GroupCard` reply shape, `toGroupCard()`, and `searchGroups()`. |
| `src/groups/groups.controller.ts` (CHANGED) | `GET /groups` with `@Query() dto: SearchGroupsDto`. It passes no person id, because the search shows the same groups to every logged-in student. |
| `src/groups/groups.service.spec.ts` (NEW) | 17 unit tests for the search. |
| `src/groups/groups.controller.spec.ts` (CHANGED) | 1 new test (4 in total). |
| `src/groups/dto/groups-dto.spec.ts` (CHANGED) | 11 new tests for `SearchGroupsDto` (22 in total). |
| `test/groups.e2e-spec.ts` (CHANGED) | 5 new search tests, and the "no cookie" test now covers 4 routes (19 in total). |

**How the query values are read.** Every value in the address arrives as text, and the validation pipe has no automatic number conversion. So `SearchGroupsDto` cleans each value with `@Transform()` before the checks run:

| Value | Cleaning | Result |
|---|---|---|
| `subject_id`, `level_id` | Plain digits (up to 10) become a number. Anything else stays as it is. | `"5"` becomes `5`. A word, `5.5`, `-1`, `0`, a number above `MAX_INT_ID`, or a repeated key gives `400` with the field named. |
| `q`, `location` | `trimToNull`: outer spaces removed, empty text becomes `null` | An empty box means "no filter". Longer than 100 (`q`) or 255 (`location`) characters gives `400`. |
| `mode`, `exam_from`, `exam_to`, `sort` | `""` becomes "missing" | `?mode=` means "no filter". `mode` must be `online` or `in_person`. The dates must be real `YYYY-MM-DD` days. `sort` must be `newest` or `exam_soonest`. |

A JSON body is different: there, `"5"` written as text is still refused (`CreateGroupDto`). Only the query cleans text into numbers.

**How the search works:**
1. `getPaginationParams()` cleans `page` and `limit`.
2. A first exam day after the last one gives `400` before any database work.
3. The filter always holds `deletedAt: null`, `status: active`, and "no exam date, or an exam date on or after today (UTC)". The past-exam rule lives inside the query, so no timed job is needed.
4. Each filter that was sent is added. `q` looks in the title or the topic, and `q` and `location` use `contains` with `mode: insensitive`. A filter that is missing is `undefined`, and Prisma skips it.
5. The sort is `[createdAt desc, id desc]` for `newest` (the default), or `[examDate asc with nulls last, id asc]` for `exam_soonest`.
6. The total count and the page of rows are read with `Promise.all`, with the same filter.
7. Each row becomes a card, and `paginated()` wraps the page with its `meta` block.

**Why the search reads outside a transaction.** The first version read the count and the page in one transaction, so both reads would see the same moment. The e2e run then printed `DeprecationWarning: Calling client.query() when the client is already executing a query`. A trace (`$env:NODE_OPTIONS="--trace-deprecation"`) showed the cause inside Prisma itself: Prisma 7 splits one query that asks for linked data (here `subject`, `level`, `leader`, and the member `_count`) into several small SQL queries and starts them together. Inside a transaction, all of them must share one connection, so the `pg` driver warns, and `pg` 9 will refuse it. `GET /groups/:id` never had the warning, because it reads the same linked data outside a transaction. So the search reads outside a transaction too. The cost: if a group is created in the split second between the two reads, `total` can be off by one for that one reply. The next search is right again. Docs: https://www.prisma.io/docs/orm/prisma-client/queries/transactions

**The reply (one group card):**

| Key | Meaning |
|---|---|
| `id`, `title`, `topic`, `mode`, `location`, `max_size`, `created_at` | The group's own fields |
| `exam_date` | Plain day text like `"2026-12-20"`, or `null` |
| `subject`, `level`, `leader` | Each as `{ id, name }`. `level` can be `null`. No email. |
| `member_count`, `seats_left` | The active members (the leader counts), and the free seats, never below 0 |

A card holds the `description` (added on 24 December 2026), so a student can tell apart groups with the same subject and topic. It has no `status` (always `active` here), no `my_role`, and no `is_flagged`. The list reply is `{ "data": [cards], "meta": { "page", "limit", "total", "total_pages" } }`. No match gives `{ "data": [], "meta": { ..., "total": 0, "total_pages": 0 } }`, which is not an error.

**The route** (starts with `/api/v1`, needs a login, default limit 100 per minute):

| Route | Success reply | Errors |
|---|---|---|
| `GET /groups` | `200`, a page of group cards with `meta` | `400` (bad filter, unknown key, first exam day after the last), `401` |

**The tests:**

| File | Tests | What is proved |
|---|---|---|
| `src/groups/dto/groups-dto.spec.ts` (CHANGED) | 11 new | An empty query passes. `"5"` becomes `5` for both id filters. A word, a decimal, a negative number, `0`, a number too big, and a repeated key are refused. Empty values mean "no filter". The search text is trimmed and limited to 100 characters. Only the two modes, real exam days, and the two sorts pass. `page` and `limit` are never refused. |
| `src/groups/groups.service.spec.ts` (NEW) | 17 | The exact filter (active, not deleted, no past exam) for the count and the page. Both sorts with the tie-break. The default page, a later page, and a fixed bad page and limit. Each filter. A bad exam range is refused without asking the database. The cards, `seats_left` never below 0, `null` exam dates, the empty page, and the safe card fields (no description, the leader with no email, only active members counted). The fake database has no `$transaction`, so a test fails if the search ever starts one again. |
| `src/groups/groups.controller.spec.ts` (CHANGED) | 1 new | The whole query reaches the service as one object, with no person id. |
| `test/groups.e2e-spec.ts` (CHANGED) | 5 new | Only the active, live groups with no past exam appear (closed, archived, removed, deleted, and past-exam groups are hidden), as cards with exactly the 13 safe keys, a full group with `seats_left: 0`, and no email. Each filter narrows the list, including text that ignores case and empty values. Newest first, nearest exam first (no exam date last), the id tie-break, three pages that hold every group exactly once, and a page past the end. No match gives an empty list. A bad exam range, a word as an id, and an unknown key give `400`. |

The e2e search tests make their groups straight in the test database with a small `seedGroup()` helper, because the create route refuses a past exam date and a closed status on purpose, and the sort tests need fixed creation times.

**Verify Step 61.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Lint | `npm run lint` | `Found 0 warnings and 0 errors.` |
| Unit tests | `npm test` | 214 tests pass in 22 suites |
| E2E tests | `npm run test:e2e` | 67 tests pass in 6 suites, the output names `studycircle_test`, and no `DeprecationWarning` line appears |
| Real server | `npm run start:dev` | The `Mapped {/api/v1/groups, GET}` line appears |
| Postman (round 4) | Tests 40 to 48 in `postman_manual_api_tests.md` | All pass. The screenshots are saved in `screenshots/postman_manual_api_testing/` |

**Postman round 4 (22 November 2026).** Run as the seed student Anika Rahman (`student01`). No data was changed. With the seed data and group 26, the search showed 13 groups on 2 pages, group 26 first. `subject_id=2` gave 3 Algorithms groups. `sort=exam_soonest&limit=20` gave the nearest exam first and the 3 groups with no exam date last. `q=quantum` gave an empty list. A bad exam range, `subject_id=abc`, and `status=removed` gave `400`, and a search after logout gave `401`. These numbers change as exam dates pass, because past-exam groups drop out of the search.

## Known Limits of the Group Search

| Limit | Plain-English explanation |
|---|---|
| `total` can be off by one for a moment | The count and the page are two reads outside a transaction (see "Why the search reads outside a transaction"). A group created between them can change `total` for that one reply. |
| No search index | `contains` with `insensitive` scans the rows. That is fine for a few hundred groups. Add a PostgreSQL text index (for example `pg_trgm`) if the table grows large. |
| `%` and `_` in the search text act as wildcards | They are passed to PostgreSQL as part of a `LIKE` pattern. The value is still sent separately from the SQL, so it is safe. At worst, the search matches more groups. |
| No filter for "only groups with free seats" | Full groups are shown on purpose. Add a filter later if students ask for it. |
| "Today" means the server's UTC date | Late at night in Bangladesh, a group whose exam was "yesterday" in Dhaka can still show for a few hours. |
| No match score | Sorting by how many filters match is a Stretch item in the plan. |

---

# Part 14 — Join Requests (ADDED)

**What problem this solves:** a student who finds a group must be able to ask to join, and the leader must be able to say yes or no, and say why. Without this, students go back to chat messages where nobody tracks who asked, and a group can grow bigger than planned. Now every join goes through one request. The leader decides. A rejected student gets a reason. The group can never go over its size, even when two approvals arrive at the same moment.

> **Status (22 November 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors. `npm test` passes 267 tests in 27 suites (it was 214 in 22). `npm run test:e2e` passes 85 tests in 7 suites (it was 67 in 6), and the output names `studycircle_test`. Postman round 5 (tests 49 to 60) was run, with DBeaver rows for the success and the rollback of the approve transaction.

**Part 14 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.setup.ts`, `package.json`, or `package-lock.json`.** No new packages were installed. The only existing file that changed is `app.module.ts`, which now imports `JoinRequestsModule`. The new module and the notifications module are new folders in `src/`.

## Step 62 — The Join Request Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route paths | Six routes, listed in Step 67 | Routes that start from a group or from "me" show whose requests they are. The action routes only need the request's own number, because each request belongs to one group. |
| 2 | Notifications | Build a small `NotificationsService` now. It only saves one row in `notifications`, inside the same transaction as the action. The bell list and "mark as read" stay in week 8. | The plan asks for the notification service early. A row saved inside the transaction is never lost, and never exists for an action that failed. |
| 3 | Text limits | The student's message is optional, trimmed, up to 500 characters. The reject reason is required, trimmed, 3 to 500 characters. | Both columns are `varchar(500)`. The 3-character minimum blocks an empty answer like "." or "no". |
| 4 | A full group | Sending a request to a full group gives `409`. Approve checks the count again inside its transaction. A request that was pending before the group filled stays pending, and the leader can still reject it. | A request that can never be approved only makes the student wait. A waitlist is in the "Later" list. |
| 5 | Who can send | Any logged-in student, for an `active`, not deleted group. An active member (the leader too) gets `409`. A closed, archived, removed, deleted, or unknown group gives `404`. A person who left or was removed may ask again. | The same `404` for every hidden group follows the API shape rules. Asking again was decided on 13 November. |
| 6 | What a student sees | `id`, `group_id`, `group_title`, `status`, `message`, `review_note` (only when rejected), `reviewed_at`, `created_at`. Never `reviewed_by`. | The student already knows the leader from the group page. |
| 7 | Permissions | A non-member gets `404`. A member who is not the leader gets `403` with the same message as `PATCH /groups/:id`. Cancelling someone else's request gives `404`. A request that is no longer pending gives `409`. | Private group data is never confirmed to strangers. A member may see the group, so `403` is honest. |
| 8 | Status words | Imported from the generated Prisma client. The three notification types are imported from `src/common/constants`. | One spelling everywhere, so a typo fails while the code is checked. |
| 9 | A person who rejoins | Approve reuses the old `group_members` row: `active`, role `member`, `joined_at` set to now, `left_at` and `removed_by` cleared. | Fixed values file, A6, rule 1: one row per person per group. A new `joined_at` puts the person at the back of the line for auto-promote. |
| 10 | A second pending request | The code does not check first. The insert goes to the database, the partial unique index refuses it with `P2002`, and the service turns that into `409` with an exact message. | Two clicks at the same moment can both pass a code check. Only the database rule is safe. It also lets a real request break the index. |
| 11 | Retry | One shared helper, `runSerializable`, tries up to 3 times after a collision (`P2034`), then the shared filter answers `409`. | Part B (handover and leave) reuses it. |
| 12 | Rate limit | Sending: 10 per minute. The other routes use the default of 100. | The same as group create. Only the leader can call approve and reject, so they need no tighter limit. |
| 13 | The course screenshot | A success and a rollback of the approve transaction, each with the database rows in DBeaver. An e2e test also sends two approvals for the last seat at the same moment. | The rollback is a full group. The race test proves the group never goes over its size. |

**Small choices made while writing the code:**

1. Approve and reject answer a stranger with `404` and the request message (`This join request does not exist`), not the group message, because these routes use the request's number.
2. The leader's list shows the student's `id`, `name`, `department`, and `academic_year` only, the same safe fields as a public profile. It never shows an email.
3. The leader's list and approve hide a suspended or deleted student, the same way public views do (API shape rules, Section 7).
4. Approve on a group that is not `active` (for example closed) gives `409` with the message `This group is not open` (Part 23), because no new person may come in.
5. The leader check runs before the "already answered" check, so a stranger can never learn the status of a request.

## Step 63 — The Shared Retry Helper

**The problem:** the leader may approve two students at the same moment (two tabs, or two fast clicks) when only one seat is left. Both approvals count "1 seat left" and both add a member. The group goes over its size. This kind of bug is called a **race condition**. The exact form here is **write skew**: each transaction reads the same number, makes a decision that is right on its own, and saves its change. Together the two changes break the rule.

**The fix:** the **Serializable** isolation level. It makes PostgreSQL act as if transactions ran one after the other. When two of them touch the same data, PostgreSQL lets one finish and cancels the other (a serialization failure). Prisma shows this as error `P2034`. The cancelled one is run again from the start, and on the second run it reads fresh numbers. This is called optimistic concurrency control: nothing is locked first, the database checks at the end, and the work is repeated when there was a clash. The other way, pessimistic locking (`SELECT ... FOR UPDATE`), needs raw SQL, which the project avoids.

Docs: https://www.postgresql.org/docs/current/transaction-iso.html and https://www.prisma.io/docs/orm/prisma-client/queries/transactions

| File | What it does |
|---|---|
| `src/common/database/run-serializable.ts` (NEW) | `runSerializable(prisma, work)` runs `work` inside a `$transaction` at the Serializable level. On `P2034` it waits a short, growing, slightly random time and runs the whole work again, up to 3 tries in total (`SERIALIZABLE_MAX_ATTEMPTS`). Any other error goes straight to the caller. After the last try, the `P2034` error goes to the caller too, and the shared filter answers `409`, `The server was busy. Please try again`. `isTransactionConflict()` checks the error's name and code, the same way the shared filter does, so a fake error works in a test. |
| `src/common/database/run-serializable.spec.ts` (NEW) | 9 tests with a fake connection: one try at the Serializable level, one retry then success, giving up after 3 tries, no retry after a normal error, no retry after another Prisma error, a custom maximum, and the check function on its own. |

**Why the whole work runs again:** every count and check inside it reads fresh data on each try. A second try never reuses a number from the first try, so the group can never go over its size.

**Where it is used:** approve and reject (Step 66). `updateGroup` in the groups service still uses its own Serializable transaction without a retry. Part 15 uses the helper for leave, remove, and handover, and adds a row lock (`SELECT ... FOR UPDATE`) in one small raw query, because the schema asks for it (Section 3, safety rule 2). The lock and the Serializable level work together there (Step 70).

## Step 64 — The Notification Service

| File | What it does |
|---|---|
| `src/notifications/notifications.service.ts` (NEW) | `create(input, client)` saves one row in `notifications`. `client` is the transaction of the caller, so the row is saved together with the action and rolls back with it. Without a client, the normal connection is used. The payload is copied key by key (`group_id`, `group_title`, `message`, `related_id`), so no extra key can reach the column. `read_at` stays empty. |
| `src/notifications/notifications.module.ts` (NEW) | Provides and exports the service. It has no routes yet. The bell list and "mark as read" come in week 8. |
| `src/notifications/notifications.service.spec.ts` (NEW) | 3 tests: the row goes through the normal connection when there is no transaction, it goes through the given transaction and never through the normal connection, and an extra payload key is never saved. |

The notification types and the payload shape already existed in `src/common/constants/notification-types.ts`. Part 14 uses three types: `join_request_received` (to the leader), `join_request_approved` and `join_request_rejected` (to the student). The reject message includes the leader's reason. Email can plug in here later without changing the features that call the service (the plan, Section 8, rule 6).

## Step 65 — The Constants and the Two Input Shapes

| File | What it does |
|---|---|
| `src/join-requests/join-requests.constants.ts` (NEW) | The limits (`JOIN_REQUEST_MESSAGE_MAX_LENGTH` 500, `REJECT_REASON_MIN_LENGTH` 3, `REJECT_REASON_MAX_LENGTH` 500) and five messages, each written once. |
| `src/join-requests/dto/send-join-request.dto.ts` (NEW) | The `POST /groups/:id/join-requests` body. Only `message`, optional. `trimToNull` turns `""` or spaces into `null`. It does not list `group_id`, `user_id`, or `status`, so the validation pipe refuses them with `400`. |
| `src/join-requests/dto/reject-join-request.dto.ts` (NEW) | The `POST /join-requests/:id/reject` body. Only `reason`, required. `trimText` removes the outer spaces first, so `"  no  "` counts as 2 characters and is refused. The client sends `reason`. The service saves it in the `review_note` column. |
| `src/join-requests/dto/join-requests-dto.spec.ts` (NEW) | 10 tests for both shapes. |

**The messages:**

| Constant | Text | Status |
|---|---|---|
| `JOIN_REQUEST_NOT_FOUND_MESSAGE` | `This join request does not exist` | `404` |
| `ALREADY_MEMBER_MESSAGE` | `You are already a member of this group` | `409` |
| `GROUP_FULL_MESSAGE` | `This group is full` | `409` |
| `DUPLICATE_PENDING_MESSAGE` | `You already have a pending request for this group` | `409` |
| `REQUEST_ALREADY_ANSWERED_MESSAGE` | `This request has already been answered` | `409` |

The group messages (`This group does not exist`, `Only the group leader can do this`) are imported from `groups.constants.ts`, never typed again.

## Step 66 — The Join Requests Service

`src/join-requests/join-requests.service.ts` (NEW) holds every rule. The controller stays thin.

**The methods:**

| Method | What it does |
|---|---|
| `sendRequest(groupId, userId, dto)` | One transaction at the default level: the group must be `active` and not deleted (`404`), the person must not be an active member (`409`), the group must have a free seat (`409`), then the pending request is created and the leader's notification is saved. There is no "already pending?" check. The index refuses a duplicate, and the service turns `P2002` into `409` with `DUPLICATE_PENDING_MESSAGE`. Any other error goes on unchanged. The finished request is read back after the transaction. |
| `cancelRequest(requestId, userId)` | Finds the request by its id **and** the student's id together, so someone else's request gives `404`. Then `updateMany` changes it to `cancelled` only while it is still `pending`. A count of 0 means it was answered a split second earlier, and the answer is `409`. One database command does the check and the change, so no transaction is needed. |
| `listMyRequests(userId, query)` | The student's own requests, newest first, with the page numbers. The reason is shown only on a rejected request. |
| `listGroupRequests(groupId, userId, query)` | The leader's list: only `pending` requests, oldest first, only for active, not deleted students. A member who is not the leader gets `403`. A non-member gets `404`. |
| `approveRequest(requestId, userId)` | One `runSerializable` transaction: load the request and its group and check the leader, check that the student's account is active, check that the group is `active`, count the active members and compare with `max_size`, add the member with `upsert`, set the request to `approved` with `reviewed_by` and `reviewed_at`, and save the student's notification. If any step fails, nothing is saved. |
| `rejectRequest(requestId, userId, dto)` | One `runSerializable` transaction: the same loader, then `rejected` with the reason in `review_note`, and the student's notification. It never adds a member. |

**The shared checks:**

| Private method | What it does |
|---|---|
| `loadRequestForLeader` | Finds the request, then its group (a removed or deleted group acts as missing), then runs `assertLeader`, then checks that the request is still `pending`. The leader check runs first, so a stranger never learns the status. |
| `assertLeader` | The leader passes. An active member gets `403`. Everyone else gets `404` with the message the route chose. The leader is read from the database, never from the request. |
| `findActiveMembership`, `countActiveMembers` | Small reads that work inside a transaction. |
| `readStudentView`, `readLeaderView` | Read the finished request **after** the transaction. A query with linked fields inside a transaction made the `pg` driver print a warning in Part 13, so the transactions here read only plain columns. |

**The two reply shapes** (the response interceptor changes the keys to snake_case):

| Shape | Keys | Used by |
|---|---|---|
| Student view | `id`, `group_id`, `group_title`, `status`, `message`, `review_note`, `reviewed_at`, `created_at` | send, cancel, the student's own list |
| Leader view | `id`, `status`, `message`, `review_note`, `reviewed_at`, `created_at`, `student` (`id`, `name`, `department`, `academic_year`) | the group's list, approve, reject |

Every field is written out by hand in two mapping functions, so a field added to a query later never reaches a reply by accident. `reviewed_by` is never sent. No reply holds an email.

**The approve transaction, in order:**

1. The retry helper starts a Serializable transaction.
2. The request, its group, and the leader check.
3. The student's account must still be active.
4. The group must be `active`.
5. The active members are counted. At or above `max_size` stops the transaction with `409` (the rollback).
6. The member row is created, or the old row is reused (decision 9).
7. The request becomes `approved`.
8. The student's notification is saved.
9. Commit. If PostgreSQL reports a collision, steps 1 to 8 run again.

## Step 67 — The Controller, the Module, and the Wiring

| File | What it does |
|---|---|
| `src/join-requests/join-requests.controller.ts` (NEW) | `@Controller()` with no name, because the routes live under `groups`, `users`, and `join-requests`. Six thin routes. `@CurrentUser()` gives the logged-in person. `ParseIdPipe` checks every id in the address. The action routes use `@HttpCode(HttpStatus.OK)`, so they answer `200`, not `201`. No route has `@Public()`. |
| `src/join-requests/join-requests.module.ts` (NEW) | Imports `NotificationsModule`. Lists the controller and the service. |
| `src/app.module.ts` (CHANGED) | Imports `JoinRequestsModule`. |

**The routes** (all start with `/api/v1`, all need a login):

| Route | Success reply | Errors |
|---|---|---|
| `POST /groups/:id/join-requests` | `201`, the student view | `400` (extra field, message over 500 characters), `401`, `404` (group not open or unknown), `409` (already a member, group full, already pending), `429` (more than 10 per minute) |
| `GET /groups/:id/join-requests` | `200`, a page of the leader view with `meta` | `401`, `403` (member, not the leader), `404` (non-member or unknown group) |
| `GET /users/me/join-requests` | `200`, a page of the student view with `meta` | `401` |
| `POST /join-requests/:id/approve` | `200`, the leader view | `401`, `403`, `404`, `409` (answered, group full or not open, or busy) |
| `POST /join-requests/:id/reject` | `200`, the leader view | `400` (no reason, too short, too long), `401`, `403`, `404`, `409` |
| `POST /join-requests/:id/cancel` | `200`, the student view | `401`, `404` (not the student's request), `409` (already answered) |

`users/me/join-requests` uses `me`, so the id always comes from the login cookie. The sending limit is set with `@Throttle({ default: { limit: 10, ttl: 60_000 } })`.

## Step 68 — Tests and Verify Part 14

**Unit tests** (`npm test`): 267 tests in 27 suites.

| File | Tests | What is proved |
|---|---|---|
| `src/common/database/run-serializable.spec.ts` | 9 | See Step 63. |
| `src/notifications/notifications.service.spec.ts` | 3 | See Step 64. |
| `src/join-requests/dto/join-requests-dto.spec.ts` | 10 | The message is optional and trimmed, `""` and spaces become `null`, 500 passes and 501 fails, a message that is not text fails. The reason is required, trimmed, 3 to 500, and must be text. |
| `src/join-requests/join-requests.service.spec.ts` | 25 | Send (saves a pending request and tells the leader, `null` message, `404` for a group that is not open, `409` for a member and the leader, `409` for a full group, `P2002` becomes the exact `409`, another error passes on unchanged). Cancel (own request only, `404` for someone else's, `409` when answered). Both lists (own requests only, the reason only when rejected, no hidden accounts, `403` for a member, `404` for a non-member and an unknown group). Approve (member added in one Serializable transaction, the old row reused, `409` for a full group with nothing saved, `409` for a group that is not open, `403` and `404`, `404` for an unknown request, `409` when answered, `404` for a suspended student). Reject (the reason saved, `403`, `404`, `409`). |
| `src/join-requests/join-requests.controller.spec.ts` | 6 | Every route hands the logged-in id, the address id, and the body to the service. |

The service tests use small hand-written fakes. The fake `$transaction` simply runs the work with the fake database.

**E2E tests** (`npm run test:e2e`): 85 tests in 7 suites. `test/join-requests.e2e-spec.ts` (NEW) holds 18 tests on the real test database, with a small `seedGroup()` helper and the login helper from Part 10:

| Group | What is proved |
|---|---|
| Login is required | All six routes give `401` without a cookie. |
| Send | A pending request with the exact 8 keys, the trimmed message, and the leader's notification row. A second request is refused by the **real index** with `409` and the exact message, and the failed transaction also rolled back its notification. Two sends at the same moment: one `201` and one `409`. Members, the leader, a full group, and every group that is not open (closed, archived, removed, deleted, unknown, a word) are refused. An extra `status` field and a message over 500 characters give `400`. The 11th send in a minute gives `429` with the plain sentence and a `Retry-After` header (the first send is saved, the next nine are refused as duplicates, and they still count toward the limit). |
| Lists | The leader sees only pending requests, with the student's safe fields and no email. A member gets `403` and a stranger gets `404`. A student sees only their own requests, newest first, with the reason only on a rejected one. |
| Approve | The success case: member row, request, and notification saved together, and the group page counts the new member. The rollback case: a group that filled up after the request was sent gives `409`, and every row stays as it was. The race: two approvals for the last seat at the same moment give one `200` and one `409`, and the group has exactly 2 active members. A member gets `403`, a stranger and an unknown id get `404`, a second approval gets `409`. A removed member rejoins through a new request, and the old member row is reused. |
| Reject | A missing reason and a too-short reason give `400`. A good reason is saved and the student is told. A member gets `403` and a stranger gets `404`. No member is added. |
| Cancel | Only the student's own pending request. A stranger gets `404`. A second cancel gets `409`. After cancelling, the student may ask again. |

**Rules inside the e2e file:**
1. The messages are written out in full, on purpose, so a changed message makes a test fail.
2. Status codes from a race are sorted with a compare function (`sortedStatuses`). A plain `.sort()` compares numbers as text, and the lint rule `require-array-sort-compare` warns about it.
3. The loser of the approve race may see `This group is full` (after a retry) or `The server was busy. Please try again` (after the last retry). Both are safe answers.
4. Every test builds a fresh app, so the rate limit counts start at 0.

**Verify.** Run from `backend/`:

| Check | Command | Expected |
|---|---|---|
| Types | `npx tsc --noEmit` | Prints nothing |
| Lint | `npm run lint` | `Found 0 warnings and 0 errors.` |
| Unit tests | `npm test` | 267 tests pass in 27 suites |
| E2E tests | `npm run test:e2e` | 85 tests pass in 7 suites, and the output names `studycircle_test` |
| Real server | `npm run start:dev` | Six new `Mapped {/api/v1/...}` lines for the join request routes |
| Postman (round 5) | Tests 49 to 60 in `postman_manual_api_tests.md` | All pass. The transaction success and rollback are shown with the DBeaver rows. |
| `package.json` | `git --no-pager diff package.json` | No change |

**Postman round 5 (22 November 2026).** The leader is Anika Rahman (`student01`, id 2) of group 26. Rafi Sarker (`student02`, id 3) sends a request, and a third account (`postman01`) sends two more. The success test shows the request `approved`, 2 active members, and one approved notification. The rollback test makes the group full first (`max_size` 2), and then the approve gives `409`. DBeaver shows the second request still `pending`, the same 2 member rows, and no notification. Afterwards the size is set back to 8. Rafi stays a member of group 26 in the development database.

## Known Limits of the Join Requests

| Limit | Plain-English explanation |
|---|---|
| The "group is full" check when sending is only a courtesy | Sending does not add a member, so it runs at the default level. Approve is the real guard, and it runs Serializable. |
| A request that was pending when the group filled stays pending | The leader can still reject it with a reason. A waitlist is in the "Later" list. |
| The leader's list hides requests of a suspended or deleted student | They stay in the table as history. The list shows pending requests of active students only. |
| The bell list does not exist yet | The notification rows are saved, but the routes to read them and mark them as read come in week 8. |
| The reject reason is also inside the notification message | The message holds the whole reason (up to 500 characters). Shorten it in the bell list if the frontend needs to. |
| The retry gives up after 3 tries | A very busy moment gives `409`, `The server was busy. Please try again`. The person can click again. |
| A seat freed by a leave is not announced | The pending requests are not told. The leader decides when to approve again. |

---

# Part 15 — Leaving, Removing, Handing Over, and the Auto-Promote (ADDED)

**What problem this solves:** a study group lives longer than one leader's free time. Without these routes, a leader who gets busy leaves the group without an owner, nobody can approve new students, and the group dies. A member who causes trouble could not be removed. Now any member can leave, the leader can remove a member and hand over the group at any time, and when a leader leaves, the longest-standing member takes over at once. A group never has zero or two leaders, and a removed member is cut off at once.

> **Status (16 December 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors (on 112 files). `npm test` passes 305 tests in 31 suites (it was 267 in 27). `npm run test:e2e` passes 104 tests in 8 suites (it was 85 in 7), and the output names `studycircle_test`. Postman round 6 (tests 61 to 70) passed, with the DBeaver rows for the handover, the one-leader index break, the removal, and the auto-promote.

**Part 15 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.module.ts`, `app.setup.ts`, the notification constants, `package.json`, or `package-lock.json`.** No new packages were installed. The `became_leader` notification type already existed in `src/common/constants/notification-types.ts`. Only the comment in `run-serializable.ts` changed.

## Step 69 — The Member Route Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route paths | `GET /groups/:id/members`, `POST /groups/:id/leave`, `DELETE /groups/:id/members/:userId`, `POST /groups/:id/handover` with `{ "new_leader_id": 7 }` | Things inside a group sit under the group (API shape, Section 5). The member is named by the user id, because the frontend knows user ids. |
| 2 | A member list route | Added now | The leader needs to see who to remove or promote. A group holds at most 30 people, so the list has no pages. |
| 3 | 404 or 403 | A non-member gets `404` on all four routes, including a person who left or was removed. A member who is not the leader gets `403` on remove and handover. | The same rule as the join request routes. Private group data is never confirmed to strangers. |
| 4 | The leader and themselves | The leader may leave (the auto-promote runs). Removing oneself and handing over to oneself give `400`. | Leaving is the right way out. The other two make no sense. |
| 5 | Who can lead | Only an active member of the same group, with an active, not deleted account. The auto-promote skips suspended and deleted people. A handover to them gives the same `404` as a stranger. | A suspended or deleted person can never log in to lead. |
| 6 | Group status | Leave works in `active`, `closed`, and `archived` groups. Remove and handover work in `active` and `closed` groups. An archived group gives `409`. A removed or deleted group gives `404`. | Anyone can always walk out. An archived group is history. |
| 7 | Pending requests when a group is archived | Rejected by the system, with the reason `This group was archived`, `reviewed_by` empty, and a `join_request_rejected` notification for each student | Nobody waits for a group that no one runs. |
| 8 | Notify a removed member? | No. The 7 fixed notification types stay. | A new type needs a team decision first (fixed values file, Part D). |
| 9 | Rate limits | Leave 10, remove 20, handover 10 per minute. The member list uses the default of 100. | Remove is higher, because a leader may clean up several members at once. |
| 10 | The leaver's data | Messages, posts, files, notifications, and old requests stay as history. Only access ends. | Every access check reads `group_members.status = active`. |
| 11 | `became_leader` | Sent to the new leader on a handover and on an auto-promote. The old leader gets nothing. | Fixed values file, B1. |
| 12 | Two changes at the same moment | `runSerializable` plus a row lock on the group (`SELECT ... FOR UPDATE`) | The schema asks for the lock (Section 3, safety rule 2). |
| 13 | The shared auto-promote | One `LeadershipService` in the groups module, exported | The admin code reuses it in week 10, when a leader is suspended or deleted. |
| 14 | Breaking the one-leader index with a real request | A "data drift" test: `groups.leader_id` is pointed at a member by hand, then that member hands over | Correct code never makes a second leader, so a made-up bug is the only honest way to reach the index through the API. |

## Step 70 — The Leadership Service

`src/groups/leadership.service.ts` (NEW) is the one place for the rule "a group always has exactly one active leader". Every method takes `tx`, the caller's transaction, and never starts its own, so the whole change succeeds or fails as one piece.

| Method | What it does |
|---|---|
| `lockGroup(tx, groupId)` | Locks the group row with `SELECT id FROM groups WHERE id = ${groupId} FOR UPDATE`, then reads the live group (`id`, `title`, `leaderId`, `status`). A missing, removed, or deleted group gives `null`. |
| `makeLeader(tx, group, newLeaderId, message)` | Gives the new leader's member row the `leader` role, changes `groups.leader_id`, and saves the `became_leader` notification (with the group id as `related_id`). |
| `promoteNextLeader(tx, group, outgoingUserId, message?)` | Picks the active member with an active account, oldest `joined_at` first, then the lowest member id, never the outgoing person. Then it calls `makeLeader`. When nobody is found, it archives the group and rejects its pending requests. It gives back `{ newLeaderId, archived }`. |

**Why raw SQL here.** Prisma has no "lock this row" option. The query uses `$queryRaw` with backticks (a tagged template), so the group id is sent as a separate value and can never run as code. Never use `$queryRawUnsafe` with a value from a request.

**How the lock and the Serializable level work together.** A handover and a "leader leaves" at the same moment both want to change the leader. The lock makes the second one wait until the first one has finished. After the wait, PostgreSQL sees that the row changed under a Serializable transaction and cancels the second one (`P2034`). `runSerializable` then runs it again from the start, with fresh data, so the second change always sees the result of the first. Docs: https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS

**The order of the updates matters.** The one-leader index checks after every single command. So the old leader always steps down first (role `member`), and only then does the new leader get the role. The reverse order would break the index for a moment and fail with `P2002`.

**Archiving.** When nobody is left, the group status becomes `archived`, and `groups.leader_id` keeps the last leader, because the column can never be empty. The rule "exactly one active leader" then applies to groups that still have people inside.

## Step 71 — The Group Members Service, the DTO, and the Messages

| File | What it does |
|---|---|
| `src/groups/group-members.service.ts` (NEW) | `listMembers`, `leaveGroup`, `removeMember`, and `handOver`, the safe member select, and the reply shapes. |
| `src/groups/dto/handover-leadership.dto.ts` (NEW, + spec) | The handover body: only `newLeaderId` (the client sends `new_leader_id`), a whole number from 1 to `MAX_INT_ID`. Text like `"7"` is refused. |
| `src/groups/groups.constants.ts` (CHANGED) | Six new constants (below). |

| Method | What it does |
|---|---|
| `listMembers(groupId, viewerId)` | The group must exist, and the viewer must be an active member, else `404`. The active members with active accounts are read outside a transaction, sorted by role (the leader first, because PostgreSQL sorts an enum in the order it was written), then `joined_at`, then id. |
| `leaveGroup(groupId, userId)` | Locks the group, finds the caller's active row (`404` if none), and sets it to `left`, role `member`, with `left_at`. If the caller was the leader, `promoteNextLeader` runs in the same transaction. |
| `removeMember(groupId, userId, targetUserId)` | Locks the group, checks the leader (`403` or `404`), refuses an archived group (`409`) and the leader's own id (`400`), finds the target's active row (`404`), and sets it to `removed`, role `member`, with `left_at` and `removed_by`. |
| `handOver(groupId, userId, dto)` | Locks the group, checks the leader, refuses an archived group and the leader's own id, checks that the new leader is an active member with an active account (`404`), steps the old leader down, then calls `makeLeader`. |

Every change runs through one private helper, `runMembershipChange`. It calls `runSerializable` and turns a `P2002` (the one-leader index) into `409` with `LEADER_CONFLICT_MESSAGE`.

| Constant | Text | Status |
|---|---|---|
| `MEMBER_NOT_FOUND_MESSAGE` | `This person is not an active member of this group` | `404` |
| `CANNOT_REMOVE_SELF_MESSAGE` | `The leader cannot remove themselves. Use leave instead` | `400` |
| `ALREADY_LEADER_MESSAGE` | `You are already the leader of this group` | `400` |
| `GROUP_ARCHIVED_MESSAGE` | `Members cannot be changed in an archived group` | `409` |
| `LEADER_CONFLICT_MESSAGE` | `This group already has a leader. Please try again` | `409` |
| `GROUP_ARCHIVED_REVIEW_NOTE` | `This group was archived` | the reason on rejected requests |

## Step 72 — The Controller and the Wiring

| File | What it does |
|---|---|
| `src/groups/group-members.controller.ts` (NEW, + spec) | `@Controller('groups')`, the same start as `GroupsController`. Nest matches each full path on its own, so the two never clash. Leave and handover use `@HttpCode(HttpStatus.OK)`. A `DELETE` gives `200` by default. |
| `src/groups/groups.module.ts` (CHANGED) | Imports `NotificationsModule`, lists both controllers and three providers, and exports `LeadershipService` for the admin module. |
| `src/common/database/run-serializable.ts` (CHANGED) | Only the comment about the row lock. |

| Route | Success reply | Errors |
|---|---|---|
| `GET /groups/:id/members` | `200`, a list of `{ user_id, name, department, academic_year, role, joined_at }`, no `meta` | `401`, `404` |
| `POST /groups/:id/leave` | `200`, `{ group_id, my_status, new_leader_id, group_archived }` | `401`, `404`, `429` (10 per minute) |
| `DELETE /groups/:id/members/:userId` | `200`, `{ group_id, user_id, status: "removed" }` | `400`, `401`, `403`, `404`, `409`, `429` (20 per minute) |
| `POST /groups/:id/handover` | `200`, `{ group_id, leader_id, previous_leader_id }` | `400`, `401`, `403`, `404`, `409`, `429` (10 per minute) |

## Step 73 — Tests and Verify Part 15

**Unit tests** (`npm test`): 305 tests in 31 suites. New files: `leadership.service.spec.ts` (the lock comes first with the id as a separate value, the leader change and its notification inside `tx`, the promote filter and order, archiving with the rejected requests), `group-members.service.spec.ts` (every rule of the four methods, the step-down before `makeLeader`, `P2002` to the leader message, a `P2034` retry), `group-members.controller.spec.ts`, and `dto/handover-leadership.dto.spec.ts`.

**E2E tests** (`npm run test:e2e`): 104 tests in 8 suites. `test/group-members.e2e-spec.ts` (NEW) holds 19 tests on the real test database:

| Group | What is proved |
|---|---|
| Login | All four routes give `401` without a cookie. |
| Member list | The leader first, exactly 6 safe keys, no email, no suspended account. A stranger gets `404`. |
| Leave | A member leaves and loses access. The leader leaves and the oldest `joined_at` is promoted, with `became_leader`. The lowest member id breaks a tie. A suspended member is skipped. The last person archives the group and its pending request is rejected. The 11th leave in a minute gives `429`. |
| Remove | The removed member, with their own login, loses every member route at once. `403`, `404`, `400`, `409` in an archived group, and `429` after 20. |
| Handover | Instant, both records change, the old leader stays, the powers move at once. A suspended member gets the member `404`. |
| One-leader index | After `groups.leader_id` is pointed at a member by hand, that member's handover gives `409`, and nothing is saved. |
| Race | A handover and a leave by the same leader at once always end with exactly one active leader that matches `groups.leader_id`, and one `became_leader` notification. |

The race has two safe endings. If the handover wins, the leave runs for a normal member (`200` and `200`). If the leave wins, the oldest member is promoted, and the handover finds a non-member (`200` and `404`).

**Verify.** Run from `backend/`: `npx tsc --noEmit` (prints nothing), `npm run lint` (0 warnings and 0 errors), `npm test` (305 in 31 suites), and `npm run test:e2e` (104 in 8 suites, the output names `studycircle_test`). Then run Postman round 6 (tests 61 to 70 in `postman_manual_api_tests.md`). `git --no-pager diff package.json` shows no change.

**Postman round 6 (16 December 2026).** Group 26, with Anika Rahman (id 2) as the leader, Rafi Sarker (id 3), and `postman01` (id 34). Anika handed over to Rafi, a made-up bug was refused by the one-leader index with `409` and put back, Rafi removed `postman01`, who then got `404` with their own login, and Rafi left, so Anika was promoted again.

## Known Limits of the Member Routes

| Limit | Plain-English explanation |
|---|---|
| The leader cannot close or archive a group by hand | The system archives a group only when the last person leaves. |
| A removed member is not told | No notification type exists for it. Adding one needs a team decision. |
| `leader_id` of an archived group points to the last leader | The column can never be empty. Nobody can change an archived group. |
| Suspending or deleting a leader does not run the auto-promote yet | The admin routes come in week 10. They will call `LeadershipService.promoteNextLeader`. |

---

# Part 16 — Study Sessions, Attendance, and the "My Groups" List (ADDED)

**What problem this solves:** a study group that cannot agree on a time and place never meets. Before this part, the leader had to plan meetings in a chat thread, where the time got lost and nobody knew who was coming. Now the leader plans a session with a time, a length, and a place or a link, members press "I will attend", the leader marks the session as completed and records who came, and every member sees their next sessions on the home page. The home page also gets the list of the person's own groups, so a student who joined a group can find it again without searching.

> **Status (17 December 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors (on 129 files). `npm test` passes 378 tests in 36 suites (it was 305 in 31). `npm run test:e2e` passes 130 tests in 10 suites (it was 104 in 8), and the output names `studycircle_test`. Postman round 7 (tests 71 onward) comes next.

**Part 16 did not change `tsconfig.json`, `prisma.config.ts`, the schema, any migration, `app.module.ts`, `app.setup.ts`, the notification constants, `package.json`, or `package-lock.json`.** No new packages were installed. `app.module.ts` already imported the empty `SessionsModule` from Step 19, and the `session_created` and `session_cancelled` types already existed in `src/common/constants/notification-types.ts`.

**Three facts from the schema shaped the decisions.** `study_sessions` has no end-time column, only `scheduled_at` and an optional `duration_minutes`, so "the end comes after the start" became a rule on the length. One table, `session_attendance`, holds both features: a row means "I will attend", and its `attended` column (empty, true, or false) is where the leader marks who came. So the attendance record needed no schema change. There is no "completed at" column, so "Mark as completed" only changes `status`.

## Step 74 — The Session Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route paths | Create and list sit under the group: `POST /groups/:id/sessions`, `GET /groups/:id/sessions`. Actions on one session use the session id: `GET`, `PATCH /sessions/:id`, `POST /sessions/:id/cancel`, `POST /sessions/:id/complete`, `POST` and `DELETE /sessions/:id/attend`, `PUT /sessions/:id/attendance`. The dashboard list is `GET /users/me/sessions/upcoming`. | The same pattern as the join requests (API shape, Section 5). The group id is checked once, from the session row. |
| 2 | The start time | Must be in the future on create, and when an edit changes the time. At most 1 year ahead. | A meeting in the past makes no sense. The 1-year cap catches typing mistakes like the year 2062. |
| 3 | The length | `duration_minutes` is required, from 15 to 480 (8 hours). | The dashboard needs it to know when a session has ended. |
| 4 | The time zone | `scheduled_at` must carry a zone, like `2026-12-20T18:00:00+06:00` or `...Z`. A time with no zone gives `400`. The database stores UTC. | The server clock is UTC and Bangladesh is UTC+6. A time with no zone would be read in the server's zone and move the session by six hours. |
| 5 | Place or link | `online` needs an `https://` `meeting_link` and no `location`. `in_person` needs a `location` and no link. The session's mode may differ from the group's mode. | Only `https` links pass, so a harmful `javascript:` link can never reach a member's click. |
| 6 | Text limits | `title` 3 to 150, `topic` up to 255, `description` up to 2000, `cancel_reason` optional, up to 255. | They match the column sizes. The description column has no size, so the code sets the same limit as a group description. |
| 7 | Editing a completed or cancelled session | Only a `scheduled` session can be edited. A completed or cancelled one gives `409`. A scheduled session can still be edited after its start, but a new time must be in the future. The "I will attend" rows stay. An edit sends no notification. | Both final states are final (fixed values file, A8). The 7 notification types have no "session updated". |
| 8 | Cancel and complete | Cancel works any time while the session is `scheduled`. "Mark as completed" works only after the start time. | A meeting that has not started cannot be completed. |
| 9 | When "I will attend" closes | Pressing it and taking it back close at the start time, and work only on a `scheduled` session. Taking it back deletes the row. Pressing it twice, or taking it back twice, gives `200` with the same result. The leader can press it too. | Before the start, a reply is only an intention, not history. A double click must not show an error. |
| 10 | A member who leaves or is removed | Their rows stay. Every count and list includes only people who are active members right now (with an active account). The member code from Part 15 did not change. | The rows are history. A person who left disappears from "who is attending" at once. |
| 11 | Who manages sessions after a handover | The current leader manages every session of the group, whoever created it. `created_by` is history only. | A session belongs to the group, not to one person. |
| 12 | The attendance record (a Should item) | Built now: `PUT /sessions/:id/attendance` with `{ "records": [{ "user_id": 5, "attended": true }] }`, only on a `completed` session, for current active members and anyone who already has a row. The leader can fix the marks later. | It needed no schema change. Reviews in week 10 can then require `attended = true`. |
| 13 | The group's session list | `?when=upcoming` (the default) shows sessions that have not ended, the soonest first, cancelled ones included and marked as cancelled. `?when=past` shows ended sessions, the newest first. Pages, plus `attending_count` and `i_am_attending` on each item. | Members must see that a meeting was called off. |
| 14 | The dashboard list | `scheduled` sessions in groups where the person is an active member, until each session's end time, the soonest first, with pages, `group_id`, and `group_title`. Archived groups are left out. | It replaces timed reminders in the MVP (a Must in the plan). A running session stays visible. |
| 15 | A "my groups" route | `GET /users/me/groups`, built in this part | The home page needs it, and no route listed a person's own groups. |
| 16 | Who gets the notifications | `session_created` and `session_cancelled` go to every active member except the leader who acted. Suspended and deleted accounts are skipped. They are saved in the same transaction as the session. The message holds no time. `related_id` is the session id. | The person who acted already knows. A time in the text would be in UTC, so the frontend shows the time from the session instead. |
| 17 | Saving many notifications | A new `createMany()` in `NotificationsService`, inside the caller's transaction | One command for up to 29 members, and Part 17 reuses it. |
| 18 | A non-member and the group status | A non-member gets `404` "This session does not exist" for any session id, and the group's `404` on the group routes. A closed group keeps its sessions, but takes no new session and no new time (Part 23). An archived group gives `409` on every change. | The same rule as the member routes. The reply never shows that a session or a private group exists. |
| 19 | What counts as "delete" for the course | Cancel is the delete. A session row is never removed. | Reviews and attendance point to it. |
| 20 | Rate limits | Create 10, edit 20, cancel 10, complete 10, attend and take back 30 each, mark attendance 10 per minute. Reads keep the default of 100. | Like every route, the limits count requests from one address, not per person. |

## Step 75 — The Constants and the Input Shapes

| File | What it does |
|---|---|
| `src/sessions/sessions.constants.ts` (NEW) | The text limits, the length range, the 1-year cap, the zone pattern, the two `when` words, and every session message. |
| `src/sessions/dto/create-session.dto.ts` (NEW) | The create body. `scheduled_at` stays text here and is checked twice: `@Matches()` with the zone pattern, then `@IsISO8601({ strict: true })` for a real date. `meeting_link` uses `@IsUrl({ protocols: ['https'], require_protocol: true })`. |
| `src/sessions/dto/update-session.dto.ts` (NEW) | The edit body, separate from create. `title`, `scheduled_at`, `duration_minutes`, and `mode` use `@ValidateIf(wasSent)`, so they may be missing but never `null`. `topic`, `description`, `location`, and `meeting_link` use `@IsOptional()`, so `null` clears them. |
| `src/sessions/dto/cancel-session.dto.ts` (NEW) | The optional `cancel_reason`. The whole body may be empty. |
| `src/sessions/dto/mark-attendance.dto.ts` (NEW) | `records` is a list of 1 to 30 lines. Each line is checked with `@ValidateNested({ each: true })` and `@Type(() => AttendanceRecordDto)`: `user_id` is a whole number from 1 to `MAX_INT_ID`, and `attended` is `true` or `false`. |
| `src/sessions/dto/list-group-sessions.dto.ts` (NEW) | Extends `PaginationQueryDto` and adds `when` (`upcoming` or `past`). An empty value means "no filter". |

The shared snake-to-camel pipe also changes the keys inside the `records` list (`user_id` becomes `userId`), so the nested lines are checked with the same rules as a top-level field. The e2e tests proved this on the real app.

| Constant | Text | Status |
|---|---|---|
| `SESSION_NOT_FOUND_MESSAGE` | `This session does not exist` | `404` |
| `SESSION_START_IN_PAST_MESSAGE` | `The session must start in the future` | `400` |
| `SESSION_START_TOO_FAR_MESSAGE` | `The session must start within one year` | `400` |
| `SESSION_LOCATION_REQUIRED_MESSAGE` | `An in-person session needs a location` | `400` |
| `SESSION_LOCATION_NOT_ALLOWED_MESSAGE` | `An online session cannot have a location` | `400` |
| `SESSION_LINK_REQUIRED_MESSAGE` | `An online session needs a meeting link` | `400` |
| `SESSION_LINK_NOT_ALLOWED_MESSAGE` | `An in-person session cannot have a meeting link` | `400` |
| `SESSION_NOT_SCHEDULED_MESSAGE` | `This session is no longer scheduled` | `409` |
| `SESSION_NOT_STARTED_MESSAGE` | `A session can be marked as completed only after it starts` | `409` |
| `SESSION_ATTEND_CLOSED_MESSAGE` | `Replies close when the session starts` | `409` |
| `SESSION_NOT_COMPLETED_MESSAGE` | `Attendance can be marked only after the session is completed` | `409` |
| `SESSION_GROUP_ARCHIVED_MESSAGE` | `Sessions cannot be changed in an archived group` | `409` |
| `ATTENDANCE_DUPLICATE_MESSAGE` | `Each person can appear only once in the list` | `400` |
| `ATTENDANCE_PERSON_NOT_ALLOWED_MESSAGE` | `Attendance can be marked only for members of this group` | `400` |

## Step 76 — The Sessions Service

`src/sessions/sessions.service.ts` (NEW) holds every session rule. The controller stays thin.

| Method | What it does |
|---|---|
| `createSession(groupId, userId, dto)` | Checks the place and link rule and the start time before any database work. Then, in `runSerializable`: the group must be live, the caller must be an active member (`404`) and the leader (`403`), the group must not be archived (`409`). It saves the session with `created_by` from the login, and saves `session_created` for the other active members in the same transaction. |
| `getSession(sessionId, viewerId)` | Reads the session and its group, checks the active membership, and gives the session page with the "who is attending" list (`user_id`, `name`, `attended`). |
| `listGroupSessions(groupId, viewerId, dto)` | The group's list, `upcoming` or `past`, with pages. |
| `listMyUpcomingSessions(userId, dto)` | The dashboard list. |
| `updateSession(sessionId, userId, dto)` | Copies the fields one by one. An empty body gives `400`. In `runSerializable`: the leader check, the archived check, the `scheduled` check, the place rule on the new or old values, and the start check only when the time really changes. |
| `cancelSession(sessionId, userId, dto)` | Sets `cancelled` and the optional reason, and saves `session_cancelled` for the other active members in the same transaction. |
| `completeSession(sessionId, userId)` | Refuses a session that has not started (`409`), then sets `completed`. |
| `attend(sessionId, userId)` and `unattend(sessionId, userId)` | Check the membership, the archived group, the `scheduled` status, and the start time. `attend` uses `upsert` and treats a `P2002` from a double click as success. `unattend` uses `deleteMany`. Both give `{ session_id, i_am_attending, attending_count }`. |
| `markAttendance(sessionId, userId, dto)` | Refuses the same person twice (`400`) before any database work. In `runSerializable`: the leader check, the `completed` check, then only current active members and people who already have a row may be marked (`400` otherwise). One `upsert` per line. |

**The access helpers.** `loadForMember()` reads the session with no linked fields, then the live group, then the caller's active membership. Every hidden case (an unknown id, a removed or deleted group, a stranger, a removed member) gives the same `404`. `loadForLeader()` adds the leader check (`403`) and the archived check (`409`). The leader check reads `groups.leader_id` and also needs an active membership, so the last leader of an archived group, who has left, is a stranger here.

**Why the two lists use a raw SQL query.** "Not ended yet" means `scheduled_at + duration_minutes > now`. Prisma can compare a column with a value, but it cannot add two columns together inside a filter. So `pageSessionIds()` finds the total and the ids of one page with `$queryRaw` and `Prisma.sql` pieces, and `loadViews()` then reads the full rows with Prisma in the same order. Every value is sent separately from the SQL text, so no value can run as code. The end time is the piece `make_interval(mins => COALESCE(s.duration_minutes, 0)::int)`. In the dashboard query, each fixed word is cast to its enum type (for example `${GroupMemberStatus.active}::"GroupMemberStatus"`), because a plain value is sent as text. Docs: https://www.prisma.io/docs/orm/prisma-client/using-raw-sql/raw-queries

**The counting rule.** `attending_count` and the "who is attending" list count only rows of current active members with an active account. For a single session this is one Prisma filter (`memberships: { some: ... }` on the user). For a list, `loadViews()` reads the replies of the page and the active members of their groups in two queries, and counts in code.

**The "my groups" list.** `src/groups/my-groups.service.ts` (NEW) and `src/groups/my-groups.controller.ts` (NEW) give `GET /users/me/groups`. The list holds the person's active memberships in `active` and `closed` groups, the newest join first, with pages. Each card has `id`, `title`, `subject`, `level`, `mode`, `exam_date`, `status`, `max_size`, `member_count`, `seats_left`, `my_role`, `joined_at`, and `next_session_at` (the soonest scheduled session that has not started, found with one `findMany` and `distinct: ['groupId']`). It has its own small service, so `groups.service.ts` did not change.

## Step 77 — The Controller, the Notifications, and the Wiring

| File | What it does |
|---|---|
| `src/sessions/sessions.controller.ts` (NEW, + spec) | `@Controller()` with no name, so each route writes its full path. Cancel, complete, and attend use `@HttpCode(HttpStatus.OK)`. The `DELETE` and the `PUT` give `200` by default. |
| `src/sessions/sessions.module.ts` (CHANGED) | Imports `NotificationsModule`, lists the controller and the service. |
| `src/notifications/notifications.service.ts` (CHANGED) | Adds `createMany(inputs, client)`: one `createMany` command inside the caller's transaction, no database call for an empty list, and the same key-by-key payload copy as `create()` (now one shared function, `toJsonPayload()`). |
| `src/groups/groups.module.ts` (CHANGED) | Adds `MyGroupsController` and `MyGroupsService`. |

| Route | Success reply | Errors |
|---|---|---|
| `POST /groups/:id/sessions` | `201`, the session page | `400`, `401`, `403`, `404`, `409`, `429` (10 per minute) |
| `GET /groups/:id/sessions` | `200`, one page of sessions with `meta` | `400`, `401`, `404` |
| `GET /users/me/sessions/upcoming` | `200`, one page of sessions with `meta` | `400`, `401` |
| `GET /sessions/:id` | `200`, the session page with `attendees` | `401`, `404` |
| `PATCH /sessions/:id` | `200`, the session page | `400`, `401`, `403`, `404`, `409`, `429` (20) |
| `POST /sessions/:id/cancel` | `200`, the session page | `400`, `401`, `403`, `404`, `409`, `429` (10) |
| `POST /sessions/:id/complete` | `200`, the session page | `401`, `403`, `404`, `409`, `429` (10) |
| `POST /sessions/:id/attend` | `200`, `{ session_id, i_am_attending, attending_count }` | `401`, `404`, `409`, `429` (30) |
| `DELETE /sessions/:id/attend` | `200`, the same small result | `401`, `404`, `409`, `429` (30) |
| `PUT /sessions/:id/attendance` | `200`, the session page | `400`, `401`, `403`, `404`, `409`, `429` (10) |
| `GET /users/me/groups` | `200`, one page of group cards with `meta` | `400`, `401` |

A session in a reply has `id`, `group_id`, `group_title`, `title`, `topic`, `description`, `scheduled_at`, `duration_minutes`, `ends_at` (worked out, never stored), `mode`, `location`, `meeting_link`, `status`, `cancel_reason`, `attending_count`, `i_am_attending`, `created_at`, and `updated_at`. The session page adds `attendees`. There is no `created_by` and no email.

## Step 78 — Tests and Verify Part 16

**Unit tests** (`npm test`): 378 tests in 36 suites. New files: `sessions-dto.spec.ts` (the zone pattern, the https rule, the length range, `null` on fields that may never be empty, the nested attendance lines), `sessions.service.spec.ts` (every rule of every method, the notification payload and the transaction client, the place rule against old and new values, the start check only on a real change, the double-click `P2002`, the order of a list page and the counting rule), `sessions.controller.spec.ts`, `my-groups.service.spec.ts`, and `my-groups.controller.spec.ts`. `notifications.service.spec.ts` got 4 tests for `createMany()`.

The DTO spec imports `reflect-metadata` at the top, because `@Type()` needs it and the test builds the DTOs without Nest.

**E2E tests** (`npm run test:e2e`): 130 tests in 10 suites. `test/sessions.e2e-spec.ts` (NEW) holds 23 tests and `test/my-groups.e2e-spec.ts` (NEW) holds 3 tests, on the real test database:

| Group | What is proved |
|---|---|
| Login | All ten session routes and the "my groups" route give `401` without a cookie. |
| Create | The leader creates a session, the reply has the safe keys and the worked-out `ends_at`, `created_by` comes from the login, and only the active members (not the leader, not a suspended member) get `session_created`. A `+06:00` time is stored and sent back in UTC. A time with no zone, a past start, a start too far ahead, a wrong place or link, an `http` link, a `javascript:` link, a bad length, and a `status` field are refused. A member gets `403`, a stranger `404`, an archived group `409`, and the 11th create in a minute `429`. |
| Removed member | After the leader removes a member through the real member route, that member, with their own login, gets `404` on the session, the list, and both attend routes, and an empty dashboard. The leader no longer counts them, but their row stays. |
| Edit, cancel, complete | The place rule against the new mode, an empty body, `403`, `404`, a cancelled session (`409`), an archived group (`409`). Cancel tells the members once. Complete works only after the start, and only once. |
| "I will attend" | Twice and back twice give the same result, the count follows, and replies close at the start, on a cancelled session, and in an archived group. |
| Attendance | The marks are saved on a completed session and can be fixed later. A scheduled session, a stranger in the list, a person twice, a member, and an empty list are refused. |
| Lists | Upcoming (a running session first, cancelled ones included), past (newest first), pages, an unknown `when` word, and an unknown key. The dashboard shows only scheduled, not ended sessions of the person's live groups. |
| My groups | Only active memberships in active and closed groups, the newest join first, `my_role`, `member_count`, `seats_left`, `next_session_at` (a cancelled session never counts), pages, and an unknown key. |

**Verify.** Run from `backend/`: `npx tsc --noEmit` (prints nothing), `npm run lint` (0 warnings and 0 errors), `npm test` (378 in 36 suites), and `npm run test:e2e` (130 in 10 suites, the output names `studycircle_test`). `git --no-pager diff package.json` shows no change.

## Known Limits of the Sessions

| Limit | Plain-English explanation |
|---|---|
| Editing a session tells nobody | The 7 notification types have no "session updated". Adding one needs a team decision. |
| No timed reminders | The dashboard list replaces them in the MVP. A reminder needs a timed job, which the plan leaves out. |
| A person who rejoins sees an old "I will attend" again | Their row on a future session stays when they leave (decision 10). The count hides it only while they are outside. |
| A session from the old seed with no length ends at its start | The length is required for new sessions. Only old seed rows can have none. |
| The rate limits count per address | A shared campus address shares one count. The same is true for every route. |
| `PUT /sessions/:id/attendance` sets the people in the list only | People who are not in the list keep their old mark. Send the full list to change everyone. |
| After a mark, `i_am_attending` is `true` even for "did not come" | A mark creates a row when the person had none, and any row counts as a reply. After "Mark as completed", the frontend shows the `attended` marks, not the "I will attend" button. |

---

# Part 17 — Group Posts and the "Members Can Post" Setting (ADDED)

**What problem this solves:** important notices (exam tips, a changed room, the reading for next week) get lost in a fast chat. Group posts stay in one place inside the group, and the leader can pin up to three of them on top. The leader decides whether members may post too. There is no global feed: a post belongs to exactly one group, and only its active members can see it.

> **Status (17 December 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors (on 139 files). `npm test` passes 414 tests in 39 suites. `npm run test:e2e` passes 143 tests in 11 suites, and the output names `studycircle_test`.

**Part 17 changed only one existing file: `app.module.ts`, which imports the new `PostsModule`.** It did not change the schema, any migration, `package.json`, or the groups code. The `leader_post_created` type already existed. The leader already switches `members_can_post` with `PATCH /groups/:id`, because `UpdateGroupDto` and `updateGroup()` already list that field (Part 12).

## Step 79 — The Post Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route paths | `POST` and `GET /groups/:id/posts`, `GET`, `PATCH`, and `DELETE /posts/:id`, `POST` and `DELETE /posts/:id/pin` | The same pattern as the sessions. A pin has its own route, so one route never needs two kinds of permission. |
| 2 | Editing | Only the author edits their own title and body, at any time. The leader cannot change someone else's words. | It gives posts the "update" part of the course CRUD. |
| 3 | Fields and limits | `body` is required, 1 to 2000 characters, plain text, trimmed. `title` is optional, up to 150. | The title column exists. Long material belongs in the files section. |
| 4 | Who deletes | The leader deletes any post. A member deletes their own. | The leader keeps the group clean. |
| 5 | How deleting works | A soft delete: `deleted_at` is set and the pin is taken off. The post never shows again. | Reports in week 10 can still point to it. |
| 6 | Pins | Only the leader pins, anyone's post. At most 3 per group, and a 4th gives `409`. Pinning a pinned post, or unpinning an unpinned one, changes nothing and is not an error. | A few pins keep the important notices on top. The count and the change run in one Serializable transaction, so two pins at once can never make 4. |
| 7 | List order | Pinned first, then the newest, with the id as a tie-break. One list with pages. | The pinned posts show at the top of page 1. |
| 8 | The reply shape | `id`, `group_id`, `title`, `body`, `is_pinned`, `author` (`id`, `name`), `author_role`, `can_edit`, `can_delete`, `created_at`, `updated_at`. No email. | The two `can` flags tell the frontend which buttons to show. The server still checks every action itself. |
| 9 | When `members_can_post` is off | New member posts give `403`. Older member posts stay, and their authors can still edit or delete them. The leader can always post. | Turning the setting off should not erase what members already wrote. |
| 10 | Who switches the setting | The leader, through the existing `PATCH /groups/:id` with `{ "members_can_post": true }` | It was already leader-only and tested. No new route was needed. |
| 11 | Posts of people who left or were suspended | Posts of a person who left or was removed stay, with their name, as group history, and their edit and delete rights end. Posts of suspended or deleted accounts are hidden everywhere. | A suspended or deleted account is hidden from every view (API shape, Section 7). |
| 12 | The notification | `leader_post_created` goes to every other active member, skips suspended and deleted accounts, and is saved in the same transaction as the post. The message is "New post from the leader in {group}: {title}", or the first 60 characters of the body when there is no title. Member posts, edits, pins, and deletes send nothing. | Fixed values file, B1: member posts send nothing, to avoid noise. |
| 13 | Archived and closed groups | An archived group gives `409` on every change. A closed group still allows posts. | The same rule as the sessions. |
| 14 | Rate limits | Create 10, edit 20, delete 20, pin and unpin 20 each per minute. Reads keep the default of 100. | Counted per address, like every route. |

## Step 80 — The Constants and the Input Shapes

| File | What it does |
|---|---|
| `src/posts/posts.constants.ts` (NEW) | The limits (body 1 to 2000, title 150, 3 pins, a 60-character preview) and the messages. |
| `src/posts/dto/create-post.dto.ts` (NEW) | `title` (optional, `null` when empty) and `body` (required, trimmed). `is_pinned` and `author_id` are refused as unknown keys. |
| `src/posts/dto/update-post.dto.ts` (NEW) | The edit body, separate from create. `title` may be cleared with `null`. `body` uses `@ValidateIf(wasSent)`, so it may be missing but never `null` or empty. |

| Constant | Text | Status |
|---|---|---|
| `POST_NOT_FOUND_MESSAGE` | `This post does not exist` | `404` |
| `MEMBERS_CANNOT_POST_MESSAGE` | `Only the group leader can post in this group` | `403` |
| `POST_AUTHOR_ONLY_MESSAGE` | `Only the author can edit this post` | `403` |
| `POST_DELETE_NOT_ALLOWED_MESSAGE` | `Only the author or the group leader can delete this post` | `403` |
| `PIN_LIMIT_MESSAGE` | `A group can have at most 3 pinned posts. Unpin one first` | `409` |
| `POST_GROUP_ARCHIVED_MESSAGE` | `Posts cannot be changed in an archived group` | `409` |

## Step 81 — The Posts Service, the Controller, and the Wiring

`src/posts/posts.service.ts` (NEW) holds every post rule.

| Method | What it does |
|---|---|
| `createPost(groupId, userId, dto)` | In `runSerializable`: the group must be live and the caller an active member (`404`). A member needs `members_can_post` (`403`). An archived group gives `409`. The post is saved with the author from the login and never pinned. A leader post saves `leader_post_created` for the other active members in the same transaction. |
| `listPosts(groupId, viewerId, dto)` | The group's list, pinned first, then the newest, with pages, outside a transaction (it reads the author's name). |
| `getPost(postId, viewerId)` | One post for an active member. |
| `updatePost(postId, userId, dto)` | Copies the two fields one by one. An empty body gives `400`. In `runSerializable`: only the author (`403`), never in an archived group (`409`). |
| `deletePost(postId, userId)` | In `runSerializable`: the author or the leader (`403` otherwise), never in an archived group. Sets `deleted_at` and `is_pinned = false`. Gives `{ id, deleted: true }`. |
| `pinPost(postId, userId)` and `unpinPost(postId, userId)` | In `runSerializable`: only the leader (`403`), never in an archived group. `pinPost` counts the visible pinned posts of the group and refuses a 4th (`409`). |

**One visibility rule.** Every read of a post uses the same filter object, `VISIBLE_AUTHOR` (`status = active` and `deleted_at` empty on the author), together with `deleted_at` empty on the post. So the list, the single post, the access check, and the pin count can never disagree about which posts exist.

**The access helpers.** `loadForMember()` reads a visible post with no linked fields, then the live group, then the caller's active membership. Every hidden case gives the same `404`. `loadForLeader()` adds the leader check (`403`) and the archived check (`409`).

| File | What it does |
|---|---|
| `src/posts/posts.controller.ts` (NEW, + spec) | `@Controller()` with no name, seven routes. The pin route uses `@HttpCode(HttpStatus.OK)`. |
| `src/posts/posts.module.ts` (NEW) | Imports `NotificationsModule`, lists the controller and the service. |
| `src/app.module.ts` (CHANGED) | Imports `PostsModule`. |

| Route | Success reply | Errors |
|---|---|---|
| `POST /groups/:id/posts` | `201`, the post | `400`, `401`, `403`, `404`, `409`, `429` (10 per minute) |
| `GET /groups/:id/posts` | `200`, one page of posts with `meta` | `400`, `401`, `404` |
| `GET /posts/:id` | `200`, the post | `401`, `404` |
| `PATCH /posts/:id` | `200`, the post | `400`, `401`, `403`, `404`, `409`, `429` (20) |
| `DELETE /posts/:id` | `200`, `{ id, deleted: true }` | `401`, `403`, `404`, `409`, `429` (20) |
| `POST /posts/:id/pin` | `200`, the post | `401`, `403`, `404`, `409`, `429` (20) |
| `DELETE /posts/:id/pin` | `200`, the post | `401`, `403`, `404`, `409`, `429` (20) |

## Step 82 — Tests and Verify Part 17

**Unit tests** (`npm test`): 414 tests in 39 suites. New files: `posts-dto.spec.ts`, `posts.service.spec.ts` (every rule, the notification payload and the 60-character preview, the `can` flags for the author, another member, and the leader, the soft delete that frees the pin, the 3-pin limit), and `posts.controller.spec.ts`.

**E2E tests** (`npm run test:e2e`): 143 tests in 11 suites. `test/posts.e2e-spec.ts` (NEW) holds 13 tests on the real test database:

| Group | What is proved |
|---|---|
| Login | All seven routes give `401` without a cookie. |
| Create | A leader post, its safe keys, the trimmed body, and `leader_post_created` for the active member only. The `members_can_post` switch on and off through `PATCH /groups/:id` (a member gets `403` there), a member post with no notification, and an old member post that stays editable after the switch goes off. The form rules, a stranger `404`, an archived group `409`, and the 11th create `429`. |
| Reading | Pinned first, then the newest, with pages and the right `can` flags. A deleted post never shows. A stranger gets `404`. Posts of a suspended account disappear. |
| Removed member | After the leader removes a member, that member, with their own login, gets `404` on the list, create, read, edit, and delete, even on their own post. The post stays for the group, with the author's name. |
| Edit and delete | Only the author edits (another member and the leader get `403`). The author and the leader delete. The rows stay with `deleted_at` set. An archived group refuses edit, delete, and pin, and shows no rights. |
| Pins | A member gets `403`. Three pins work, a 4th gives `409`, and a place is freed by unpinning or by deleting a pinned post. |

**Verify.** Run from `backend/`: `npx tsc --noEmit`, `npm run lint` (0 warnings and 0 errors), `npm test` (414 in 39 suites), and `npm run test:e2e` (143 in 11 suites). `git --no-pager diff package.json` shows no change.

## Known Limits of the Posts

| Limit | Plain-English explanation |
|---|---|
| Pinning or unpinning changes `updated_at` | Prisma updates that column on every change. The frontend shows `created_at` as the time a post was written. |
| No "edited" mark | The reply has `updated_at`, but a pin changes it too, so it cannot tell an edit apart. |
| Plain text only | No pictures and no files inside a post. Files have their own section (week 7). |
| Posts cannot be reported yet | Reports come in week 10. A soft-deleted post keeps its row for that. |
| A removed member's post keeps their name | It is group history. Only their rights end. |

---

# Part 18 — The Notification Bell (ADDED)

**What problem this solves:** a student in three groups cannot check every group by hand to see whether the leader answered, planned a session, or posted. The bell collects every notification in one list, the badge shows how many are new, and the student marks them as read. With Parts 16 and 17, all 7 notification types are now saved, so the bell covers the whole core journey.

> **Status (17 December 2026):** the work in this part is written, committed, and checked. `npx tsc --noEmit` prints nothing. `npm run lint` shows 0 warnings and 0 errors (on 145 files). `npm test` passes 425 tests in 41 suites. `npm run test:e2e` passes 149 tests in 12 suites, and the output names `studycircle_test`.

**Part 18 did not change the schema, any migration, `app.module.ts`, or `package.json`.** The `notifications` table and its `(user_id, read_at)` index already existed. `create()` and `createMany()` did not change.

## Step 83 — The Bell Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Route paths | `GET /users/me/notifications`, `GET /users/me/notifications/unread-count`, `POST /notifications/:id/read`, `POST /users/me/notifications/read-all` | "My whole bell list" uses `me`. One notification uses its id, like every other action. |
| 2 | Mark all as read | Included. The reply is `{ "updated_count": 5 }`. | One click clears the badge. |
| 3 | A filter | An optional `?unread=true`. `false`, an empty value, or no value shows everything. | For a "show unread only" switch. |
| 4 | The reply shape | `id`, `type`, `group_id`, `group_title`, `message`, `related_id`, `is_read`, `read_at`, `created_at`. The four payload keys are copied out one by one. | The frontend reads every field in one place, and nothing extra stored in the JSON can reach the reply. |
| 5 | Marking one as read | Twice gives `200` and keeps the first `read_at`. Another person's notification gives the same `404` as an unknown id. | Nobody can find out which notification ids exist. |
| 6 | The unread count | `{ "unread_count": 12 }`, with no upper limit | The frontend shows "9+" above 9. |
| 7 | How the bell stays up to date | The frontend asks for the count every 60 seconds and after each page change | Live push can come later with the chat gateway. |
| 8 | Notifications about a group the person left | They stay. Opening the group gives the normal `404`. | They are the person's own history. |
| 9 | Old notifications | Kept, with no delete route | Paging keeps the list fast. A clean-up job can come later. |
| 10 | Where the code goes | A controller in the existing `notifications` module, and three read methods in the current `NotificationsService` | One service saves and reads notifications. |
| 11 | Rate limits | The list and the count keep the default of 100. Mark one 60, mark all 10 per minute. | 100 is plenty for one check every 60 seconds. A person may click through many notifications. |

## Step 84 — The Read Methods and the Controller

| File | What it does |
|---|---|
| `src/notifications/notifications.constants.ts` (NEW) | The two `unread` words and `NOTIFICATION_NOT_FOUND_MESSAGE` (`This notification does not exist`, `404`). |
| `src/notifications/dto/list-notifications.dto.ts` (NEW) | Extends `PaginationQueryDto` and adds `unread` (`true` or `false`, kept as text, because a value in the address is always text). |
| `src/notifications/notifications.service.ts` (CHANGED) | Adds `listMine()`, `countUnread()`, `markRead()`, and `markAllRead()`. |
| `src/notifications/notifications.controller.ts` (NEW, + spec) | `@Controller()` with no name, four routes. Both mark routes use `@HttpCode(HttpStatus.OK)`. |
| `src/notifications/notifications.module.ts` (CHANGED) | Lists the controller. Several modules import this module, and Nest creates a module only once, so the bell routes are added only once. |

| Method | What it does |
|---|---|
| `listMine(userId, dto)` | The person's own rows, the newest first (the id breaks ties), with pages. `?unread=true` adds `read_at IS NULL`. |
| `countUnread(userId)` | One count of the person's rows with an empty `read_at`. |
| `markRead(notificationId, userId)` | Finds the row by its id and the user id together (`404` otherwise). An unread row is changed with `updateMany` and `read_at: null` in the filter, so two clicks at once can never overwrite the first read time. |
| `markAllRead(userId)` | One `updateMany` over the person's unread rows. Rows that are already read keep their first time. |

**Reading the payload safely.** The payload column is JSON, so the database cannot promise its shape. `toNotificationView()` reads it only when it is a plain object, and `payloadNumber()` and `payloadText()` check the type of each of the four keys. A broken payload gives `null` fields and an empty message instead of breaking the whole list.

| Route | Success reply | Errors |
|---|---|---|
| `GET /users/me/notifications` | `200`, one page of notifications with `meta` | `400`, `401` |
| `GET /users/me/notifications/unread-count` | `200`, `{ unread_count }` | `401` |
| `POST /notifications/:id/read` | `200`, the notification | `401`, `404`, `429` (60 per minute) |
| `POST /users/me/notifications/read-all` | `200`, `{ updated_count }` | `401`, `429` (10) |

## Step 85 — Tests and Verify Part 18

**Unit tests** (`npm test`): 425 tests in 41 suites. New files: `notifications.controller.spec.ts` and `dto/notifications-dto.spec.ts`. `notifications.service.spec.ts` got 8 new tests (the list, the filter, the safe payload copy and a broken payload, the count, mark one, an already read row, the `404`, and mark all).

**E2E tests** (`npm run test:e2e`): 149 tests in 12 suites. `test/notifications.e2e-spec.ts` (NEW) holds 6 tests on the real test database:

| Group | What is proved |
|---|---|
| Login | All four routes give `401` without a cookie. |
| A real action | The leader creates a session through the real route. The member's badge shows 1, and the bell list shows `session_created` with the right message and `related_id`. The leader's badge stays at 0. |
| The list | Only the person's own rows, the newest first, pages, the unread filter, an extra payload key never sent, a bad filter word, and an unknown key. |
| Mark one | `is_read` and `read_at`, the same `read_at` on a second click, and the same `404` for another person's row, an unknown id, and a word as the id. The other person's row stays unread. |
| Mark all | Only the person's own unread rows change, the count comes back, and a second call changes 0. The 11th call in a minute gives `429`. |

**Verify.** Run from `backend/`: `npx tsc --noEmit`, `npm run lint` (0 warnings and 0 errors), `npm test` (425 in 41 suites), and `npm run test:e2e` (149 in 12 suites). `git --no-pager diff package.json` shows no change.

## Known Limits of the Bell

| Limit | Plain-English explanation |
|---|---|
| The bell is not live | The frontend asks every 60 seconds. Live push comes with the chat gateway. |
| Notifications are never deleted | A clean-up job (for example after 90 days) can come later. |
| A notification about a group the person left still shows | Opening the group gives the normal `404`. The frontend shows a plain message. |
| A notification cannot be marked as unread again | Not needed in the MVP. |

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

**The two messages** (field messages start with the snake_case field name, API shape v6, Section 3, rule 4):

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

**Postman test 99** (in `postman_manual_api_tests.md`):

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

**Postman tests 100 to 116** (in `postman_manual_api_tests.md`). Postman does not send its cookie jar with a Socket.IO request, so a small post-response script on the login request copies the cookie into a Postman global variable, and the Socket.IO request sends it as a `Cookie` header. The variable and the script are removed after the tests.

**Verify.** Run from `backend/`: `npx tsc --noEmit` (prints nothing), `npm run lint` (0 warnings and 0 errors), `npm test` (569 in 56 suites), and `npm run test:e2e` (176 in 14 suites, or only `npm run test:e2e -- chat`). `npm run start:dev` lists `Mapped {/api/v1/groups/:id/messages, GET}` and `Mapped {/api/v1/messages/:id, DELETE}`.

## Known Limits of the Chat

| Limit | Plain-English explanation |
|---|---|
| One server only | The rooms and the rate limit counts live in the memory of one server. More servers would need a shared Socket.IO adapter (for example Redis) and a shared counter. |
| A suspension does not close an open connection by itself | A suspended account is refused on its next event and closes then, and every connection closes when its 15-minute token runs out. The admin suspend route can call the chat rooms service later. |
| `join_group` and `leave_group` have no rate limit | Only `send_message` is counted. Each join reads the database, so a flood of joins costs a little. A small limit can be added later. |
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
| Postman | Tests 139 to 149 (see `postman_manual_api_tests.md`) |

> **Status (26 December 2026):** the work in this part is written and checked, with the results above.

## Known Limits of Closing a Group

| Limit | Plain-English explanation |
|---|---|
| No button in the frontend yet | The routes work. The page comes in a separate piece of work. |
| Reopen does not bring things back | The leader plans new sessions, and students send new requests. |
| A running session cannot get a new time in a closed group | Its other details can still be edited until it ends. |

---

## Final Folder Structure (Just After NestJS Setup)

This is the exact folder and file structure immediately after running the NestJS setup commands (Steps 1 to 7). A zipped copy of this repository matches this state. The tree represents the project state **just after the NestJS setup is complete**. Dependency contents are collapsed because `node_modules/` contains thousands of generated files. Git internals are also collapsed to keep the verification tree readable.

```text
studycircle-peer_study_group_finder/
├── .git/
│   └── ... (Git metadata)
├── .gitignore
├── backend/
│   ├── .gitattributes
│   ├── .oxlintrc.json
│   ├── .prettierrc
│   ├── AGENTS.md
│   ├── README.md
│   ├── dist/
│   │   ├── app.controller.d.ts
│   │   ├── app.controller.js
│   │   ├── app.controller.js.map
│   │   ├── app.module.d.ts
│   │   ├── app.module.js
│   │   ├── app.module.js.map
│   │   ├── app.service.d.ts
│   │   ├── app.service.js
│   │   ├── app.service.js.map
│   │   ├── main.d.ts
│   │   ├── main.js
│   │   └── main.js.map
│   ├── jest.config.ts
│   ├── nest-cli.json
│   ├── node_modules/
│   │   └── ... (dependencies)
│   ├── package-lock.json
│   ├── package.json
│   ├── src/
│   │   ├── app.controller.spec.ts
│   │   ├── app.controller.ts
│   │   ├── app.module.ts
│   │   ├── app.service.ts
│   │   └── main.ts
│   ├── test/
│   │   ├── app.e2e-spec.ts
│   │   └── jest-e2e.json
│   ├── tsconfig.build.json
│   ├── tsconfig.build.tsbuildinfo
│   └── tsconfig.json
├── documentation/
│   └── (empty before this document is added)
└── frontend/
    └── (empty placeholder folder)
```

`dist/` and `tsconfig.build.tsbuildinfo` are generated build artifacts. They are shown because they are present in the provided archive; the root `.gitignore` blocks them from being committed. `backend/node_modules/` is also present locally but is ignored by Git.

## Final Folder Structure (After Prisma Setup) (ADDED)

This shows only what is **new or changed** in `backend/` after Part 2. Everything else stays as in the tree above.

```text
backend/
├── .env                          (real secrets, NOT committed)
├── .env.example                  (fake values, committed)
├── prisma.config.ts              (Prisma settings, committed)
├── prisma/
│   ├── schema.prisma             (17 models, 10 enums)
│   └── migrations/
│       ├── 20261106174645_init/
│       │   └── migration.sql     (tables + 2 hand-written partial indexes)
│       ├── 20261107061259_change_delete_rules/
│       │   └── migration.sql     (3 foreign keys changed to Restrict)
│       └── migration_lock.toml
├── src/
│   ├── app.module.ts             (CHANGED: imports ConfigModule and PrismaModule)
│   ├── main.ts                   (CHANGED: shutdown hooks)
│   ├── generated/
│   │   └── prisma/               (generated client, NOT committed)
│   └── prisma/
│       ├── prisma.module.ts      (global module)
│       └── prisma.service.ts     (database connection)
└── package.json                  (CHANGED: Prisma packages, @nestjs/config, pg, dotenv)
```

## Final Folder Structure (After Shared API Layer) (ADDED)

This shows only what is **new or changed** after Part 3. Everything else stays as in the trees above.

```text
backend/
├── package.json                      (CHANGED: class-validator and class-transformer added)
└── src/
    ├── app.module.ts                 (CHANGED: imports the six feature modules)
    ├── main.ts                       (CHANGED: prefix, global pipes, interceptor, filter)
    ├── admin/
    │   └── admin.module.ts           (empty module)
    ├── auth/
    │   └── auth.module.ts            (empty module)
    ├── chat/
    │   └── chat.module.ts            (empty module)
    ├── groups/
    │   └── groups.module.ts          (empty module)
    ├── sessions/
    │   └── sessions.module.ts        (empty module)
    ├── users/
    │   └── users.module.ts           (empty module)
    └── common/
        ├── constants/
        │   ├── admin-actions.ts
        │   ├── file-upload.ts
        │   ├── index.ts
        │   ├── notification-types.ts
        │   └── report-reasons.ts
        ├── filters/
        │   ├── all-exceptions.filter.ts
        │   └── all-exceptions.filter.spec.ts
        ├── interceptors/
        │   ├── response.interceptor.ts
        │   └── response.interceptor.spec.ts
        ├── pagination/
        │   ├── pagination.ts
        │   └── pagination.spec.ts
        ├── pipes/
        │   ├── snake-to-camel.pipe.ts
        │   └── validation-pipe.factory.ts
        └── utils/
            ├── case-converter.ts
            └── case-converter.spec.ts
```

## Final Folder Structure (After Seed Script) (ADDED)

This shows only what is **new or changed** after Part 4. Everything else stays as in the trees above.

```text
backend/
├── .env.example                      (CHANGED: SEED_ADMIN_PASSWORD added)
├── package.json                      (CHANGED: seed script, tsx, bcrypt, @types/bcrypt, allowScripts)
├── prisma.config.ts                  (CHANGED: migrations.seed)
└── prisma/
    ├── seed.ts                       (entry file: guards, wipe, seed steps, checks, counts)
    └── seed/
        ├── client.ts                 (the seed's own Prisma client)
        ├── data.ts                   (fake word lists and settings)
        ├── guards.ts                 (production, local-host, and password checks)
        ├── random.ts                 (repeatable random numbers)
        ├── reset.ts                  (wipes all 17 tables)
        ├── seed-chat.ts              (messages and posts)
        ├── seed-groups.ts            (groups, members, join requests)
        ├── seed-lookups.ts           (levels, subjects, student interests)
        ├── seed-sessions.ts          (sessions, attendance, reviews)
        ├── seed-users.ts             (admin and students)
        └── verify.ts                 (rule checks after seeding)
```

## Final Folder Structure (After Test Database) (ADDED)

This shows only what is **new or changed** after Part 5. Everything else stays as in the trees above. `package.json` did not change.

```text
backend/
├── .env                              (CHANGED: TEST_DATABASE_URL added, NOT committed)
├── .env.example                      (CHANGED: TEST_DATABASE_URL added, fake value)
└── test/
    ├── app.e2e-spec.ts               (starter test, unchanged)
    ├── database-rules.e2e-spec.ts    (3 checks: test database name, both partial indexes, cleaner)
    ├── jest-e2e.json                 (CHANGED: globalSetup, setupFiles, maxWorkers)
    └── support/
        ├── clean-database.ts         (test client, real database name check, table cleaner)
        ├── global-setup.ts           (guard, then prisma migrate deploy on the test database)
        ├── guard.ts                  (refuses any link that is not a local test database)
        └── test-env.ts               (copies TEST_DATABASE_URL into DATABASE_URL)
```

## Final Folder Structure (After Dependency Audit Review) (ADDED)

This shows only what is **new or changed** after Part 6. Everything else stays as in the trees above.

```text
backend/
├── package.json                      (CHANGED: @nestjs/mau removed from devDependencies)
└── package-lock.json                 (CHANGED: unused packages removed, safe updates inside the allowed ranges)
```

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

## Final Folder Structure (After Group Routes) (ADDED)

This shows only what is **new or changed** after Part 12. Everything else stays as in the trees above. `package.json` did not change.

```text
backend/
├── src/
│   └── groups/
│       ├── groups.constants.ts           (NEW: text limits, size range 2 to 30, six messages)
│       ├── groups.module.ts              (CHANGED: lists GroupsController and GroupsService)
│       ├── groups.service.ts             (NEW: createGroup, getGroup, updateGroup, safe select, reply shape)
│       ├── groups.controller.ts          (NEW: POST /groups, GET /groups/:id, PATCH /groups/:id)
│       ├── groups.controller.spec.ts     (NEW: 3 tests)
│       └── dto/
│           ├── create-group.dto.ts       (NEW)
│           ├── update-group.dto.ts       (NEW)
│           └── groups-dto.spec.ts        (NEW: 11 tests)
└── test/
    └── groups.e2e-spec.ts                (NEW: 14 tests for the three group routes)
```

## Final Folder Structure (After Group Search) (ADDED)

This shows only what is **new or changed** after Part 13. Everything else stays as in the trees above. `package.json` did not change.

```text
studycircle-peer_study_group_finder/
├── screenshots/
│   └── postman_manual_api_testing/       (CHANGED: 9 new screenshots, tests 40 to 48)
└── backend/
    ├── src/
    │   ├── common/
    │   │   └── pagination/
    │   │       └── pagination-query.dto.ts   (NEW: the shared page and limit query keys)
    │   └── groups/
    │       ├── groups.constants.ts           (CHANGED: the exam range message)
    │       ├── groups.service.ts             (CHANGED: card select, card shape, searchGroups)
    │       ├── groups.service.spec.ts        (NEW: 17 tests for the search)
    │       ├── groups.controller.ts          (CHANGED: GET /groups)
    │       ├── groups.controller.spec.ts     (CHANGED: 1 new test)
    │       └── dto/
    │           ├── search-groups.dto.ts      (NEW: the search filters and sort)
    │           └── groups-dto.spec.ts        (CHANGED: 11 new tests)
    └── test/
        └── groups.e2e-spec.ts                (CHANGED: 5 new search tests, 4 routes in the no-cookie test)
```

## Final Folder Structure (After Join Requests) (ADDED)

This shows only what is **new or changed** after Part 14. Everything else stays as in the trees above. `package.json` did not change.

```text
studycircle-peer_study_group_finder/
├── screenshots/
│   └── postman_manual_api_testing/       (CHANGED: new screenshots, tests 49 to 60)
└── backend/
    ├── src/
    │   ├── app.module.ts                 (CHANGED: imports JoinRequestsModule)
    │   ├── common/
    │   │   └── database/
    │   │       ├── run-serializable.ts       (NEW: Serializable transaction with retry on P2034)
    │   │       └── run-serializable.spec.ts  (NEW: 9 tests)
    │   ├── notifications/
    │   │   ├── notifications.module.ts       (NEW: provides and exports the service)
    │   │   ├── notifications.service.ts      (NEW: saves one notification row, inside a transaction when given one)
    │   │   └── notifications.service.spec.ts (NEW: 3 tests)
    │   └── join-requests/
    │       ├── join-requests.constants.ts    (NEW: limits and five messages)
    │       ├── join-requests.module.ts       (NEW)
    │       ├── join-requests.controller.ts   (NEW: six routes)
    │       ├── join-requests.controller.spec.ts (NEW: 6 tests)
    │       ├── join-requests.service.ts      (NEW: send, cancel, two lists, approve, reject)
    │       ├── join-requests.service.spec.ts (NEW: 25 tests)
    │       └── dto/
    │           ├── send-join-request.dto.ts      (NEW)
    │           ├── reject-join-request.dto.ts    (NEW)
    │           └── join-requests-dto.spec.ts     (NEW: 10 tests)
    └── test/
        └── join-requests.e2e-spec.ts         (NEW: 18 tests for the six routes)
```

## Final Folder Structure (After Member Routes) (ADDED)

This shows only what is **new or changed** after Part 15. Everything else stays as in the trees above. `package.json` did not change.

```text
studycircle-peer_study_group_finder/
├── screenshots/
│   └── postman_manual_api_testing/       (CHANGED: new screenshots, tests 61 to 70)
└── backend/
    ├── src/
    │   ├── common/
    │   │   └── database/
    │   │       └── run-serializable.ts       (CHANGED: only the comment about the row lock)
    │   └── groups/
    │       ├── groups.constants.ts           (CHANGED: six new constants)
    │       ├── groups.module.ts              (CHANGED: NotificationsModule, two controllers, three providers, exports LeadershipService)
    │       ├── leadership.service.ts         (NEW: row lock, makeLeader, promoteNextLeader, archive)
    │       ├── leadership.service.spec.ts    (NEW)
    │       ├── group-members.service.ts      (NEW: member list, leave, remove, handover)
    │       ├── group-members.service.spec.ts (NEW)
    │       ├── group-members.controller.ts   (NEW: four routes)
    │       ├── group-members.controller.spec.ts (NEW)
    │       └── dto/
    │           ├── handover-leadership.dto.ts      (NEW)
    │           └── handover-leadership.dto.spec.ts (NEW)
    └── test/
        └── group-members.e2e-spec.ts         (NEW: 19 tests for the four routes)
```

## Final Folder Structure (After Sessions and My Groups) (ADDED)

This shows only what is **new or changed** after Part 16. Everything else stays as in the trees above. `package.json` did not change.

```text
backend/
├── src/
│   ├── notifications/
│   │   ├── notifications.service.ts      (CHANGED: createMany and the shared toJsonPayload)
│   │   └── notifications.service.spec.ts (CHANGED: 4 new tests)
│   ├── groups/
│   │   ├── groups.module.ts              (CHANGED: MyGroupsController and MyGroupsService)
│   │   ├── my-groups.service.ts          (NEW: the "my groups" list with next_session_at)
│   │   ├── my-groups.service.spec.ts     (NEW)
│   │   ├── my-groups.controller.ts       (NEW: GET /users/me/groups)
│   │   └── my-groups.controller.spec.ts  (NEW)
│   └── sessions/
│       ├── sessions.constants.ts         (NEW: limits, the zone pattern, the "when" words, messages)
│       ├── sessions.module.ts            (CHANGED: NotificationsModule, the controller, the service)
│       ├── sessions.service.ts           (NEW: every session rule, the raw SQL page query)
│       ├── sessions.service.spec.ts      (NEW)
│       ├── sessions.controller.ts        (NEW: ten routes)
│       ├── sessions.controller.spec.ts   (NEW)
│       └── dto/
│           ├── create-session.dto.ts       (NEW)
│           ├── update-session.dto.ts       (NEW)
│           ├── cancel-session.dto.ts       (NEW)
│           ├── mark-attendance.dto.ts      (NEW)
│           ├── list-group-sessions.dto.ts  (NEW)
│           └── sessions-dto.spec.ts        (NEW)
└── test/
    ├── sessions.e2e-spec.ts              (NEW: 23 tests for the ten routes)
    └── my-groups.e2e-spec.ts             (NEW: 3 tests)
```

## Final Folder Structure (After Group Posts) (ADDED)

This shows only what is **new or changed** after Part 17. `package.json` did not change.

```text
backend/
├── src/
│   ├── app.module.ts                     (CHANGED: imports PostsModule)
│   └── posts/
│       ├── posts.constants.ts            (NEW: limits, the 3-pin cap, messages)
│       ├── posts.module.ts               (NEW)
│       ├── posts.service.ts              (NEW: every post rule)
│       ├── posts.service.spec.ts         (NEW)
│       ├── posts.controller.ts           (NEW: seven routes)
│       ├── posts.controller.spec.ts      (NEW)
│       └── dto/
│           ├── create-post.dto.ts        (NEW)
│           ├── update-post.dto.ts        (NEW)
│           └── posts-dto.spec.ts         (NEW)
└── test/
    └── posts.e2e-spec.ts                 (NEW: 13 tests for the seven routes)
```

## Final Folder Structure (After the Notification Bell) (ADDED)

This shows only what is **new or changed** after Part 18. `package.json` did not change.

```text
backend/
├── src/
│   └── notifications/
│       ├── notifications.constants.ts       (NEW: the "unread" words and the 404 message)
│       ├── notifications.module.ts          (CHANGED: the controller)
│       ├── notifications.service.ts         (CHANGED: listMine, countUnread, markRead, markAllRead)
│       ├── notifications.service.spec.ts    (CHANGED: 8 new tests)
│       ├── notifications.controller.ts      (NEW: four routes)
│       ├── notifications.controller.spec.ts (NEW)
│       └── dto/
│           ├── list-notifications.dto.ts    (NEW)
│           └── notifications-dto.spec.ts    (NEW)
└── test/
    └── notifications.e2e-spec.ts            (NEW: 6 tests for the four routes)
```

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
| `nest` is not recognized | The global npm binary folder is not available in the PowerShell `PATH`, or the CLI was not installed globally. | Run `npm install -g @nestjs/cli@12.0.11`. If the command still is not recognized, add npm's global binary folder to `PATH`, restart the VS Code terminal, and run `nest --version`. |
| `TS5098` or `TS5107` mentions `moduleResolution` | `tsconfig.json` uses an incompatible module-resolution value for TypeScript 6 and `resolvePackageJsonExports`. | Set `"module": "commonjs"` and `"moduleResolution": "bundler"`. Keep `"resolvePackageJsonExports": true`. |
| `ENOENT` or files cannot be found | The command is being run from the wrong folder. | Use `cd backend` before backend scripts. Return to the repository root before root-level commands. |
| `EADDRINUSE` for port `3000` | Another process is already using the Nest or planned Next.js default port. | Stop the other process, or run the application on another port. When the frontend is added, use `3001` for Next.js if the backend remains on `3000`. |
| A second project appears inside `backend/` | Nest was run from inside `backend/`, or the project was created without the intended folder name. | Create the project from the repository root with `nest new backend --skip-git`. Remove the accidental nested project only after confirming that it contains no required work. |
| `permission denied for schema public` | The app user cannot create tables in the `public` schema (newer PostgreSQL versions). | Connect to the database as `postgres` and run `GRANT ALL ON SCHEMA public TO studycircle_user;`. Do this in both `studycircle` and `studycircle_shadow`. |
| Prisma error about the shadow database | `SHADOW_DATABASE_URL` is missing or wrong, or the shadow database does not exist or has no permissions. | Create `studycircle_shadow`, grant the permissions from Step 8, and check `SHADOW_DATABASE_URL` in `.env`. |
| `P1001: Can't reach database server` | PostgreSQL is not running, or the port, user, or password in `DATABASE_URL` is wrong. | Start PostgreSQL and check `backend/.env`. Never paste the real URL into chat or Git. |
| `DATABASE_URL is missing` when the app starts | `.env` does not exist, is in the wrong folder, or the variable name is misspelled. | Copy `.env.example` to `backend/.env` and fill in the real values. |
| `Cannot find module '../generated/prisma/client'` | The generated client does not exist yet. It is not committed. | Run `npx prisma generate` from `backend/`. |
| `Prisma Client` types look old after a pull | `schema.prisma` changed, but the client was not regenerated. | Run `npx prisma generate`. |
| `prisma migrate` or `prisma generate` command not found, or a Prisma 8 message appears | Prisma 8 was installed by accident (for example with `prisma@latest`). | Install the exact version: `npm install --save-exact --save-dev prisma@7.10.1`. |
| npm says install scripts were blocked | npm 12 blocks install scripts by default. | Run `npm install-scripts approve @parcel/watcher prisma @prisma/engines`. Approve only packages you trust. |
| `Error 23505` (duplicate key) on a test insert | A database rule refused a duplicate (for example a second active leader). | This is the rule working. Fix the test data, not the index. |
| A 404 at `http://localhost:3000/` | The `/api/v1` prefix is on (Step 20). | Use `http://localhost:3000/api/v1`. The plain "Cannot GET /" page at `/` is normal. It is not the JSON error shape. |
| `TS1261`: file name differs only in casing (for example `common/Pipes` and `common/pipes`) | A folder name on disk has a capital letter, but the code imports it in lowercase. Windows does not mind, but TypeScript refuses it, and Linux would break. | Rename the folder to lowercase in two steps from `src/common`: `Rename-Item Pipes pipes_temp`, then `Rename-Item pipes_temp pipes`. Git ignores case-only renames on Windows, so also run `git rm -r --cached src/common/Pipes` and then `git add src/common/pipes` from `backend/`. Commit, push, and check that GitHub shows the lowercase name. |
| A 400 `Validation failed` with `property ... should not exist` | The request has a field that the DTO does not list. Unknown fields are refused on purpose. | Remove the field from the request, or add it to the DTO if it belongs there. |
| A 400 on `?page=2` for a list route | The DTO does not list `page` and `limit`. | Add both to the DTO with `@IsOptional()` only. The pagination helper cleans the values. |
| `Cannot find module 'class-validator'` | The packages are not installed on this machine (for example after a pull). | Run `npm ci` from `backend/`. |
| A 500 reply that says "Something went wrong on our side" | The real error is hidden from the reply on purpose. | Read the terminal where `npm run start:dev` is running. The details are in the server log. |
| A database error gives 500 and not 409 or 404 | The Prisma error code is not in the exception filter's map. | Read the code in the terminal, add it to the map in `all-exceptions.filter.ts`, and add a test for it. |
| The build fails and mentions `Record<AdminAction, AdminTargetType>` | An admin action has no target type. | Add the action to the table in `admin-actions.ts`. |
| `npm run seed` says it cannot find `prisma/seed.ts` | The seed file does not exist yet, or the command runs from the wrong folder. | Run it from `backend/`. Check that `backend/prisma/seed.ts` exists. |
| `seed refused: NODE_ENV is "production"` | `NODE_ENV` is set to `production` in this terminal. | This is the guard working. In PowerShell run `Remove-Item Env:NODE_ENV` and run the seed again. |
| `seed refused: the database is not on this computer` | The host in `DATABASE_URL` is not `localhost`, `127.0.0.1`, or `[::1]`. | Check `backend/.env`. The seed only wipes a local database. Do not change the guard to get around it. |
| `seed refused: SEED_ADMIN_PASSWORD ...` (missing, placeholder, or too short) | The variable is not in `backend/.env`, still has the placeholder, or has fewer than 8 characters. | Add your own real password of at least 8 characters to `backend/.env`. |
| `seed verify failed:` followed by a list | A seed file broke a project rule, or the group plan changed without `EXPECTED_GROUPS` in `verify.ts`. | Read the list. Each line names the failed check. Fix the seed file, not the check. |
| `seed wipe failed: the users table is not empty` | The wipe command did not clear the table. | Check that the database user can run `TRUNCATE`, and that nothing else is writing to the database. |
| npm warns that the `esbuild` or `bcrypt` install script was blocked | npm 12 blocks install scripts that are not approved. | For `bcrypt`, run `npm install-scripts approve bcrypt`. Leave `esbuild` blocked unless `tsx` stops working. |
| Prisma prints an "Update available 7.10.1 -> 8.0.0" box | A newer Prisma pre-release exists. | Ignore it. Never run `npm i --save-dev prisma@latest`. See the rules at the end. |
| `Cannot find module '../../src/generated/prisma/client'` when the seed runs | The generated client does not exist yet. It is not committed. | Run `npx prisma generate` from `backend/`. |
| `test setup stopped: TEST_DATABASE_URL is missing` | The variable is not in `backend/.env`, or its name is misspelled. | Add it to `backend/.env`. See `backend/.env.example` and Step 29. |
| `test setup stopped: the database name "..." does not end with "_test"` | `TEST_DATABASE_URL` points to a database that is not a test database. | This is the guard working. Fix the link in `backend/.env`. Do not weaken the guard. |
| `test setup stopped: the test database must be on this computer (localhost)` | The host in `TEST_DATABASE_URL` is not `localhost`, `127.0.0.1`, or `[::1]`. | Check `backend/.env`. Tests wipe data, so they only run on a local database. |
| `test setup stopped: could not apply the migrations to the test database` | PostgreSQL is not running, `studycircle_test` does not exist, or the app user has no permission. | Read the output above that line. Check Step 28, including `GRANT ALL ON SCHEMA public` inside `studycircle_test`. |
| `permission denied for schema public` when the e2e tests start | The schema permission was not given inside `studycircle_test`. | Connect to `studycircle_test` as `postgres` and run `GRANT ALL ON SCHEMA public TO studycircle_user;`. |
| A test fails because a table or column is missing | A new migration arrived and the test database is behind. | Run `npm run test:e2e` again. The global setup applies pending migrations. |
| Tests pass alone but fail together, or one test sees data from another | Test files run at the same time on one database. | Keep `"maxWorkers": 1` in `jest-e2e.json`, and call `cleanDatabase()` in `beforeEach`. |
| Jest says it did not exit one second after the tests finished | A test left a database connection or an app open. | Call `prisma.$disconnect()` in `afterAll`, and `app.close()` after every `createTestApp()`. |
| The "both partial unique indexes" test fails | An index is missing from `studycircle_test`. A migration was edited, or the database was built another way. | Never edit an applied migration. Check `pg_indexes`. Rebuild the test database from the migrations. |
| `ExperimentalWarning: VM Modules is an experimental feature` | The test scripts run Node with `--experimental-vm-modules`. | Ignore it. It is only a warning. |
| `npx tsc --noEmit` asks "Need to install the following packages: tsc" | The command was run outside `backend/`, so npx cannot find the installed TypeScript and offers a different package named `tsc`. | Do not type `y`. Press `Ctrl+C`, run `cd backend`, then run the command again. |
| `git diff` stops with `(END)` at the bottom | Git shows long output in a pager. | Press `q` to leave it. Next time use `git --no-pager diff`. |
| `npm audit` still lists findings after `npm audit fix` | The remaining findings have no safe fix. npm suggests `--force`, which would install an old Jest. | Do not use `--force`. Check that the list holds only development tools (Part 6, Step 34), and keep the "Known issues" note in the README. |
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
| A chat connection gives `connect_error` with `Please log in to continue` | No `access_token` cookie reached the handshake, the token is older than 15 minutes, or the account is suspended or deleted. | Log in again. In Postman, send the cookie as a `Cookie` header, because Postman does not use its cookie jar for Socket.IO (Part 21, Step 93). The HTTP guards never run on chat (Part 21, Step 88). |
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
| `npm run lint` shows a `typescript(unbound-method)` warning in a test | A test passes a class method on its own, for example `DemoController.prototype.closed`, so the lint rule worries it may lose `this`. | If the method never uses `this`, write it as `name(this: void): void {}` (Part 12, Step 60). If it does use `this`, pass an arrow function instead. Keep the lint output at 0 warnings. |
| `GET /subjects` or `GET /levels` gives `{ "data": [] }` | No active rows exist. The development database may be empty, or every row is hidden (`is_active = false`). | Run `npm run seed` from `backend/`, or check `is_active` in DBeaver. An empty list is the correct reply, not a bug. |
| A subject is in the database but not in `GET /subjects` | The subject is hidden (`is_active = false`). Hidden rows are left out on purpose. | Show it again in DBeaver (`UPDATE subjects SET is_active = true WHERE id = ...;`). The admin routes for this come in week 9. |
| `POST /groups` gives `400`, `An in-person group needs a location` | `mode` is `in_person` and `location` is missing, empty, or only spaces. | Send a place, for example `"location": "Library room 2"`, or use `"mode": "online"`. |
| `POST /groups` or `PATCH /groups/:id` gives `400`, `The exam date cannot be in the past` | The date is before today (by the server's UTC clock). | Send today or a later day, or `null` for no exam date. An old date that did not change is accepted on edit. |
| `POST /groups` gives `400` with `exam_date must look like YYYY-MM-DD` | The date has a time part, slashes, or the day first. | Send only the day, for example `"exam_date": "2026-12-15"`. |
| `POST /groups` gives `404`, `This subject does not exist` or `This level does not exist` | The id is unknown, or the subject or level is hidden. | Pick an id from `GET /subjects` or `GET /levels`. |
| `PATCH /groups/:id` gives `403`, `Only the group leader can do this` | The person is a member or a stranger, not the leader. | Log in as the leader. The leader is read from `groups.leader_id`. |
| `PATCH /groups/:id` gives `409`, `The group already has more members than this size` | The new `max_size` is smaller than the number of active members (the leader counts too). | Pick a size at least as big as `member_count` on the group page. |
| DBeaver shows `joined_at` or `created_at` as `19:56 +06` when the real Dhaka time was 01:56 | A DBeaver display quirk with `timestamptz` columns. The stored value is right. | Compare with the API reply, which shows UTC (`...Z`). Leave the column out of report screenshots if it confuses readers. |
| `GET /groups/:id` gives `404` for a group that is in the database | The group is removed, deleted (`deleted_at` is filled), or archived and the person is not an active member. | Check `status`, `deleted_at`, and `group_members` in DBeaver. This is on purpose. |
| `POST /groups` gives `429` | More than 10 groups in one minute from one address. | Wait 60 seconds. The reply has a `Retry-After` header. |
| `GET /groups` gives `400`, `The first exam day cannot be after the last exam day` | `exam_from` is later than `exam_to`. | Swap the two days, or send only one of them. |
| `GET /groups` gives `400` with `property ... should not exist` | The address has a key the search does not list, for example `status`. | Use only `q`, `subject_id`, `level_id`, `mode`, `location`, `exam_from`, `exam_to`, `sort`, `page`, and `limit`. |
| `GET /groups` gives `400` for `subject_id` or `level_id` | The value is not a whole number from 1 to `MAX_INT_ID`, or the key was sent twice. | Send one plain number, for example `?subject_id=2`. Leave the key out for "any". |
| A group is in the database but not in `GET /groups` | It is not `active`, it is deleted, or its exam date has passed (by the server's UTC day). | Check `status`, `deleted_at`, and `exam_date` in DBeaver. This is on purpose. The group page (`GET /groups/:id`) still opens a closed group. |
| `GET /groups` gives `200` with `{ "data": [] }` | Nothing matches the filters, or the page is past the last page. | This is not an error. Check `meta.total`, and loosen the filters. |
| `DeprecationWarning: Calling client.query() when the client is already executing a query` in a test run | A query that asks for linked fields (like `subject` or `_count`) runs inside a transaction. Prisma 7 starts several small queries at once on the one transaction connection. | Read with linked fields outside a transaction, as the search does (Part 13, Step 61). To find the line, run `$env:NODE_OPTIONS="--trace-deprecation"` before the tests, then `$env:NODE_OPTIONS=""` after. |
| Postman says `Invalid protocol: get http:` | The word `GET` was pasted into the address box. | Keep `GET` in the dropdown and only the address in the box. |
| `POST /groups/:id/join-requests` gives `409`, `You already have a pending request for this group` | The student already has a pending request for this group. The partial unique index refused the second one (`P2002`). | This is the rule working. Cancel the old request (`POST /join-requests/:id/cancel`) or wait for the leader's answer. |
| `POST /groups/:id/join-requests` gives `409`, `You are already a member of this group` | The person is an active member, or the leader, of the group. | This is the rule working. A person who left or was removed may ask again. |
| `POST /groups/:id/join-requests` gives `404`, `This group does not exist` | The group is closed, archived, removed, deleted, or unknown. Only `active` groups take requests. | Check `status` and `deleted_at` in DBeaver. This is on purpose. |
| A join request route gives `409`, `This group is full` | The active members (the leader counts) have reached `max_size`. A group that is not `active` gives `This group is not open` instead. | Check `max_size`, the active member count in DBeaver. The leader can raise the size with `PATCH /groups/:id`, or reject the request. |
| Approve, reject, or cancel gives `409`, `This request has already been answered` | Only `pending` can change. Approved, rejected, and cancelled are final. | Check `status` in `join_requests`. The student can send a new request if nothing is pending. |
| Approve or reject gives `404`, `This join request does not exist` | The id is unknown, the person is not in the group, or the student's account is suspended or deleted. | Check the id, the login, and the student's `status` in DBeaver. |
| The leader's list or approve gives `403`, `Only the group leader can do this` | The person is a member of the group, but not its leader. | Log in as the leader. The leader is read from `groups.leader_id`. |
| Approve gives `409`, `The server was busy. Please try again` | Two transactions collided on the same group three times in a row. | Click again. The retry helper already tried 3 times. |
| Reject gives `400` and every `field` is `reason` | The reason is missing, shorter than 3 characters after trimming, longer than 500, or not text. | Send a real reason, for example `{ "reason": "We meet only in the evening" }`. |
| Sending a join request gives `429` | More than 10 sends in one minute from one address. Refused duplicates count too. | Wait 60 seconds. The reply has a `Retry-After` header. |
| The leader's list is empty, but a student asked | Only pending requests of active, not deleted students show. The request may be answered, or the student suspended. | Check `status` in `join_requests` and `users` in DBeaver. |
| A student does not see the reason on a request | The reason is shown only when the status is `rejected`. | Check that the request is rejected. This is on purpose. |
| Lint warns `typescript(require-array-sort-compare)` in a test | `.sort()` was used with no compare function. It compares numbers as text. | Use `.sort((a, b) => a - b)` for numbers, like `sortedStatuses` in the join requests e2e file. |
| A member route gives `404` for a group that exists | The person is not an active member. A person who left or was removed counts as a stranger. | Log in as an active member. This is on purpose. |
| Remove or handover gives `403`, `Only the group leader can do this` | The person is a member, but not the leader (`groups.leader_id`). After a handover, the old leader is a normal member. | Log in as the leader. |
| Remove or handover gives `404`, `This person is not an active member of this group` | The target never joined, left, was removed, or has a suspended or deleted account. | Pick a `user_id` from `GET /groups/:id/members`. |
| Remove gives `400`, `The leader cannot remove themselves. Use leave instead` | The leader sent their own id. | Use `POST /groups/:id/leave`. The auto-promote picks the next leader. |
| Remove or handover gives `409`, `Members cannot be changed in an archived group` | The group is `archived`. | This is on purpose. An archived group is history. |
| Handover gives `409`, `This group already has a leader. Please try again` | The one-leader index refused a second active leader (`P2002`). In real use, the two leader records were out of step. | Check `groups.leader_id` and the `leader` rows in `group_members` in DBeaver. They must match. Never drop the index. |
| The leader left, but nobody became the leader | Nobody else was an active member with an active account, so the group was archived. | Check `group_archived` in the reply. This is on purpose. |
| A leadership change seems to hang | Another transaction holds the same group row lock and has not finished, for example a paused debugger. | Finish or stop the other transaction. The lock ends with it. |
| Creating or editing a session gives `400` with `scheduled_at must be a date and time with a time zone` | The time has no zone at the end, for example `2026-12-20T18:00:00`. | Add the zone: `2026-12-20T18:00:00+06:00` for Bangladesh time, or a time in UTC ending with `Z`. |
| Creating a session gives `400`, `The session must start in the future` | The start is now or earlier. On an edit, the time was changed to a past time. | Pick a later time. Sending the old time again with an edit is fine. |
| Creating a session gives `400`, `An online session needs a meeting link`, or `An in-person session needs a location` | The place and link do not match the mode. | Online: send `meeting_link` (an `https://` address) and no `location`. In person: send `location` and no link. |
| Moving a session from online to a room gives `400`, `An in-person session cannot have a meeting link` | The old link is still saved. | Send `"meeting_link": null` in the same edit, together with `mode` and `location`. |
| A session route gives `409`, `This session is no longer scheduled` | The session is completed or cancelled. Both are final. | This is on purpose. Create a new session instead. |
| "Mark as completed" gives `409`, `A session can be marked as completed only after it starts` | The start time has not come yet. | Wait until the start time. To test by hand, move `scheduled_at` into the past in DBeaver first. |
| "I will attend" gives `409`, `Replies close when the session starts` | The start time has passed. | This is on purpose. The leader records who came after "Mark as completed". |
| Marking attendance gives `409`, `Attendance can be marked only after the session is completed` | The session is still `scheduled`. | Press "Mark as completed" first. |
| Marking attendance gives `400`, `Attendance can be marked only for members of this group` | The list names someone who is not an active member and never pressed "I will attend". | Pick the `user_id` values from `GET /groups/:id/members` or from `attendees` on the session page. |
| A session route gives `404`, `This session does not exist`, for a session in the database | The person is not an active member of its group (a stranger, or someone who left or was removed), or the group is removed or deleted. | Log in as an active member. This is on purpose. |
| A person is missing from `attendees` or `attending_count` although their row exists | They left or were removed, or their account is suspended or deleted. Only current active members are counted. | This is on purpose. The row stays as history. |
| The session list shows a running session under "upcoming" | "Upcoming" means "not ended yet" (start plus length). | This is on purpose. Use `?when=past` for ended sessions. |
| The dashboard (`GET /users/me/sessions/upcoming`) is empty, but a group has sessions | The sessions are cancelled or completed, have ended, belong to an archived group, or the person is not an active member there. | Check `status`, `scheduled_at`, `duration_minutes`, and `group_members` in DBeaver. |
| A post route gives `403`, `Only the group leader can post in this group` | The person is a member, and the group's `members_can_post` is off. | The leader turns it on with `PATCH /groups/:id` and `{ "members_can_post": true }`. |
| Editing a post gives `403`, `Only the author can edit this post` | Only the author edits, not even the leader. | The leader can delete the post instead. |
| Pinning gives `409`, `A group can have at most 3 pinned posts. Unpin one first` | Three visible posts of the group are already pinned. | Unpin one with `DELETE /posts/:id/pin`, or delete a pinned post. |
| A post is in the database but not in the list | `deleted_at` is filled (a soft delete), or the author's account is suspended or deleted. | Check `deleted_at` in `group_posts` and `status` in `users` in DBeaver. This is on purpose. |
| A post's `updated_at` changed, but nobody edited it | The post was pinned or unpinned. Prisma updates `updated_at` on every change. | Show `created_at` as the time a post was written. |
| `POST /notifications/:id/read` gives `404` for a notification in the database | It belongs to someone else. | Log in as its owner. This is on purpose, so nobody can find other people's notification ids. |
| The bell list has no notification for the person's own action | The person who acts is never told (for example, the leader who created a session). | This is on purpose. Log in as another member to see it. |
| A time written in DBeaver is read 6 hours late or early by the app | The app connection is not on UTC. Before Part 19, it used the time zone of the database server (`Asia/Dhaka`), and Prisma sends times without their zone. | Check that `prisma.service.ts`, `prisma/seed/client.ts`, and `test/support/clean-database.ts` all build the adapter with `createPostgresAdapter()`. Run `npm run test:e2e -- time-zone`. In DBeaver, write times with plain `now()`, never with `now() AT TIME ZONE 'UTC'`. |
| A list route gives `400` with `property ... should not exist` | The address has a key that the route does not list. | Session list: `when`, `page`, `limit`. Bell list: `unread`, `page`, `limit`. Post list, "my groups", and the dashboard: `page` and `limit` only. |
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
| Install the exact Nest CLI | `npm install -g @nestjs/cli@12.0.11` |
| Create the backend from the repository root | `nest new backend --skip-git` |
| Enter the backend folder | `cd backend` |
| Install packages from the lock file (fresh clone) | `npm ci` |
| Start the development server | `npm run start:dev` |
| Build the backend | `npm run build` |
| Check the code style (oxlint, changes no files, expect 0 warnings and 0 errors) | `npm run lint` |
| Run unit tests | `npm test` |
| Run end-to-end tests (builds `studycircle_test` from the migrations first, then runs) | `npm run test:e2e` |
| Run only the auth e2e tests | `npm run test:e2e -- auth.e2e-spec` |
| Stop the watch server | Press `Ctrl+C` |
| Check the running application | Open `http://localhost:3000/api/v1` (before Step 20: `http://localhost:3000/`) |
| Check the schema file | `npx prisma validate` |
| Tidy the schema file | `npx prisma format` |
| Generate the Prisma client | `npx prisma generate` |
| Create and apply a migration | `npx prisma migrate dev --name short_name_here` |
| Apply teammates' migrations | `npx prisma migrate dev` |
| Check migration status | `npx prisma migrate status` |
| Open the database viewer | `npx prisma studio` |
| Install the validation packages | `npm install class-validator class-transformer` |
| Fill the development database with fake data (wipes it first) | `npm run seed` |
| Same, through Prisma | `npx prisma db seed` |
| Check types without building (also covers the seed files) | `npx tsc --noEmit` |
| Check the runtime packages for vulnerabilities | `npm audit --omit=dev` |
| Check both partial indexes in the test database (DBeaver, connected to `studycircle_test`) | `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE '%one_%';` |
| See the full vulnerability list | `npm audit` |
| Find out which package needs another package | `npm ls package_name_here` |
| Preview the safe audit fix (changes nothing) | `npm audit fix --dry-run` |
| Apply the safe audit fix (never add `--force`) | `npm audit fix` |
| Show the `package.json` changes without the pager | `git --no-pager diff package.json` |
| See which rule ignores a path | `git check-ignore -v path_here` |
| See whether Git tracks a path | `git ls-files path_here` |
| Make a strong secret for `JWT_ACCESS_SECRET` (copy it into `.env` by hand, never paste it anywhere) | `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| Install the auth packages | `npm install @nestjs/jwt @nestjs/throttler cookie-parser` and `npm install --save-dev @types/cookie-parser` |
| Check that an open route is open | `curl.exe http://localhost:3000/api/v1` (expect `200`) |
| Check that a locked route is locked | `curl.exe http://localhost:3000/api/v1/auth/me` (expect `401`) |
| Check refresh token hashes (DBeaver, `studycircle`) | The query in Part 7, Step 43 (it never selects `token_hash`) |
| Check password hashes (DBeaver, `studycircle`) | The query in Part 7, Step 43 (it shows only `left(password_hash, 4)`) |
| Run only the profile e2e tests | `npm run test:e2e -- users.e2e-spec` |
| Check the two seed students after a Postman round (DBeaver, `studycircle`) | The query in `postman_manual_api_tests.md`, "Check the two seed students after round 2" |
| See the own profile (Postman, logged in) | `GET http://localhost:3000/api/v1/users/me/profile` |
| See another student's public profile (Postman, logged in) | `GET http://localhost:3000/api/v1/users/3/profile` |
| Run only the subject and level e2e tests | `npm run test:e2e -- lookups.e2e-spec` |
| See the active subjects (Postman, logged in) | `GET http://localhost:3000/api/v1/subjects` |
| See the active levels (Postman, logged in) | `GET http://localhost:3000/api/v1/levels` |
| Run only the group e2e tests | `npm run test:e2e -- groups.e2e-spec` |
| Create a group (Postman, logged in) | `POST http://localhost:3000/api/v1/groups` with `title`, `subject_id`, `description`, `mode`, `max_size` |
| See one group (Postman, logged in) | `GET http://localhost:3000/api/v1/groups/1` |
| Edit a group as its leader (Postman, logged in) | `PATCH http://localhost:3000/api/v1/groups/1` with only the fields that change |
| Run only the group service unit tests | `npm run test -- groups.service` |
| Run only the group DTO unit tests | `npm run test -- groups-dto` |
| Search groups (Postman, logged in) | `GET http://localhost:3000/api/v1/groups` |
| Search one subject, nearest exam first (Postman, logged in) | `GET http://localhost:3000/api/v1/groups?subject_id=2&sort=exam_soonest` |
| See the second page of 5 (Postman, logged in) | `GET http://localhost:3000/api/v1/groups?page=2&limit=5` |
| Run only the join request unit tests | `npm run test -- join-requests` |
| Run only the retry helper tests | `npm run test -- run-serializable` |
| Run only the notification tests | `npm run test -- notifications` |
| Run only the join request e2e tests | `npm run test:e2e -- join-requests` |
| Send a join request (Postman, logged in) | `POST http://localhost:3000/api/v1/groups/26/join-requests` with an optional `message` |
| See a group's pending requests as its leader (Postman) | `GET http://localhost:3000/api/v1/groups/26/join-requests` |
| See my own join requests (Postman) | `GET http://localhost:3000/api/v1/users/me/join-requests` |
| Approve, reject, or cancel a request (Postman) | `POST http://localhost:3000/api/v1/join-requests/40/approve`, `.../reject` with a `reason`, or `.../cancel` |
| Run only the member e2e tests | `npm run test:e2e -- group-members` |
| See a group's members (Postman, as a member) | `GET http://localhost:3000/api/v1/groups/26/members` |
| Leave a group (Postman) | `POST http://localhost:3000/api/v1/groups/26/leave` |
| Remove a member as the leader (Postman) | `DELETE http://localhost:3000/api/v1/groups/26/members/7` |
| Hand over leadership (Postman) | `POST http://localhost:3000/api/v1/groups/26/handover` with `{ "new_leader_id": 7 }` |
| Run only the session unit tests | `npm run test -- sessions` |
| Run only the session e2e tests | `npm run test:e2e -- sessions` |
| Plan a session as the leader (Postman) | `POST http://localhost:3000/api/v1/groups/26/sessions` with `title`, `scheduled_at` (with a zone), `duration_minutes`, `mode`, and a `meeting_link` or `location` |
| See a group's upcoming or past sessions (Postman, as a member) | `GET http://localhost:3000/api/v1/groups/26/sessions` or `...?when=past` |
| See one session with who is attending (Postman) | `GET http://localhost:3000/api/v1/sessions/40` |
| Edit, cancel, or complete a session as the leader (Postman) | `PATCH http://localhost:3000/api/v1/sessions/40`, `POST .../cancel` with an optional `cancel_reason`, or `POST .../complete` |
| Press or take back "I will attend" (Postman) | `POST` or `DELETE http://localhost:3000/api/v1/sessions/40/attend` |
| Mark who came as the leader (Postman) | `PUT http://localhost:3000/api/v1/sessions/40/attendance` with `{ "records": [{ "user_id": 3, "attended": true }] }` |
| See my upcoming sessions (Postman) | `GET http://localhost:3000/api/v1/users/me/sessions/upcoming` |
| See my own groups (Postman) | `GET http://localhost:3000/api/v1/users/me/groups` |
| Run only the my groups e2e tests | `npm run test:e2e -- my-groups` |
| Run only the post unit tests | `npm run test -- posts` |
| Run only the post e2e tests | `npm run test:e2e -- posts` |
| Write a post (Postman, as a member) | `POST http://localhost:3000/api/v1/groups/26/posts` with `body` and an optional `title` |
| See a group's posts (Postman, as a member) | `GET http://localhost:3000/api/v1/groups/26/posts` |
| Edit, delete, pin, or unpin a post (Postman) | `PATCH` or `DELETE http://localhost:3000/api/v1/posts/7`, `POST` or `DELETE .../pin` |
| Let members post, as the leader (Postman) | `PATCH http://localhost:3000/api/v1/groups/26` with `{ "members_can_post": true }` |
| Run only the notification e2e tests | `npm run test:e2e -- notifications` |
| See my bell list (Postman) | `GET http://localhost:3000/api/v1/users/me/notifications` or `...?unread=true` |
| See my unread count (Postman) | `GET http://localhost:3000/api/v1/users/me/notifications/unread-count` |
| Run only the time zone e2e tests | `npm run test:e2e -- time-zone` |
| Mark one or all as read (Postman) | `POST http://localhost:3000/api/v1/notifications/31/read` or `POST http://localhost:3000/api/v1/users/me/notifications/read-all` |
| Run only the chat unit tests | `npm run test -- chat` |
| Run only the chat e2e tests | `npm run test:e2e -- chat` |
| Open a live chat connection (Postman, Socket.IO, client v4) | `http://localhost:3000/chat` with the headers `Origin: http://localhost:3001` and `Cookie` |
| Join a group room (Postman, event with Ack) | `join_group` with `{ "group_id": 26 }` |
| Send a chat message (Postman, event with Ack) | `send_message` with `{ "group_id": 26, "body": "Hi" }` |
| Read the chat history (Postman) | `GET http://localhost:3000/api/v1/groups/26/messages?limit=30`, then `?before_id=<next_cursor>` |
| Delete a chat message (Postman, as the author or the leader) | `DELETE http://localhost:3000/api/v1/messages/9007` |
| Check which package brings in an audit finding | `npm explain cross-spawn` |
| Apply pending migrations to your own database | `npx prisma migrate deploy` |
| Upload a group file (Postman, as a member) | `POST http://localhost:3000/api/v1/groups/27/files`, form-data `file` |
| List or download group files | `GET /api/v1/groups/27/files`, `GET /api/v1/files/1/download` |
| Upload a profile or cover photo (Postman) | `PUT http://localhost:3000/api/v1/users/me/avatar` or `/cover`, form-data `file` |
| Run only the file and photo e2e tests | `npm run test:e2e -- group-files profile-photos` |
| Close, archive, or reopen a group (Postman, as the leader) | `POST http://localhost:3000/api/v1/groups/26/close`, `/archive`, or `/reopen`, no body |
| Run only the group status e2e tests | `npm run test:e2e -- group-status` |

## Rules to Never Forget

- `.env` files are never committed. The root `.gitignore` must block them before they are created.
- `.gitignore` is committed because it protects the whole monorepo.
- Do not create a nested `.git` inside `backend/`. Use `--skip-git` when scaffolding the backend.
- Use `npm run start:dev`, not `npm run dev`.
- Run `cd backend` before backend scripts.
- Keep the TypeScript values `"module": "commonjs"` and `"moduleResolution": "bundler"`.
- Port `3000` will collide when the Next.js frontend is added unless one application moves, likely to port `3001`.
- Keep `prisma`, `@prisma/client`, and `@prisma/adapter-pg` on the exact same version (`7.10.1`, no `^`). Never run `npm install prisma@latest`.
- After every `git pull`: run `npm ci` if `package.json` or `package-lock.json` changed, run `npx prisma generate` if `schema.prisma` changed, and run `npx prisma migrate dev` if new migration folders arrived.
- Never edit a migration that was already applied or pushed. Create a new migration.
- Never commit the generated client (`backend/src/generated/`).
- Only `PrismaModule` creates the database connection. Other modules inject `PrismaService`. Never create another `PrismaClient`.
- Never print or log `DATABASE_URL`. It contains the database password.
- Never run `npm audit fix --force`. It can upgrade packages across major versions and break NestJS or Prisma.
- Keep the config file name `prisma.config.ts`. Do not rename it.
- Commit `package.json` and `package-lock.json` together.
- Every route starts with `/api/v1`. The prefix is set only in `configureApp()` in `src/app.setup.ts`.
- Reply shapes follow `studycircle_api_shape_v6.md`. If a rule must change, change that file first and give it a new version number.
- Controllers take the whole body or query as one DTO object. Never pick one key by name.
- Never send a raw Prisma object. Use a response shape that lists only the safe fields.
- Keep the pipe order in `configureApp()`: the snake-to-camel pipe first, then the validation pipe.
- Import fixed words from `src/common/constants`. Never type them by hand.
- Never put real error text in an error reply. The details go to the server log only.
- Keep folder names lowercase. Windows ignores letter case, but TypeScript and Linux do not. If a folder name must change only in case, rename it through a temporary name, then fix Git with `git rm -r --cached` and `git add`.
- The seed deletes every row. It only runs against a local development database, and it refuses `NODE_ENV=production`. Never weaken or remove these guards.
- Never put a real person's data in the seed. All seed data is fake. Use the reserved `.test` email ending and `example.com` links.
- The seed has its own Prisma client in `prisma/seed/client.ts`. This is the only allowed exception to the single-connection rule. App code must never create another `PrismaClient`.
- Never put the real admin password in code or in `.env.example`. It lives only in `backend/.env` as `SEED_ADMIN_PASSWORD`.
- When the schema or the fixed values change, update the seed files in the same pull request, then run `npm run seed` and `npx tsc --noEmit`.
- When the group plan in `seed-groups.ts` changes, change `EXPECTED_GROUPS` in `verify.ts` too.
- Prisma 7 does not run the seed after `migrate dev` or `migrate reset`. Run `npm run seed` yourself.
- E2E tests use only `studycircle_test`, through `TEST_DATABASE_URL`. Never point it at the development database.
- The name of the test database must end with `_test`. Never weaken or remove the guard in `test/support/guard.ts`.
- The test database is built with `prisma migrate deploy` from the committed migrations. Never use `db push` for it, because it skips the two partial indexes.
- E2E test files run one at a time (`maxWorkers: 1`), and every test starts with `cleanDatabase()`.
- Never run the seed on the test database. Each test creates only the rows it needs.
- The test helpers have their own Prisma client in `test/support/clean-database.ts`. With the seed client, this is the second and last exception to the single-connection rule. App code must never create another `PrismaClient`.
- Never print `DATABASE_URL` or `TEST_DATABASE_URL`. Both contain the database password. Print only the database name.
- After pulling a new migration, run `npm run test:e2e`. The global setup applies it to the test database.
- Run `npx tsc --noEmit` from `backend/`. Outside that folder, npx offers to download a different package called `tsc`. Never type `y` for it.
- Never run `npm audit fix --force`, and never accept the "fixes" `jest@25.1.0` or an older `@nestjs/mau`. They are downgrades. Use the plain `npm audit fix` and read the `package.json` diff before every commit.
- Remove a package that the project does not use instead of trying to fix it. Do not add `@nestjs/mau` back unless the team decides to deploy with Mau. Its own instructions install it globally.
- Run `npm audit --omit=dev` before submission. It must say `found 0 vulnerabilities`. Explain every finding that remains in the README under "Known issues".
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
- WebSocket chat needs its own login check on connect and on every message. The HTTP guards do not cover it. The gateway handles its events with `socket.on()`, never with `@SubscribeMessage()`, so the HTTP guards, pipes, interceptor, and filter never run on chat.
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
- A group's leader always comes from the login cookie on create, and from `groups.leader_id` in the database on edit. Never accept a leader id in the body.
- The group row and the leader's `group_members` row are created in one transaction. Never create one without the other.
- Every change to a group's size runs in a Serializable transaction that counts the active members first.
- A removed group, a deleted group, and an archived group for a non-member all give the same `404` as an unknown id.
- Dates with no time (like `exam_date`) are received and sent as `YYYY-MM-DD` text, so no time zone can move the day.
- Keep `npm run lint` at 0 warnings and 0 errors. Fix a new warning in the same commit that causes it.
- Every list route's query DTO extends `PaginationQueryDto`. Never add a number rule to `page` or `limit`. The paging helper fixes a bad value.
- Values in the address are always text. A number filter needs a `@Transform()` that turns plain digits into a number before `@IsInt()` runs. Never turn on automatic number conversion in the global validation pipe, because that would also let `"5"` through in JSON bodies.
- An empty filter value (`?mode=`) means "no filter", never an error.
- The search shows only `active`, not deleted groups whose exam has not passed. The past-exam rule lives inside the query, never in a timed job.
- Every sort ends with the `id` as a tie-break, so pages never repeat or skip a row.
- A search with no match gives `200` with an empty list. Never answer it with `404`.
- Never read linked fields (relations or `_count`) inside a transaction with Prisma 7 and `@prisma/adapter-pg`. Read them outside, like `getGroup()` and `searchGroups()`.
- Every database change that must keep a count or size rule runs through `runSerializable` (`src/common/database/run-serializable.ts`). Never write another retry loop. Never retry an error that is not `P2034`.
- Prisma has no built-in row lock, so a count-then-add rule uses the Serializable level with retry, not raw SQL.
- Never check "is there already a pending request?" in code before the insert. The partial unique index is the check. Catch `P2002` and give the exact message.
- Save a notification inside the same transaction as the action it reports: pass the transaction (`tx`) to `NotificationsService.create`. A failed action then leaves no notification behind.
- The notification payload has only the four known keys. Build it key by key. Never pass an object from a request.
- Only a `pending` join request can change. Approved, rejected, and cancelled are final. A new request is a new row.
- A person who rejoins reuses their old `group_members` row (`upsert`), with `joined_at` set to now. Never create a second row for the same person and group.
- Approve and reject answer a stranger with the request's `404`. A member who is not the leader gets `403`. The leader check runs before the "already answered" check.
- A student's join request reply never holds `reviewed_by`. The leader's list never holds an email. A suspended or deleted student is hidden from the leader's list.
- Read a finished request after its transaction ends, not inside it, so the `pg` driver never warns about parallel queries on one connection.
- In tests, sort numbers with a compare function.
- Part 14 routes: sending gives `201`, the action routes (approve, reject, cancel) give `200`, and sending is limited to 10 per minute.
- Every leadership change goes through `LeadershipService` and `runSerializable`, and locks the group row first. Never change `groups.leader_id` or a `leader` role anywhere else.
- Two raw queries are allowed in a feature, because Prisma has no option for them: the row lock in `leadership.service.ts`, and the page query of the session lists in `sessions.service.ts`, which needs the end time (start plus length). Use `$queryRaw` with backticks and `Prisma.sql` pieces, never `$queryRawUnsafe` with a value from a request, and cast a fixed word to its enum type (`::"GroupMemberStatus"`).
- The old leader always steps down to `member` before the new leader gets the `leader` role, in the same transaction as the `groups.leader_id` change.
- The auto-promote picks the oldest `joined_at`, then the lowest member id, and skips suspended and deleted accounts.
- Catch `P2002` from the one-leader index and give `LEADER_CONFLICT_MESSAGE`. Never drop or weaken the index.
- A member who leaves or is removed keeps their row as history. Never delete a `group_members` row.
- Every member-only check reads `status = active` on each request, so a removed member loses access at once. Never cache membership.
- Every session and post route checks the active membership on each request, so a removed member loses access to sessions and posts at once. A non-member always gets the same `404` as an unknown id.
- A time with a clock (like `scheduled_at`) must carry a time zone. Never accept a time with no zone, because the server clock is UTC.
- A meeting link must be an `https://` address. Never accept another protocol.
- Only a `scheduled` session can change. Completed and cancelled are final. Cancel is the "delete" of a session: never remove a session row.
- Counts and lists of people on a session include only current active members with an active account. Never delete a member's attendance rows when they leave.
- The current leader manages every session and post of the group. `created_by` and `author_id` decide nothing about rights, except that only the author edits a post.
- A notification for a whole group goes through `NotificationsService.createMany()` inside the action's transaction. The person who acted is never told.
- The bell routes take the user id only from `@CurrentUser()`. Another person's notification gives the same `404` as an unknown id.
- Mark a notification as read only with `read_at: null` in the filter, so the first read time is never overwritten.
- Every read of a post uses the shared `VISIBLE_AUTHOR` filter and `deleted_at` empty. Never write a second visibility rule.
- Deleting a post is a soft delete that also takes the pin off. Never hard delete a post.
- A pin count and the pin change run in one Serializable transaction. Never count pins outside the transaction that changes them.
- Member posts, edits, pins, and deletes send no notification. Only a leader post sends `leader_post_created`.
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
