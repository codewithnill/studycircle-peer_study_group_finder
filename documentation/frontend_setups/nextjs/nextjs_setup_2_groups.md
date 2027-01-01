# StudyCircle — Frontend Setup: Next.js 2, Groups

**What this file is for:** the group features: the group page, the chat, the search page, the create and edit forms, join requests, and members.

**Last change (1 January 2027):** dates and times show in the viewer's own zone (Decision 69, Step 144). Before that (1 January 2027): added the new look of the group pages and the close, archive, and reopen buttons (Decision 65, Step 53). Before that (30 December 2026): confirm questions are now popups, the report form has the new popup style, and member actions have icons. Before that (29 December 2026): added the join questions (Decision 62, Step 50). Decision 62 replaces the message box of Decision 28. Before that (29 December 2026):** added the report form and its message cards (Decisions 54 and 55, Step 43) and the new chat design (Decision 56, Step 44). Decision 56 replaces parts of Decision 23. Before that (26 December 2026), the row about approving in a group that is not open now shows the new server message. Before that, this file was split out of the old single frontend setup file, `nextjs_setup_v2.md`. No setup step, command, warning, or rule was rewritten.

## The Frontend Setup Files

| File | Decisions | Steps |
|---|---|---|
| `nextjs_setup_1_foundation.md` | 6 to 21, 64, 68 | 1 to 22, 52, 143 |
| `nextjs_setup_2_groups.md` (this file) | 22 to 31, 54 to 56, 62, 65, 69 | 23 to 30, 43 to 44, 50, 53, 144 |
| `nextjs_setup_3_study_tools.md` | 32 to 43, 57, 66 | 31 to 35, 45, 54 |
| `nextjs_setup_4_admin.md` | 44 to 53, 58 to 61, 63, 67 | 36 to 42, 46 to 49, 51, 55 |

A Decision, Step, or Part named in the text may be in another file. Use the table above. Every "Part" from 4 to 10 is in `nextjs_setup_1_foundation.md`. The rules in Part 10 apply to this file too.

## What Is in This File

- Part 2. Decisions
- Decision 22 — the group page (23 December 2026)
- Decision 23 — the group chat (23 December 2026)
- Decision 24 — no footer inside the app (23 December 2026)
- Decision 25 — the search page (24 December 2026)
- Decision 26 — the custom date field (24 December 2026)
- Decision 27 — the create group form (24 December 2026)
- Decision 28 — join requests, the student side (24 December 2026)
- Decision 29 — join requests, the leader side (24 December 2026)
- Decision 30 — leave, remove, and hand over (24 December 2026)
- Decision 31 — the edit group page (24 December 2026)
- Decision 54 — the report form (29 December 2026)
- Decision 55 — message cards (29 December 2026)
- Decision 56 — the chat design (29 December 2026)
- Decision 62 — join questions (29 December 2026)
- Part 3. Setup Steps
- Step 23 — Add the chat package (23 December 2026)
- Step 24 — The group page and the chat (23 December 2026)
- Step 25 — The search page (24 December 2026)
- Step 26 — The create group form (24 December 2026)
- Step 27 — Join requests, the student side (24 December 2026)
- Step 28 — Join requests, the leader side (24 December 2026)
- Step 29 — Leave, remove, and hand over (24 December 2026)
- Step 30 — The edit group page (24 December 2026)
- Step 43 — The report form (29 December 2026)
- Step 44 — The chat design (29 December 2026)
- Step 50 — Join questions (29 December 2026)

---

## Part 2. Decisions

### Decision 22 — the group page (23 December 2026)

It helps a student check a group (topic, exam date, free seats, people) in one place.

| Choice | What was chosen | Why |
|---|---|---|
| Address | `/groups/[id]` inside `(protected)` | Every group route needs a login |
| A non-member | Sees the group details and "Ask to join" (Decision 28), but no member list and no chat button | The server gives members and messages to members only |
| A wrong id or a `404` | One view: "This group does not exist". An id that is not a positive whole number sends no request. | The same answer for every missing group |
| Days to the exam | Worked out in the browser in Bangladesh time (`src/lib/exam-date.ts`) | Decided on 22 November 2026 |
| Tabs | "Overview", then "Posts", "Sessions", and "Files" for members, and "Requests" for the leader | No empty tabs are shown. On a narrow phone the tab bar scrolls sideways by itself. |
| Leader actions | Join requests (Decision 29), managing members (Decision 30), and editing the group (Decision 31) | Everything a leader needs is on the group page |
| The top card | Chips, title, leader line, exam and members boxes, member circles, created date, and "Open chat" | See the design system, Part 14 |

