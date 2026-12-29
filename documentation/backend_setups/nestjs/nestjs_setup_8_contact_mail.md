# StudyCircle — Backend Setup: NestJS 8, Contact Mail

**What this file is for:** the two contact routes and how the backend sends email. The account mails (`nestjs_setup_9_account_security.md`) use the same setup.

**Last change (29 December 2026):** added that mail can also go to a user's address (`sendTo()`). Before that (29 December 2026), new file.

**Related files:** `studycircle_api_shape.md` (reply rules), `frontend_setups/nextjs/nextjs_setup_5_contact.md` (the contact card).

**What problem this solves:** a visitor or student who has trouble finding or managing a study group can reach the team.

## 1. Decisions

| Decision | Why |
|---|---|
| Nodemailer (a library that sends email) with Gmail | Free, simple, and enough for a small number of messages. |
| A Gmail app password (a second password only for one app) | The normal account password never goes into the project. |
| The email is sent from the team address to the team address | Gmail only sends as its own account. The writer's address goes in reply-to. |
| Two routes: one public, one for students | With one open route, an expired login could turn a student into a "visitor". With two, the server is sure who is writing. |
| No database table | The message lives in the team inbox. |
| 3 sends in 10 minutes for each address, counted per route | Protects the inbox and Gmail's sending limit. |

## 2. Install

Backend terminal:

```powershell
npm install nodemailer
```

Nodemailer brings its own TypeScript types.

## 3. The Gmail account

1. Make a Gmail account for the team (`team.studycircle.bd@gmail.com`).
2. Turn on 2-step verification at `https://myaccount.google.com/security`.
3. Make an app password at `https://myaccount.google.com/apppasswords`. Google shows it once.
4. Add these two lines to `backend/.env`, with the real values:

```text
MAIL_USER="your_team_address@example.com"
MAIL_APP_PASSWORD="change_me_app_password"
```

5. Restart the backend.

Spaces inside the app password are removed by the code. `.env.example` holds only the placeholders above. Never put the real values in code, docs, or Git.

If the two lines are missing, the server still starts. A send then gives `503`, and the terminal says that mail is not set up.

## 4. Files

| File (in `backend/`) | Job |
|---|---|
| `src/mail/mail.constants.ts` | Name of the mail sender object and the two time limits (10 and 15 seconds) |
| `src/mail/mail.module.ts` | Builds the Gmail connection (`smtp.gmail.com`, port 465, encrypted) |
| `src/mail/mail.service.ts` | `sendToTeam()` for the contact mails and `sendTo()` for a user's address. On a failure it logs only the error code |
| `src/contact/contact.controller.ts` | `POST /contact` and `POST /contact/me` |
| `src/contact/contact.service.ts` | Honeypot check, reads the student's name and email, builds the email |
| `src/contact/contact-text.ts` | Forces text into one line and escapes HTML |
| `src/contact/contact.constants.ts` | Length limits, field messages, rate limit |
| `src/contact/dto/` | The two input shapes |
| `src/contact/contact.module.ts` | Puts the parts together |

Changed: `src/app.module.ts`, `.env.example`, `test/support/test-env.ts`, `package.json`.

## 5. Routes

| Route | Who | Body |
|---|---|---|
| `POST /api/v1/contact` | Anyone | `name` (2 to 100), `email`, `subject` (3 to 150), `message` (1 to 1000) |
| `POST /api/v1/contact/me` | Student | `subject`, `message` |

Success is `200` with `{ "data": null }`. Errors: `400`, `401`, `403`, `429`, `503`.

## 6. Safety rules

1. A student's name and email come from the login. A body that sends them gets `400`.
2. The sender's email is used only in reply-to.
3. New lines and other control characters are removed from the name and subject, so nobody can add mail headers.
4. The message is escaped before it goes into the HTML email.
5. `fax` is a honeypot (a hidden field that only bots fill in). A filled one gets a success reply, and nothing is sent.
6. A visitor's name and email are not checked. The email says so.
7. Tests never send real mail: `test-env.ts` empties the two settings, and the e2e test puts a fake sender in place.

## 7. Tests

Backend terminal, one at a time:

```powershell
npm run test
```

```powershell
npm run test:e2e
```

| Test file | Tests |
|---|---|
| `src/mail/mail.service.spec.ts` | 3 |
| `src/contact/contact.service.spec.ts` | 6 |
| `src/contact/contact-dto.spec.ts` | 4 |
| `test/contact.e2e-spec.ts` | 8 |

Totals after this work: 762 unit tests and 294 e2e tests passed. Lint and build passed.

The fake sender cannot show that Gmail accepts the login. Check that once by sending a real message and reading the team inbox.

Postman tests 229 to 238 cover the routes by hand.

## 8. Troubleshooting

| Problem | What to check |
|---|---|
| The card says the email could not be sent | Both lines are in `backend/.env`, the backend was restarted, and the terminal log |
| The log says `EAUTH` | Gmail refused the login. Make a new app password. A normal password does not work |
| `429` while testing | Wait 10 minutes or restart the backend |
| The email is not in the inbox | Look in Spam and Sent |

## Change Log

| Date | Change |
|---|---|
| 29 December 2026 | New file. |
| 29 December 2026 | Added `sendTo()` for mail to a user's address. |
