# StudyCircle — Backend Setup: NestJS 9, Account Security

**What this file is for:** password reset, password change, email change, and "remember me".

**Last change (29 December 2026):** added the link check routes and the same password rule (Step 138). The frontend pages are now built. Before that (29 December 2026), new file.

**Related files:** `studycircle_api_shape.md` (reply rules), `studycircle_database_schema_mvp.md` (tables), `nestjs_setup_8_contact_mail.md` (the mail setup).

**What problem this solves:** a student who forgot a password, or changed an email address, can get back to their study groups without help from an admin.

## The Steps in This File

| Step | What it builds |
|---|---|
| 131 | The decisions |
| 132 | The database and the mail |
| 133 | The routes, the files, and the tests |
| 135 | Remember me |
| 138 | Link checks and the same password rule |

Step 134 (the messages inbox) is in `nestjs_setup_4_chat_files.md`.

## Step 131 — The Decisions

| Decision | Why |
|---|---|
| A link works once, for 30 minutes | A short life limits the harm of a stolen email. |
| Only a hash of the link token is saved | A stolen database cannot be used to open a link. |
| Forgot password always gives the same answer | Nobody can find out which emails have accounts. |
| The new email must be confirmed from the new address | A typing mistake cannot lock the person out. |
| The old address gets a notice | The real owner learns about a change that was not theirs. |
| A password change keeps this device logged in | The person does not have to log in again. Other devices are logged out. |
| A password reset and an email change end every login | The account may have been in other hands. |

## Step 132 — The Database and the Mail

Two new tables, `password_reset_tokens` and `email_change_tokens`, come from the migration `20261229090000_account_recovery_tokens`.

Backend terminal:

```powershell
npx prisma migrate dev
```

```powershell
npx prisma generate
```

No new package and no new `.env` line. The mails use the Gmail setup of `nestjs_setup_8_contact_mail.md`, through `MailService.sendTo()`. The links start with `FRONTEND_URL`:

| Link | Frontend page |
|---|---|
| `FRONTEND_URL/reset-password?token=...` | Built (`nextjs_setup_6_account_messages.md`) |
| `FRONTEND_URL/confirm-email-change?token=...` | Built (`nextjs_setup_6_account_messages.md`) |

## Step 133 — Routes, Files, and Tests

| Route | Who | Limit (10 minutes) |
|---|---|---|
| `POST /api/v1/auth/forgot-password` | Anyone | 3 |
| `POST /api/v1/auth/reset-password` | Anyone with a link | 5 |
| `POST /api/v1/auth/change-password` | Logged in | 5 |
| `POST /api/v1/auth/change-email` | Logged in | 3 |
| `POST /api/v1/auth/confirm-email-change` | Anyone with a link | 5 |

Bodies, messages, and replies are in `studycircle_api_shape.md` (Section 8, rule 17).

| File (in `backend/src/`) | Job |
|---|---|
| `auth/account.module.ts` | Puts the parts together |
| `auth/account.controller.ts` | The five routes |
| `auth/password-reset.service.ts` | Forgot and reset |
| `auth/account-security.service.ts` | Password change and email change |
| `auth/one-time-token.ts` | Makes and hashes a link token |
| `auth/account-mails.ts` | The text of the mails |
| `auth/dto/` | The input shapes |

Changed: `app.module.ts`, `auth/auth.constants.ts`, `auth/auth.service.ts`, `users/users.service.ts`, `mail/mail.service.ts`, `prisma/schema.prisma`.

Safety rules:

1. New passwords use `PASSWORD_STRENGTH_REGEX` and `PASSWORD_ALLOWED_CHARACTERS_REGEX`, the same as register.
2. The reset mail is sent after the reply, so the reply time does not show whether the account exists.
3. An access token on another device can still work for up to 15 minutes.
4. Never put a link token in a log, a document, or an image.

Tests: unit tests next to the services, and `test/account.e2e-spec.ts` (18 tests). The e2e tests use a fake sender, so no real mail leaves. Check real delivery once with an account that has a real email address.

After this step 776 unit tests and 312 e2e tests passed, and lint and build passed. Postman tests 239 to 254 cover the routes by hand.

## Step 135 — Remember Me

**What problem this solves:** on a shared computer, the next person cannot open the last student's groups. On an own computer, the student stays logged in.

| Box | Cookies | Refresh token |
|---|---|---|
| Ticked (`remember_me: true`) | Stay after the browser closes | 7 days, renewed on each refresh |
| Not ticked, or not sent | End when the browser closes | 1 day, renewed on each refresh |

The choice is saved in `refresh_tokens.remember_me` (migration `20261229110000_remember_me`), so a refresh and a password change keep it. Logins that existed before the migration stay remembered. Some browsers bring closed tabs and their cookies back after a restart, so the server limit of 1 day is the second guard.

Backend terminal:

```powershell
npx prisma migrate dev
```

```powershell
npx prisma generate
```

Changed (in `backend/src/auth/`): `dto/login.dto.ts`, `auth.constants.ts`, `token.service.ts`, `auth-cookies.ts`, `auth.service.ts`, `auth.controller.ts`, `account-security.service.ts`, `account.controller.ts`. New test: `test/remember-me.e2e-spec.ts` (5 tests).

The frontend login page has the checkbox, unticked at first.

After this step 783 unit tests and 324 e2e tests passed, and lint and build passed. Postman tests 255 to 257 cover it by hand.

## Step 138 — Link Checks and the Same Password Rule

**What problem this solves:** a person with a dead link sees that at once, not after typing a new password.

| Route (public) | Limit (10 minutes) | Result |
|---|---|---|
| `POST /api/v1/auth/reset-password/check` | 20 | `200` when the link works, else `400` |
| `POST /api/v1/auth/confirm-email-change/check` | 20 | The same, for an email change link |

Both take `token` and only read, so the link stays usable.

A reset with the current password is refused with `400` `The new password must be different from the current one`, and the link stays usable.

Changed (in `backend/src/auth/`): `account.controller.ts`, `password-reset.service.ts`, `account-security.service.ts`, `auth.constants.ts`.

## Troubleshooting

| Problem | What to check |
|---|---|
| TypeScript says `rememberMe` or a new table is unknown | Stop the server, run `npx prisma generate`, start again |
| No reset mail arrives | The mail lines in `backend/.env`, the backend terminal, Spam, and that the account is active |
| `429` while testing | Wait 10 minutes or restart the backend |
| The link says it is not valid | It is older than 30 minutes, already used, or a newer link replaced it |

## Change Log

| Date | Change |
|---|---|
| 29 December 2026 | New file. |
| 29 December 2026 | Added Step 138, and marked the frontend pages as built. |