### Decision 23 — the group chat (23 December 2026)

It keeps study talk inside the group, not in a social media chat.

| Choice | What was chosen | Why |
|---|---|---|
| Where it shows | A floating window on the group page (the whole screen on phones), not a tab | The group details stay on screen while chatting. See the design system, Part 15. |
| Open state | `?chat=open` in the address, members only | It survives a reload |
| The connection | One Socket.IO connection per open chat window (`src/lib/chat-socket.ts`). Closing the window closes it. | No connection runs when nobody is reading |
| History | `GET /groups/:id/messages` with `before_id`. Ids are compared as `BigInt`. | An id can be too big for a normal number |
| After a reconnect | The newest page is loaded again and merged | Messages sent while offline are not missed |
| The 15 minute cookie runs out | The hook calls `GET /auth/me`, so the shared client refreshes (Decision 20), then connects again, waiting 1 to 15 seconds between tries | The socket cannot refresh by itself. This is the one place that calls `/auth/me` outside `AuthProvider`. |
| Removed from the group | The window closes and the page says why | A removed member loses access at once |
| Delete | The author or the leader, after a confirm question | The same rule as the server |
| Too fast (`429`) or archived (`409`) | A clear message. An archived chat is read only. | The student knows what happened |

Socket.IO client docs: https://socket.io/docs/v4/client-api/

### Decision 24 — no footer inside the app (23 December 2026)

`src/components/hide-on-protected.tsx` draws the footer on public pages only, using `useSelectedLayoutSegments()`. The large footer is for visitors. This changes only the look and protects nothing.

### Decision 25 — the search page (24 December 2026)

It helps a student find a fitting group by subject, level, place, and exam date, instead of reading social media posts.

| Choice | What was chosen | Why |
|---|---|---|
| Where the search lives | In the page address (`?q=`, `?mode=`, `?page=` and so on) | Reload, the Back button, and shared links keep it. Only the known keys are read, because the server refuses unknown ones. |
| When it runs | By itself. At once for a dropdown or a date, after a 0.4 second pause for typed text. No Search button. | Quick to use, without one request per letter |
| The Back button | Typing replaces the current step, a dropdown or date adds one | Back does not walk through every letter |
| While loading | The earlier cards stay, faded | The page does not jump on each change |
| Result line | "All open groups" without a filter, a count with one | A count means something only after a search |
| Sort and pages | `newest` or `exam_soonest`, 12 per page, numbered pages (Decision 33) | 12 fills rows of 2 and 3 |
| Phones | A "Filters" button opens the filters | The results stay near the top |
| Cards | With up to 3 lines of the description, and no hover popup | Phones have no hover, and a popup would cover other cards |
| Errors | A `400` shows "Check your filters" with the server message. A bad date range also shows under "Exam to". | The student sees what to fix |
| No result | "Create your own group", which opens `/groups/new` with the same subject, level, mode, and location | The student does not choose them twice (Decision 27) |
| Days to the exam | The same helper as the group page, in Bangladesh time | The server hides past exams by the UTC date, so from midnight to 6 AM yesterday's exam can still show, marked "Exam date passed" |

### Decision 26 — the custom date field (24 December 2026)

Every date field uses `src/components/ui/date-picker.tsx`, never the browser's own date box, which does not match the theme. The value is text like `2027-01-05`, and the day math is done in UTC so a time zone cannot move a day. No package was used. See the design system, Part 12. The pattern follows the W3C ARIA date picker dialog: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/

### Decision 27 — the create group form (24 December 2026)

A student who finds no fitting group can start one, so study partners can find it in one place.

