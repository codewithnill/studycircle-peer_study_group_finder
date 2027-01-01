# StudyCircle — Backend Setup: Prisma

**What this file is for:** installing Prisma, making the environment files, writing the schema, running migrations, and checking the database.

**Last change (1 January 2027):** added Step 140 (which seed to run). Before that (29 December 2026): added the three migrations of password reset, the inbox, and "remember me" (Step 13), and the new table and migration counts (Step 15). Before that (29 December 2026), added the `join_questions` migration and its two tables (Step 13), and the new table and migration counts (Step 15). Before that (26 December 2026):** the link to the schema file now uses its new name, `studycircle_database_schema_mvp.md`. Before that, this file was split out of the old single backend setup file, `nestjs_setup_v11.md`. No setup step, command, warning, or rule was rewritten. Commit notes were removed.

## The Backend Setup Files

| File | Steps |
|---|---|
| `postgresql_setup.md` | 8, 28 |
| `prisma_setup.md` (this file) | 9 to 13, 15, 140 |
| `nestjs_setup_1_foundation.md` | 1 to 7, 14, 16 to 27, 29 to 34, 141 |
| `nestjs_setup_2_accounts.md` | 35 to 58 |
| `nestjs_setup_3_groups.md` | 59 to 85, 142 |
| `nestjs_setup_4_chat_files.md` | 86 to 101, 134 |
| `nestjs_setup_5_admin.md` | 102 to 122, 126 |
| `nestjs_setup_6_reviews.md` | 123 to 125 |
| `nestjs_setup_7_join_questions.md` | 127 to 130 |
| `nestjs_setup_9_account_security.md` | 131 to 133, 135 |

A Step or Part named in the text may be in another file. Use the table above. The words "the rules at the end" mean the "Rules to Never Forget" lists at the end of these files (the Prisma version rule is in `prisma_setup.md`). The words "the tree above" or "the trees above" can mean a folder tree in an earlier file, starting with `nestjs_setup_1_foundation.md`. The tool versions are under "Prerequisites" in `nestjs_setup_1_foundation.md`.

## What Is in This File

- Part 2 — Database and Prisma Setup (ADDED)
- Step 9 — Install the Prisma and Database Packages
- Step 10 — Create the Environment Files
- Step 11 — Create the Prisma Config File
- Step 12 — Write the Schema File
- Step 13 — Create the Migrations
- Step 15 — Verify the Database
- Final Folder Structure (After Prisma Setup) (ADDED)
- Troubleshooting
- Quick Cheat Sheet
- Rules to Never Forget

---

# Part 2 — Database and Prisma Setup (ADDED)

**What problem this solves:** four students must build pieces that fit together. One shared database design, with rules enforced by the database itself, stops the pieces from breaking each other. It also supports the core promise of the project: students can find and manage study groups safely.

The schema itself (every table and column) is described in `studycircle_database_schema_mvp.md`. The exact enum words are in `studycircle_fixed_values.md`. This part only explains how the database and Prisma are set up.

> Step 8 comes before this step. It is in `postgresql_setup.md`.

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

There are seven migrations:

| Migration | What it does |
|---|---|
| `20261106174645_init` | Creates all 17 tables, the enums, the foreign keys, the unique rules, and the normal indexes. It also holds **two hand-written SQL indexes** (below). |
| `20261107061259_change_delete_rules` | Changes three foreign keys from `Cascade` to `Restrict` (`session_attendance.session_id`, `reviews.session_id`, `notifications.user_id`). |
| `..._add_profile_photo_columns` | Adds two optional columns to `users`: `avatar_path` and `cover_path`. |
| `20261228194806_join_questions` | Creates `group_join_questions` and `join_request_answers`, with their unique rules and `Restrict` foreign keys. See Step 128 in `nestjs_setup_7_join_questions.md`. |
| `20261229090000_account_recovery_tokens` | Creates `password_reset_tokens` and `email_change_tokens`. See Step 132 in `nestjs_setup_9_account_security.md`. |
| `20261229100000_inbox_last_read` | Adds `group_members.last_read_message_id`, and counts the old messages as read. See Step 134 in `nestjs_setup_4_chat_files.md`. |
| `20261229110000_remember_me` | Adds `refresh_tokens.remember_me`, and keeps the old logins remembered. See Step 135 in `nestjs_setup_9_account_security.md`. |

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

> Step 14 comes before this step. It is in `nestjs_setup_1_foundation.md`.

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

