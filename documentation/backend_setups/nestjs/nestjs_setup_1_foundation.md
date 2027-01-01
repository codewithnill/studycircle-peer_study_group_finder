# StudyCircle — Backend Setup: NestJS 1, Foundation

**What this file is for:** starting the backend: the project, the database connection in NestJS, the shared API layer, the seed script, the tests, and the dependency audit. It also holds the tool versions and the old change log.

**Last change (1 January 2027):** the table of setup files now lists `nestjs_setup_10_production_readiness.md`. Before that (1 January 2027): added Step 141 (reply headers, the small seed, and the package warnings). Before that (29 December 2026): the table of setup files now lists `nestjs_setup_9_account_security.md` and Step 134. Before that (29 December 2026), the table of setup files now lists Step 126 of the admin file. Before that (28 December 2026), the table of setup files now lists the admin file up to Step 122 and the new `nestjs_setup_6_reviews.md`. Before that (26 December 2026), the link to the schema file now uses its new name, `studycircle_database_schema_mvp.md`. Before that, the links to the API shape file were changed to `studycircle_api_shape.md`. Before that, this file was split out of the old single backend setup file, `nestjs_setup_v11.md`. No setup step, command, warning, or rule was rewritten. Commit notes were removed.

## The Backend Setup Files

| File | Steps |
|---|---|
| `postgresql_setup.md` | 8, 28 |
| `prisma_setup.md` | 9 to 13, 15, 140 |
| `nestjs_setup_1_foundation.md` (this file) | 1 to 7, 14, 16 to 27, 29 to 34, 141 |
| `nestjs_setup_2_accounts.md` | 35 to 58 |
| `nestjs_setup_3_groups.md` | 59 to 85, 142 |
| `nestjs_setup_4_chat_files.md` | 86 to 101, 134 |
| `nestjs_setup_5_admin.md` | 102 to 122, 126 |
| `nestjs_setup_6_reviews.md` | 123 to 125 |
| `nestjs_setup_9_account_security.md` | 131 to 133, 135 |
| `nestjs_setup_10_production_readiness.md` | 145 to 148 |

A Step or Part named in the text may be in another file. Use the table above. The words "the rules at the end" mean the "Rules to Never Forget" lists at the end of these files (the Prisma version rule is in `prisma_setup.md`). The words "the tree above" or "the trees above" can mean a folder tree in an earlier file, starting with `nestjs_setup_1_foundation.md`.

## What Is in This File

- What Changed in This Version
- What This Setup Produces
- Prerequisites
- Step 1 — Create the Repository Folder Structure
- Step 2 — Add the Root .gitignore
- Step 3 — Install the NestJS CLI Globally
- Step 4 — Create the NestJS Backend Project
- Step 5 — Configure TypeScript for Nest 12
- Step 6 — Run the Development Server
- Step 7 — Verify the Setup
- Step 14 — Connect NestJS to the Database
- Part 3 — Shared API Layer and Feature Modules (ADDED)
- Step 16 — Install the Validation Packages
- Step 17 — Add the Fixed-Value Constants
- Step 18 — Add the Shared API Helpers
- Step 19 — Create the Six Empty Feature Modules
- Step 20 — Wire the Helpers in main.ts
- Step 21 — Verify the Shared API Layer
- Part 4 — Seed Script (ADDED)
- Step 22 — Install the Seed Packages
- Step 23 — Add the Seed Command and the Admin Password Variable
- Step 24 — Add the Safety Guards and the Seed Connection
- Step 25 — Add the Database Wipe
- Step 26 — Add the Data Files
- Step 27 — Run and Verify the Seed
- Part 5 — Test Database (ADDED)
- Step 29 — Add the Test Database Link
- Step 30 — Add the Test Environment Helper and the Safety Guard
- Step 31 — Add the Global Setup
- Step 32 — Add the Test Client and the Table Cleaner
- Step 33 — Wire Jest, Add the Database Check Test, and Verify
- Part 6 — Dependency Audit Review (ADDED)
- Step 34 — Review and Reduce the Dependency Audit
- Final Folder Structure (Just After NestJS Setup)
- Final Folder Structure (After Shared API Layer) (ADDED)
- Final Folder Structure (After Seed Script) (ADDED)
- Final Folder Structure (After Test Database) (ADDED)
- Final Folder Structure (After Dependency Audit Review) (ADDED)
- Troubleshooting
- Quick Cheat Sheet
- Rules to Never Forget

---

> The change log below comes from the old single file. In it, "this file" means that old file.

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

