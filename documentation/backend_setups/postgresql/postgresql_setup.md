# StudyCircle — Backend Setup: PostgreSQL Databases

**What this file is for:** creating the PostgreSQL databases and the database user (development, shadow, and test).

**Last change (26 December 2026):** this file was split out of the old single backend setup file, `nestjs_setup_v11.md`. No setup step, command, warning, or rule was rewritten. Commit notes were removed.

## The Backend Setup Files

| File | Steps |
|---|---|
| `postgresql_setup.md` (this file) | 8, 28 |
| `prisma_setup.md` | 9 to 13, 15 |
| `nestjs_setup_1_foundation.md` | 1 to 7, 14, 16 to 27, 29 to 34 |
| `nestjs_setup_2_accounts.md` | 35 to 58 |
| `nestjs_setup_3_groups.md` | 59 to 85 |
| `nestjs_setup_4_chat_files.md` | 86 to 101 |

A Step or Part named in the text may be in another file. Use the table above. The words "the rules at the end" mean the "Rules to Never Forget" lists at the end of these files (the Prisma version rule is in `prisma_setup.md`). The words "the tree above" or "the trees above" can mean a folder tree in an earlier file, starting with `nestjs_setup_1_foundation.md`. The tool versions are under "Prerequisites" in `nestjs_setup_1_foundation.md`.

## What Is in This File

- Step 8 — Create PostgreSQL, the Databases, and the User
- Step 28 — Create the Test Database
- Troubleshooting
- Quick Cheat Sheet
- Rules to Never Forget

---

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

> Steps 9 to 27 are in `prisma_setup.md` and `nestjs_setup_1_foundation.md`.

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

## Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| `permission denied for schema public` | The app user cannot create tables in the `public` schema (newer PostgreSQL versions). | Connect to the database as `postgres` and run `GRANT ALL ON SCHEMA public TO studycircle_user;`. Do this in both `studycircle` and `studycircle_shadow`. |
| Prisma error about the shadow database | `SHADOW_DATABASE_URL` is missing or wrong, or the shadow database does not exist or has no permissions. | Create `studycircle_shadow`, grant the permissions from Step 8, and check `SHADOW_DATABASE_URL` in `.env`. |
| `P1001: Can't reach database server` | PostgreSQL is not running, or the port, user, or password in `DATABASE_URL` is wrong. | Start PostgreSQL and check `backend/.env`. Never paste the real URL into chat or Git. |
| `permission denied for schema public` when the e2e tests start | The schema permission was not given inside `studycircle_test`. | Connect to `studycircle_test` as `postgres` and run `GRANT ALL ON SCHEMA public TO studycircle_user;`. |

## Quick Cheat Sheet

| Purpose | Command or action |
|---|---|
| Check both partial indexes in the test database (DBeaver, connected to `studycircle_test`) | `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE '%one_%';` |

## Rules to Never Forget

- Never print or log `DATABASE_URL`. It contains the database password.
