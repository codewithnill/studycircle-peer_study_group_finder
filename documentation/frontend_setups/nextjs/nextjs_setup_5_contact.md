# StudyCircle — Frontend Setup: Next.js 5, Contact Card

**What this file is for:** the "Contact us" section of the landing page and the links to it.

**Last change (1 January 2027):** the contact card and the footer have a new look. Before that (29 December 2026): new file.

**Related files:** `backend_setups/nestjs/nestjs_setup_8_contact_mail.md` (the routes), `studycircle_design_system.md` (Part 28).

**What problem this solves:** a person who is stuck can write to the team without leaving the site.

## 1. What each person sees

| Person | Section | Header link | Footer link |
|---|---|---|---|
| Visitor (also registered but logged out) | Form with name and email boxes, and a "Log in" line | Contact us (from 768px wide) | Contact |
| Logged-in student | Name and email from the account, shown with a badge | None | Contact |
| Admin | Hidden | None | Hidden |
| Login still loading | Grey blocks and "Loading..." | None | Contact |

## 2. Files

| File (in `frontend/src/`) | Job |
|---|---|
| `lib/contact.ts` | Team address, length limits, checks before sending, the two API calls |
| `components/contact/contact-section.tsx` | Picks what each kind of person sees |
| `components/contact/contact-form.tsx` | The form and its results |
| `components/footer-contact-link.tsx` | The footer link, hidden for the admin |

Changed: `app/(site)/page.tsx` (the section sits after the FAQ), `components/header-nav.tsx` (visitor link), `components/site-footer.tsx`, `components/ui/icons.tsx` (`LockIcon`).

No new package is needed.

## 3. Rules

1. The length limits are the same as in the backend. Change both together.
2. The form is checked before sending, because a refused request still counts toward the limit.
3. A logged-in student sends only the subject, the message, and the hidden field.
4. The hidden field is named `fax`. It is off the screen, skipped by the Tab key, and hidden from screen readers.
5. The send waits up to 30 seconds, because a mail server can be slow.
6. The form starts empty when another account logs in.
7. The team address is public and written in `lib/contact.ts`.

## 4. States

| State | What shows |
|---|---|
| Sending | Spinner, "Sending...", button off |
| Sent | "Message sent" and "Write another message" |
| Wrong fields | A line under each field |
| Send failed | A red box "Message not sent", the typed words stay, button "Try again" |
| Too many | "Please wait a little" and "Back to the form" |

## 5. Checks

Frontend terminal, one at a time:

```powershell
npm run lint
```

```powershell
npm run build
```

By hand: open the landing page logged out, as a student, and as the admin, and send one message.

## The New Look (1 January 2027)

The contact card and the footer were redrawn. Who sees them, what is sent, and the states did not change.

## Change Log

| Date | Change |
|---|---|
| 29 December 2026 | New file. |
| 1 January 2027 | New look of the contact card and the footer. No behavior changed. |