| Choice | What was chosen | Why |
|---|---|---|
| One form for create and later edit | `components/groups/group-form.tsx` knows nothing about "create". The page gives the starting values, the button words, and the send function. | The edit page can reuse it |
| Choices from the search | Subject, level, mode, and location come in the address. The search words do not. The address is cleaned after they are read. | A reload does not put old choices over newer changes |
| Draft | Saved in `sessionStorage` under `studycircle-group-draft:<user id>`, removed after a good create | A reload keeps the typed values. One person's draft never shows to the next login. |
| Location box | Always shown. "Location" and required for in person, "Area" and optional for online. | The form does not jump when the mode changes |
| Maximum size | A text box with a number keypad | A number box changes its value on mouse scroll |
| Exam date | Days before today (Bangladesh time) cannot be picked | The server refuses past days |
| Errors | Checked in the browser first. A `400` shows under its box, and `429`, server errors, and no reply show in one red box. | The student sees what to fix |
| After a create | `router.replace()` to `/groups/[id]` | Back does not return to the used form, so no second group by mistake |

The server checks every rule again. The leader comes from the login cookie, never from the form.

### Decision 28 — join requests, the student side (24 December 2026)

A student asks to join inside the app and can see the answer, instead of sending messages on social media.

| Choice | What was chosen | Why |
|---|---|---|
| Where to ask | "Ask to join" on the group page, which opens a short message box (optional, up to 500 characters) | The student is already reading about the group |
| Waiting | The button becomes "Request pending" with "Cancel request", which asks before cancelling | No second request by mistake |
| The student's list | `/requests`, titled "Join requests": status, dates, the message, and "Reply from the leader" after a rejection. 10 per page, numbered pages. | One place for every answer |
| After a rejection or a cancel | "Ask again" | The server allows a new request |
| A full group | A red "Group is full" button that cannot be pressed | A faded button was hard to notice |
| A closed or archived group | No join button | The server refuses new requests |
| Finding the student's request | Reads `GET /users/me/join-requests`, 50 per page, until the group is found | The group reply does not say whether a request exists |
| News of an answer | The page checks again when the person returns to the tab (`hooks/use-refresh-on-return.ts`) | The notification bell is not built yet |
| Errors | Clear texts for `409`, `429`, and no reply. The typed message stays. | The student knows what to do |

### Decision 29 — join requests, the leader side (24 December 2026)

A leader sees everyone who is waiting in one place and answers them.

| Choice | What was chosen | Why |
|---|---|---|
| Where | A "Requests" tab with a count, only for the leader, kept in the address as `?tab=requests` | The page stays tidy, and a reload keeps the tab |
| Each request | Name, department, year, date, and message | Enough to decide. The server sends no email. |
| Approve | Asks "Add this student to the group?" first | An approved student can see the chat at once |
| Reject | A reason of 3 to 500 characters, the same as the backend. "Send rejection" is the confirm step. | The student learns why |
| Full or not active group | "Approve" is turned off and a note says why. "Reject" still works. | The backend says "This group is not open" for a closed or archived group, and "This group is full" for a full one |
| An old screen | A clear message ("already answered", or full), then the list loads again | The student may cancel, or the last seat may fill |
| More than 10 | "Show more" | Keeps the first view short |
| After an answer | The list, the count, the member count, and the member circles update | No reload needed |
| Real protection | The server checks the leader on every call | Hiding the tab only changes what the browser shows |

### Decision 30 — leave, remove, and hand over (24 December 2026)

A group stays usable when people stop studying together, without help from an admin.

| Choice | What was chosen | Why |
|---|---|---|
| Where | On the members card of the group page | The people are already listed there |
| Leader actions | A "⋯" button on each other member, with "Make leader" and "Remove", each with an icon. "Leave group" has an icon too. | The list stays tidy, and each choice is found faster |
| Long member list | Four members show at once, and the list scrolls inside the card | A group of 30 does not make the page very long |
| "Leave group" | At the bottom of the members card, for every member | It is used rarely, so it stays out of the way |
| Confirm | Every action asks first, in a popup (`ui/confirm-box.tsx`, which draws `ui/message-popup.tsx`). The quiet choice comes first and gets the keyboard focus. | No action by mistake, and one look in the whole app |
| The leader leaves | The box names the next leader, or warns that the group will be archived | The leader knows the result before pressing |
| After leaving | `router.replace("/groups")` | Back does not return to a group the person left |
| After a removal or a handover | The list, the count, the role, and the tabs update | No reload needed |
| Errors | `403`, `404`, and `409` show the server's message and load the group again. `429`, server errors, and no reply show a clear text. | An old screen corrects itself |
| Real protection | The server checks the role on every call | Hiding a button only changes what the browser shows |

