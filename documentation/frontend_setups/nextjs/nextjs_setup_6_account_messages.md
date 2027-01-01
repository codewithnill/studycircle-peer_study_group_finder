# StudyCircle — Frontend Setup: Next.js 6, Account Pages, Notifications, and Messages

**What this file is for:** the password and email pages, the notifications page, the messages list, and the small shared parts they use.

**Last change (1 January 2027):** the popup cross is now plain gray, and the popup has lock, unlock, and archive drawings. Before that (30 December 2026): added the report notice and the shared message popup. Before that (29 December 2026), new file.

**Related files:** `backend_setups/nestjs/nestjs_setup_3_groups.md` (notifications), `nestjs_setup_4_chat_files.md` (chat list), `nestjs_setup_9_account_security.md` (account routes), `studycircle_design_system.md` (Parts 29 to 33).

**What problem this solves:** a student can get back into a lost account, never miss news from a study group, and reach any group chat from every page.

No new package and no new `.env` line.

## 1. Account pages

| File (in `frontend/src/`) | Job |
|---|---|
| `app/forgot-password/page.tsx`, `components/auth/forgot-password-form.tsx` | Asks for a reset link |
| `app/reset-password/page.tsx`, `components/auth/reset-password-form.tsx` | Sets a new password from the link |
| `app/confirm-email-change/page.tsx`, `components/auth/confirm-email-card.tsx` | Confirms a new email from the link |
| `app/(site)/(protected)/profile/password/page.tsx`, `components/profile/change-password-form.tsx` | Changes the password |
| `app/(site)/(protected)/profile/email/page.tsx`, `components/profile/change-email-form.tsx` | Asks to change the email |
| `components/auth/reset-steps.tsx` | The three steps on the left |
| `components/auth/password-checklist.tsx` | The password rules, the same as on sign up |
| `hooks/use-link-check.ts` | Asks the server whether a link still works |
| `lib/forgot-email.ts` | Carries the typed email from the login page, in memory only |

The login page also has the "Remember me" box.

## 2. Notifications

| File | Job |
|---|---|
| `app/(site)/(protected)/notifications/page.tsx`, `components/notifications/notification-list.tsx` | The list, read and unread, delete, pages |
| `components/notifications/notification-icon.tsx` | One icon and color for each kind |
| `components/notifications/bell-link.tsx`, `hooks/use-unread-notifications.ts` | The header bell and its number |
| `lib/notifications.ts` | The API calls |

A `report_reviewed` notice tells a student that a report was looked at. It has a teal shield icon and the group name in bold, not as a link. Students have no page of their own reports, so pressing it only marks it as read.

## 3. Messages

| File | Job |
|---|---|
| `components/messages/messages-button.tsx` | The header button |
| `components/messages/messages-popup.tsx` | The list, search, pins, and the row menu |
| `components/messages/chat-dock-context.tsx`, `chat-dock-provider.tsx`, `chat-dock.tsx` | Opens one chat from any page |
| `components/messages/leave-dialog.tsx` | Leaving a group from a chat |
| `hooks/use-inbox.ts`, `lib/inbox.ts`, `types/inbox.ts` | Loads the list, listens for live events, calls the API |

## 4. Shared parts

| File | Job |
|---|---|
| `components/ui/tooltip.tsx` | The styled tooltip |
| `components/ui/message-popup.tsx` | The one popup style of the app |
| `components/ui/confirm-dialog.tsx` | A yes or no question, drawn with the message popup |
| `components/ui/row-menu.tsx` | The menu of a row, and the arrow menu of the chat |

## 5. Check it

Frontend terminal:

```powershell
npm run lint
```

```powershell
npm run build
```

If an old look stays on screen, stop the server, delete the saved build, and start again:

```powershell
if (Test-Path .next) { Remove-Item -Recurse -Force .next }
npm run dev
```

## Popup and Button Look (1 January 2027)

| Part | Rule |
|---|---|
| Popup cross | `components/ui/close-button.tsx`: gray, no border, and no border on hover |
| Popup drawings | `message-popup.tsx` also has `lock`, `unlock`, and `archive`, for the group status questions |
| Account, notification, and message parts | Buttons and arrows use the shared drawings. No behavior changed |