The backend data layer is PostgreSQL with Prisma ORM. Jest is included for tests. Unit tests need no database. E2E tests use a separate test database called `studycircle_test`. Every reply follows the API shape rules in `studycircle_api_shape.md`. The four team areas are Auth & User Profiles; Groups & Search; Requests, Members & Chat; and Scheduling, Notes & Admin Panel.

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

> Steps 8 to 13 are in `postgresql_setup.md` (Step 8) and `prisma_setup.md` (Steps 9 to 13).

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

# Part 3 — Shared API Layer and Feature Modules (ADDED)

**What problem this solves:** four students write routes at the same time. Without shared rules, each route would reply in its own shape, and one route could leak a database detail in an error. The shared layer makes every reply follow `studycircle_api_shape.md`, so the frontend reads every reply the same way. It also creates the six feature folders, so each person works in a separate place.

> **Status (12 November 2026):** the code in this part is written and the Step 21 checks passed. The build has no errors, 38 unit tests pass (5 suites), the server starts with `Found 0 errors`, and the `/api/v1` reply and the 404 error shape were checked on the running server. One fix was needed: the folder `src/common/Pipes` had a capital letter and was renamed to `pipes` (see Troubleshooting). Most checks that needed a real route are now covered by the auth e2e tests (Part 8). The partial index check is still open (see the end of Step 21).

The rules for every reply are in `studycircle_api_shape.md`. If the code and that file disagree, that file wins.

**The shared API layer did not change `tsconfig.json`.** The values `"module": "commonjs"` and `"moduleResolution": "bundler"` stay as they are.

> Step 15 is in `prisma_setup.md`.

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

The fixed words (statuses, modes, roles) come from `studycircle_fixed_values.md`. The tables come from `studycircle_database_schema_mvp.md`. The seed uses the same words.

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

> Step 28 is in `postgresql_setup.md`.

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

## Step 141 — Reply Headers, the Small Seed, and Package Warnings

**What problem this solves:** private study group data is not left behind in a shared computer's browser.

**Two reply headers**, both set in `configureApp()` (`src/app.setup.ts`), so the real server and the e2e tests share them:

| Change | Why |
|---|---|
| `X-Powered-By` is turned off | It told strangers which server tool is used |
| `Cache-Control: private, no-store` on every API reply | The browser keeps no copy of private data, such as `GET /auth/me` |

**Check it:** open `http://localhost:3000/api/v1` and read the reply headers. The e2e tests in `test/app.e2e-spec.ts` and `test/auth.e2e-spec.ts` check both.

**The small seed:** `npm run seed:small` fills a fresh clone. Step 140 in `prisma_setup.md` says how to run each seed.

**Package warnings (checked on 1 January 2027):**

| Project | Result |
|---|---|
| `frontend` | `npm audit` shows 0 warnings |
| `backend` | 26 warnings: 19 moderate, 7 high, 0 critical. They are in the test and build tools or in Prisma's command tool. Some need a major version change |

- `cross-spawn` was updated with `npm update cross-spawn`.
- A full `npm audit fix` in `backend/` broke 64 unit test suites, so it was undone. Run `npm test` and `npm run test:e2e` after any package update. To go back, run `git restore package.json package-lock.json`, then `npm ci`.
- Never use `--force`.
- The Jest warning "A worker process has failed to exit gracefully" could not be reproduced, also with `--detectOpenHandles`. No code changed.

---

## Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| `nest` is not recognized | The global npm binary folder is not available in the PowerShell `PATH`, or the CLI was not installed globally. | Run `npm install -g @nestjs/cli@12.0.11`. If the command still is not recognized, add npm's global binary folder to `PATH`, restart the VS Code terminal, and run `nest --version`. |
| `TS5098` or `TS5107` mentions `moduleResolution` | `tsconfig.json` uses an incompatible module-resolution value for TypeScript 6 and `resolvePackageJsonExports`. | Set `"module": "commonjs"` and `"moduleResolution": "bundler"`. Keep `"resolvePackageJsonExports": true`. |
| `ENOENT` or files cannot be found | The command is being run from the wrong folder. | Use `cd backend` before backend scripts. Return to the repository root before root-level commands. |
| `EADDRINUSE` for port `3000` | Another process is already using the Nest or planned Next.js default port. | Stop the other process, or run the application on another port. When the frontend is added, use `3001` for Next.js if the backend remains on `3000`. |
| A second project appears inside `backend/` | Nest was run from inside `backend/`, or the project was created without the intended folder name. | Create the project from the repository root with `nest new backend --skip-git`. Remove the accidental nested project only after confirming that it contains no required work. |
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
| `Cannot find module '../../src/generated/prisma/client'` when the seed runs | The generated client does not exist yet. It is not committed. | Run `npx prisma generate` from `backend/`. |
| `test setup stopped: TEST_DATABASE_URL is missing` | The variable is not in `backend/.env`, or its name is misspelled. | Add it to `backend/.env`. See `backend/.env.example` and Step 29. |
| `test setup stopped: the database name "..." does not end with "_test"` | `TEST_DATABASE_URL` points to a database that is not a test database. | This is the guard working. Fix the link in `backend/.env`. Do not weaken the guard. |
| `test setup stopped: the test database must be on this computer (localhost)` | The host in `TEST_DATABASE_URL` is not `localhost`, `127.0.0.1`, or `[::1]`. | Check `backend/.env`. Tests wipe data, so they only run on a local database. |
| `test setup stopped: could not apply the migrations to the test database` | PostgreSQL is not running, `studycircle_test` does not exist, or the app user has no permission. | Read the output above that line. Check Step 28, including `GRANT ALL ON SCHEMA public` inside `studycircle_test`. |
| A test fails because a table or column is missing | A new migration arrived and the test database is behind. | Run `npm run test:e2e` again. The global setup applies pending migrations. |
| Tests pass alone but fail together, or one test sees data from another | Test files run at the same time on one database. | Keep `"maxWorkers": 1` in `jest-e2e.json`, and call `cleanDatabase()` in `beforeEach`. |
| Jest says it did not exit one second after the tests finished | A test left a database connection or an app open. | Call `prisma.$disconnect()` in `afterAll`, and `app.close()` after every `createTestApp()`. |
| The "both partial unique indexes" test fails | An index is missing from `studycircle_test`. A migration was edited, or the database was built another way. | Never edit an applied migration. Check `pg_indexes`. Rebuild the test database from the migrations. |
| `ExperimentalWarning: VM Modules is an experimental feature` | The test scripts run Node with `--experimental-vm-modules`. | Ignore it. It is only a warning. |
| `npx tsc --noEmit` asks "Need to install the following packages: tsc" | The command was run outside `backend/`, so npx cannot find the installed TypeScript and offers a different package named `tsc`. | Do not type `y`. Press `Ctrl+C`, run `cd backend`, then run the command again. |
| `git diff` stops with `(END)` at the bottom | Git shows long output in a pager. | Press `q` to leave it. Next time use `git --no-pager diff`. |
| `npm audit` still lists findings after `npm audit fix` | The remaining findings have no safe fix. npm suggests `--force`, which would install an old Jest. | Do not use `--force`. Check that the list holds only development tools (Part 6, Step 34), and keep the "Known issues" note in the README. |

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
| Stop the watch server | Press `Ctrl+C` |
| Check the running application | Open `http://localhost:3000/api/v1` (before Step 20: `http://localhost:3000/`) |
| Install the validation packages | `npm install class-validator class-transformer` |
| Fill the development database with fake data (wipes it first) | `npm run seed` |
| Same, through Prisma | `npx prisma db seed` |
| Check types without building (also covers the seed files) | `npx tsc --noEmit` |
| Check the runtime packages for vulnerabilities | `npm audit --omit=dev` |
| See the full vulnerability list | `npm audit` |
| Find out which package needs another package | `npm ls package_name_here` |
| Preview the safe audit fix (changes nothing) | `npm audit fix --dry-run` |
| Apply the safe audit fix (never add `--force`) | `npm audit fix` |
| Show the `package.json` changes without the pager | `git --no-pager diff package.json` |
| See which rule ignores a path | `git check-ignore -v path_here` |
| See whether Git tracks a path | `git ls-files path_here` |

## Rules to Never Forget

- `.env` files are never committed. The root `.gitignore` must block them before they are created.
- `.gitignore` is committed because it protects the whole monorepo.
- Do not create a nested `.git` inside `backend/`. Use `--skip-git` when scaffolding the backend.
- Use `npm run start:dev`, not `npm run dev`.
- Run `cd backend` before backend scripts.
- Keep the TypeScript values `"module": "commonjs"` and `"moduleResolution": "bundler"`.
- Port `3000` will collide when the Next.js frontend is added unless one application moves, likely to port `3001`.
- Never run `npm audit fix --force`. It can upgrade packages across major versions and break NestJS or Prisma.
- Commit `package.json` and `package-lock.json` together.
- Every route starts with `/api/v1`. The prefix is set only in `configureApp()` in `src/app.setup.ts`.
- Reply shapes follow `studycircle_api_shape.md`. If a rule must change, change that file first and update the "Last change" line at its top.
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
- Keep `npm run lint` at 0 warnings and 0 errors. Fix a new warning in the same commit that causes it.