### Decision 31 — the edit group page (24 December 2026)

A leader keeps the group's details right, so students who search see true facts.

| Choice | What was chosen | Why |
|---|---|---|
| Address | `/groups/[id]/edit` inside `(protected)`, with an "Edit group" button on the group page for the leader | Every group route needs a login |
| Form | The shared group form (Decision 27), filled with the saved values. No draft. | One form to keep correct |
| Not the leader | "Only the group leader can edit this group", with "Back to the group" | No form to fill in by mistake |
| Archived group | No "Edit group" button, and the address shows "This group is archived" | An archived group is kept for history only |
| Emptied fields | Level, topic, exam date, and location are sent as `null` | `null` clears them on the server |
| Old exam date | A past date that was not changed may stay | The server allows it too |
| A hidden subject or level | The group's own one is added to the list | The lists hold only active rows |
| Maximum size below the member count | The server's `409` message shows under "Maximum size" | The leader sees which box to fix |
| After a save | `router.replace()` to the group page | Back does not return to the used form |
| Leadership lost while editing | A `403` or `404` loads the page again, so the form goes away | The screen matches the real role |

### Decision 54 — the report form (29 December 2026)

It lets a student tell the admin about spam or bad behaviour, without asking anyone in the group.

| Choice | What was chosen | Why |
|---|---|---|
| What can be reported | A user (profile page), a group (top card), a post, a file, and a chat message | The same five kinds as the server |
| Who sees the button | Students only, never on their own content | The server refuses both cases |
| Form | A popup with one reason and "More details" (needed only for "Other", up to 1000 characters) | Short to fill in |
| Privacy line | "Only admins see who sent a report." | A student is not afraid to report |

### Decision 55 — message cards (29 December 2026)

The answer after a report looks the same every time: a coloured top line, a round icon, a title, one line of text, and one button.

| Case | Colour | Title |
|---|---|---|
| Sent | Cyan | "Report sent" |
| Already reported (`409`) | Violet | "Already reported". The text asks to wait, and does not say whether an admin has looked |
| Nothing found (`404`) | Red | "Not found" |
| Too many tries, no connection, other | Red box inside the form | The typed words stay |

### Decision 56 — the chat design (29 December 2026)

This replaces the delete button and the plain look of Decision 23.

| Choice | What was chosen | Why |
|---|---|---|
| Actions | A small arrow on the bubble (on hover, tap, or keyboard) opens "Report" and "Delete" | A long chat stays clean |
| Delete | A red card under the message: "Keep it" or "Yes, delete" | No delete by mistake |
| Writers | The photo (or two letters) beside the last bubble of a run. The photo and the name open the profile | It is clear who wrote what |
| Days | A small day label between days | The time alone does not say the day |
| Sending | A rounded box and a round send button | Easy to reach on a phone |

### Decision 62 — join questions (29 December 2026)

This replaces the message box of Decision 28.

**What problem this solves:** the leader learns what matters about a student before approving.

| Choice | What was chosen | Why |
|---|---|---|
| Writing | "Add question" and "Remove", up to 5, above "Members can write posts" | Simple, and it looks like the other fields |
| Examples | Each of the five boxes has its own short example | They give ideas, and fit a phone |
| Answering | In the card under the top card. With no questions, the card still opens | Nothing is sent by accident |
| Questions changed while answering | A message and "Load new questions". Answers to unchanged questions stay | No typing is lost |
| My answers | "View my answers" opens inside the request card. "Edit answers" only while pending | One place for everything |
| Leader | The answers always show on the request card | No extra click |
| Save buttons | "Save changes" (edit group) and "Save answers" stay faded until something changes | A save with no change makes no sense |

---

## Part 3. Setup Steps

All commands run in PowerShell. Each step says the folder.