The count should be `22` (21 tables plus Prisma's `_prisma_migrations` table).

```sql
SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE '%one_%';
```

This should list the two partial indexes.

```sql
SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY started_at;
```

This should list seven migrations, all with a `finished_at` date.

- `git status` does not show `.env`, `node_modules/`, `dist/`, or anything in `src/generated/`.

---

## Step 140 — Which Seed to Run

**What problem this solves:** anyone who clones the project can fill an empty database and try finding and joining a study group.

There are two seeds. Run both from the `backend/` folder.

| Command | Files | In Git | What it does |
|---|---|---|---|
| `npm run seed:small` | `prisma/seed-small.ts` | Yes | Adds 3 levels, 4 subjects, 1 admin, 2 students, and 1 demo group with a session and 2 posts. **It never deletes anything.** Running it again adds nothing twice |
| `npm run seed` | `prisma/seed.ts` and `prisma/seed/` | No | **Deletes every row**, then fills the database with the large demo data. A fresh clone does not have these files |

**The small seed on a fresh clone:**

1. Run `npm ci`.
2. Create `backend/.env` (Step 10).
3. Add these lines to `backend/.env`, with your own values. Each password needs 8 characters or more.

```env
SEED_ADMIN_1_NAME="..."
SEED_ADMIN_1_EMAIL="..."
SEED_ADMIN_1_PASSWORD="..."
SEED_STUDENT_1_NAME="..."
SEED_STUDENT_1_EMAIL="..."
SEED_STUDENT_1_PASSWORD="..."
SEED_STUDENT_2_NAME="..."
SEED_STUDENT_2_EMAIL="..."
SEED_STUDENT_2_PASSWORD="..."
```

4. Run `npx prisma migrate deploy`, then `npx prisma generate`.
5. Run `npm run seed:small`.

The first student leads the demo group and the second one is a member. An account that already exists is left as it is, so its password does not change.

Safety: the small seed refuses to run when `NODE_ENV` is `production`, or when the database is not on this computer. Never commit `.env`.

---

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

## Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| `DATABASE_URL is missing` when the app starts | `.env` does not exist, is in the wrong folder, or the variable name is misspelled. | Copy `.env.example` to `backend/.env` and fill in the real values. |
| `Cannot find module '../generated/prisma/client'` | The generated client does not exist yet. It is not committed. | Run `npx prisma generate` from `backend/`. |
| `Prisma Client` types look old after a pull | `schema.prisma` changed, but the client was not regenerated. | Run `npx prisma generate`. |
| `prisma migrate` or `prisma generate` command not found, or a Prisma 8 message appears | Prisma 8 was installed by accident (for example with `prisma@latest`). | Install the exact version: `npm install --save-exact --save-dev prisma@7.10.1`. |
| npm says install scripts were blocked | npm 12 blocks install scripts by default. | Run `npm install-scripts approve @parcel/watcher prisma @prisma/engines`. Approve only packages you trust. |
| `Error 23505` (duplicate key) on a test insert | A database rule refused a duplicate (for example a second active leader). | This is the rule working. Fix the test data, not the index. |
| Prisma prints an "Update available 7.10.1 -> 8.0.0" box | A newer Prisma pre-release exists. | Ignore it. Never run `npm i --save-dev prisma@latest`. See the rules at the end. |

## Quick Cheat Sheet

| Purpose | Command or action |
|---|---|
| Check the schema file | `npx prisma validate` |
| Tidy the schema file | `npx prisma format` |
| Generate the Prisma client | `npx prisma generate` |
| Create and apply a migration | `npx prisma migrate dev --name short_name_here` |
| Apply teammates' migrations | `npx prisma migrate dev` |
| Check migration status | `npx prisma migrate status` |
| Open the database viewer | `npx prisma studio` |
| Apply pending migrations to your own database | `npx prisma migrate deploy` |

## Rules to Never Forget

- Keep `prisma`, `@prisma/client`, and `@prisma/adapter-pg` on the exact same version (`7.10.1`, no `^`). Never run `npm install prisma@latest`.
- After every `git pull`: run `npm ci` if `package.json` or `package-lock.json` changed, run `npx prisma generate` if `schema.prisma` changed, and run `npx prisma migrate dev` if new migration folders arrived.
- Never edit a migration that was already applied or pushed. Create a new migration.
- Never commit the generated client (`backend/src/generated/`).
- Only `PrismaModule` creates the database connection. Other modules inject `PrismaService`. Never create another `PrismaClient`.
- Keep the config file name `prisma.config.ts`. Do not rename it.