### Step 23 — Add the chat package (23 December 2026)

Run from `frontend/`:

```powershell
npm install socket.io-client@4.8.4 --save-exact
```

```powershell
git --no-pager diff package.json
```

Expected: one added line, `"socket.io-client": "4.8.4"`.

### Step 24 — The group page and the chat (23 December 2026)

| File (in `src/`) | Job |
|---|---|
| `app/(site)/(protected)/groups/[id]/page.tsx` | Reads the id, and wraps the view in `Suspense` (the view reads `?chat=open`) |
| `components/groups/group-view.tsx` | Loads the group, its states, the tab bar, and opens the chat |
| `components/groups/group-header-card.tsx`, `group-members-card.tsx`, `member-avatars.tsx` | The top card, the members list, and the name circles |
| `components/groups/chat-drawer.tsx`, `chat-panel.tsx`, `chat-message-item.tsx`, `chat-composer.tsx` | The chat window, the message list, one message, and the message box |
| `hooks/use-group-chat.ts` | History, live messages, sending, deleting, and reconnecting |
| `lib/chat-socket.ts`, `lib/exam-date.ts`, `lib/initials.ts` | The socket, the exam day count, and the two letter initials |
| `types/group.ts`, `types/chat.ts` | The reply shapes |
| `components/hide-on-protected.tsx`, `app/(site)/layout.tsx` | No footer on protected pages |
| `components/ui/icons.tsx`, `header-nav.tsx`, `logout-button.tsx` | Menu and chat icons, and two letter initials in the header |

**Browser checks that passed:** send, live messages in two windows, older messages on scroll, too fast, backend stopped, archived group, a narrow phone width, and a member removed while the chat is open. Not run: waiting 16 minutes for the login to renew with the chat open.

### Step 25 — The search page (24 December 2026)

| File | What it does |
|---|---|
| `app/(site)/(protected)/groups/page.tsx` | The `/groups` page |
| `app/(site)/(protected)/groups/new/page.tsx` | A "Coming soon" page, replaced in Step 26 |
| `components/groups/group-search.tsx` | Reads the address, asks the API, draws the results and pages |
| `components/groups/group-search-filters.tsx` | The search box and filters |
| `components/groups/group-card.tsx` | One result |
| `components/ui/date-picker.tsx` | The date field |
| `lib/group-search.ts` | Moves the filters between the address and the API |
| `lib/exam-date.ts` | `todayInBangladesh()` is now exported |
| `types/group.ts` | The card, page, and reply shapes |
| `components/groups/group-view.tsx` | The "does not exist" button now opens `/groups` |

The backend group search now sends `description` in each card (`nestjs_setup_3_groups.md`, Part 13).

Checks that passed: `npm run lint`, `npm run build`, `npm run test` in `backend/` (620 tests), and the browser tests (each filter, both sorts, the pages, no result, a bad date range, a full group, a narrow phone width, and the API stopped).

### Step 26 — The create group form (24 December 2026)

| File (in `src/`) | Job |
|---|---|
| `app/(site)/(protected)/groups/new/page.tsx` | The `/groups/new` page, with `Suspense` (the form reads the address) |
| `components/groups/group-create.tsx` | Loads subjects and levels, sends the new group, and opens its page |
| `components/groups/group-form.tsx` | The form, its error places, the custom checkbox, and the button |
| `lib/group-form.ts` | The limits, the checks, the request body, the draft, and the choices from the search |
| `components/ui/form-field.tsx` | New `TextAreaField`, with a character counter |
| `components/ui/date-picker.tsx` | New `optional`, `placeholder`, and `min` settings |
| `components/groups/group-search.tsx` | The "Create your own group" button carries the search choices |

No package was added. **Checks that passed:** `npm run lint`, `npm run build` (`/groups/new` is `○ (Static)`), and the browser tests (empty form, size 1 and 31, in person without a location, a past exam date, the draft after a reload, choices from the search, a good create checked in the database, `429`, a 360px width, keyboard only, the API stopped, and a logged-out visit).

### Step 27 — Join requests, the student side (24 December 2026)

| File (in `src/`) | Job |
|---|---|
| `types/join-request.ts` | The reply shapes and the four statuses |
| `lib/join-requests.ts` | The join request calls and limits |
| `hooks/use-join-request.ts` | The student's request for one group |
| `hooks/use-refresh-on-return.ts` | Runs a check when the person returns to the tab |
| `components/join-requests/join-action.tsx`, `join-card.tsx`, `cancel-request-button.tsx` | The button on the group card, the message box, and the cancel confirm |
| `components/join-requests/my-requests.tsx`, `app/(site)/(protected)/requests/page.tsx` | The `/requests` page |
| `components/groups/group-view.tsx` | Shows the join controls to a non-member |
| `components/header-nav.tsx`, `components/ui/icons.tsx` | The "Join requests" link and its icon. The logged-in links now need 1024px, and the menu shows below that. |

**Checks that passed:** send, cancel, a second request to the same group, a rejection seen by the student, an approval that shows the member view, a full group, too many sends (`429`), a narrow phone width, and the API stopped.

### Step 28 — Join requests, the leader side (24 December 2026)

| File (in `src/`) | Job |
|---|---|
| `hooks/use-group-requests.ts` | The waiting requests, the count, and "Show more" |
| `components/join-requests/group-requests.tsx` | The content of the "Requests" tab |
| `components/join-requests/request-card.tsx` | One request, with approve and reject |
| `components/groups/group-view.tsx` | The two tabs and the arrow keys between them |
| `components/groups/group-header-card.tsx` | The member circles reload when the count changes |
| `lib/join-requests.ts`, `types/join-request.ts` | The leader calls and shape |

No package was added. **Checks that passed:** `npm run lint`, `npm run build` (`/requests` is `○ (Static)`), and the browser tests (a short and a good rejection, an approval, a full group from an old screen, a request cancelled before the answer, a member who is not the leader, a closed group, a narrow phone width, and the API stopped). "Show more" was not tried in the browser with the real backend, because it needs more than 10 waiting requests.

### Step 29 — Leave, remove, and hand over (24 December 2026)

| File (in `src/`) | Job |
|---|---|
| `lib/members.ts` | The three calls (leave, remove, hand over) and their error messages |
| `components/ui/confirm-box.tsx` | New shared "Are you sure?" box |
| `components/groups/member-row.tsx` | One member, with the leader's "⋯" actions |
| `components/groups/group-members-card.tsx` | The list, the notice, and "Leave group" |
| `components/groups/group-view.tsx` | Updates the count, role, and tabs after an action |
| `components/groups/group-header-card.tsx` | The member circles reload when the count or leader changes |
| `components/ui/icons.tsx` | New `DotsIcon` |

No package was added. **Checks that passed:** `npm run lint`, `npm run build`, and the browser tests (a member leaving, the leader leaving with a new leader picked, the last person leaving so the group is archived, a removal, and a handover).

### Step 30 — The edit group page (24 December 2026)

| File (in `src/`) | Job |
|---|---|
| `app/(site)/(protected)/groups/[id]/edit/page.tsx` | The `/groups/[id]/edit` page |
| `components/groups/group-edit.tsx` | Loads the group and lists, checks the role and status, and saves |
| `components/groups/group-form.tsx` | New settings for the button icon, "Cancel", and the saved exam date |
| `lib/group-form.ts` | Fills the form from a group and builds the `PATCH` body |
| `components/groups/group-view.tsx` | The "Edit group" button |

No package was added. The create form also shows the new `429` and server error texts. **Checks that passed:** `npm run lint`, `npm run build` (`/groups/[id]/edit` is `ƒ (Dynamic)`), and the browser tests (a good save with emptied fields, cancel, wrong values, a size below the member count, an old exam date, a member and a stranger and an unknown group, `429`, a 360px width, the API stopped, leadership lost while editing, and an archived group).

### Step 43 — The report form (29 December 2026)

| File (in `src/`) | Job |
|---|---|
| `components/reports/report-button.tsx`, `report-dialog.tsx` | The button and the popup with its message cards |
| `lib/reports.ts`, `types/report.ts` | The call, the reasons, and the shapes |
| `components/profile/public-profile-view.tsx`, `components/groups/group-header-card.tsx`, `components/posts/post-card.tsx`, `components/files/file-row.tsx`, `components/groups/chat-message-item.tsx` | Where "Report" shows |

### Step 44 — The chat design (29 December 2026)

| File (in `src/`) | Job |
|---|---|
| `components/groups/chat-message-item.tsx` | The bubble, its menu, and the delete card |
| `components/groups/chat-panel.tsx`, `chat-composer.tsx` | Day labels, photos, and the message box |
| `components/ui/icons.tsx`, `button-styles.ts` | New icons and the red `danger` button |

No package was added.

### Step 50 — Join questions (29 December 2026)

The backend is in `backend_setups/nestjs/nestjs_setup_7_join_questions.md`.

| File (in `src/`) | Job |
|---|---|
| `components/groups/questions-editor.tsx` | The question boxes of the group form |
| `components/groups/group-form.tsx`, `group-edit.tsx`, `lib/group-form.ts` | The questions in the form and the saved draft, and the faded "Save changes" |
| `hooks/use-join-request.ts`, `components/join-requests/join-card.tsx` | Loads the questions and sends the answers |
| `components/join-requests/my-answers.tsx`, `my-requests.tsx` | View and edit the answers |
| `components/join-requests/request-card.tsx` | The answers for the leader |
| `lib/join-requests.ts`, `types/join-request.ts` | The calls, limits, and shapes |

The edit page loads the questions before the form opens. Without them, a save would remove the saved ones.

No package was added. **Checks that passed:** `npm run lint` and `npm run build`.

## Popup Style (30 December 2026)

| Question | Decision |
|---|---|
| Which questions use it | Cancel a join request, approve or reject a request, delete a chat message, and make leader, remove, or leave |
| Shared part | `components/ui/message-popup.tsx`: a colored top line, a ✕, a round picture, a title, one line, and two buttons of the same width |
| Report form | The middle scrolls. The problem box, "Cancel", and "Send report" stay at the bottom. The result cards did not change |

This replaces "asks in place" wherever an older decision says it. No package was added. **Checks that passed:** `npm run lint` and `npm run build`.

## Decision 65 and Step 53 — The new group pages and the status buttons (1 January 2027)

**What problem this solves:** a student can judge a group faster, and a leader can stop a finished group from showing up in search.

| Part | Rule |
|---|---|
| Group top card | The subject square, the title, the labels, and the buttons, then one strip with the leader, the exam date, and the member count. "Copy link" is `components/groups/copy-link-button.tsx` |
| Overview tab | `group-about-card.tsx` beside `group-members-card.tsx`. A non-member sees the seats and the leader (`group-members-preview.tsx`) |
| Search and create | New group cards on `/groups`. The create and edit page is one form |
| Join requests | New request cards. On a wide screen the list can be made wider by pulling its line (`components/join-requests/resize-handle.tsx`). The width is saved in the browser |
| Close, Archive, Reopen | `group-status-buttons.tsx`, for the leader, at the right of the strip. An open group has "Close group" and "Archive". A closed group has "Reopen" and "Archive". An archived group has none |
| Asking first | The shared message popup. "Archive" is red, because it cannot be undone |
| Member circles | The leader of an open or closed group does not see them in the strip, so the buttons fit in one row |
| Routes used | `POST /groups/:id/close`, `/archive`, and `/reopen` (`lib/group-status.ts`) |

**Check it:** log in as a leader of a test group. Close it, then reopen it. Closing also rejects waiting requests and cancels coming sessions, and reopening does not bring them back. Archive cannot be undone, so use a group that is not needed.

---

## Decision 69 and Step 144 — Dates and times in the viewer's zone (1 January 2027)

**What problem this solves:** a student in another country reads the right time for a study session, and does not miss it.

| Part | Rule |
|---|---|
| Stored | UTC, as before |
| Shown | In the viewer's own time zone, with the zone name, like "GMT+6" (`lib/session-time.ts`) |
| Today | `todayLocal()` in `lib/exam-date.ts` gives the viewer's own day. It replaces `todayInBangladesh()` |
| Sent to the server | Group search, create, and edit send `today` |

This replaces "Bangladesh time" wherever an older decision says it.

**Check it:** change the time zone of the computer, reload a group with a session, and compare the time and the zone name.
