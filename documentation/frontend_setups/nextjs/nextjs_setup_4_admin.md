# StudyCircle — Frontend Setup: Next.js 4, Admin

**What this file is for:** the admin-only pages: the guard, the dashboard with its graphs, the users and groups tables, the student view, subjects and levels, the reports queue, moderation actions, impact numbers, and the activity log.

**Last change (1 January 2027):** the table of setup files now lists Steps 140 to 144. Before that (1 January 2027): added the search box of the groups table and the fixed buttons of the join questions popup (Decision 67, Step 55). Before that (30 December 2026): added the sort list of the reports queue, icons in the row menus, and the new popup style. Before that (29 December 2026): added the join questions popup of the groups table (Decision 63, Step 51). Before that (29 December 2026):** added Part 12: the reports queue, the admin actions, the flag filter, the impact numbers, and the activity log. Before that (28 December 2026), first version, with Part 11.

## The Frontend Setup Files

| File | Decisions | Steps |
|---|---|---|
| `nextjs_setup_1_foundation.md` | 6 to 21, 64, 68 | 1 to 22, 52, 143 |
| `nextjs_setup_2_groups.md` | 22 to 31, 54 to 56, 62, 65, 69 | 23 to 30, 43 to 44, 50, 53, 144 |
| `nextjs_setup_3_study_tools.md` | 32 to 43, 57, 66 | 31 to 35, 45, 54 |
| `nextjs_setup_4_admin.md` (this file) | 44 to 53, 58 to 61, 63, 67 | 36 to 42, 46 to 49, 51, 55 |

A Decision, Step, or Part named in the text may be in another file. Use the table above.

---

# Part 11 — The Admin Pages

**What problem this solves:** a study group platform needs someone to keep it clean. The admin must see how much the platform is used, find a student or a group quickly, and keep the subject and level lists correct.

The backend routes are in `backend_setups/nestjs/nestjs_setup_5_admin.md`.

## Decisions

| # | Question | Decision |
|---|---|---|
| 44 | Who sees the admin pages | Only the admin. A student sees "Page not found", so the screen does not say that an admin area exists. A logged-out person goes to `/login` |
| 45 | What else changes for an admin | The header shows only admin links. The landing page buttons become "Dashboard" and "Manage users". The profile page shows admin shortcuts in place of the student parts |
| 46 | Graphs | Drawn with the `recharts` library. The chosen time is kept in the address (`?range=1m` or `?range=3m`), so a refresh keeps it |
| 47 | Moving numbers and graphs | They start only when they come into view, begin slowly, and end slowly |
| 48 | Person colours | One person has the same circle colour on every page, picked from the id. Tables show letters, not photos |
| 49 | Lists | Every list with pages uses `components/ui/pagination.tsx`. A person's name is never underlined, not even on hover |
| 50 | Opening a profile from the users table | A "View profile" button on every row, and a small card when the mouse rests on a name or circle |
| 51 | The student view | The same address, `/users/[id]`. An admin sees the admin view of another person. A student sees the public profile as before |
| 52 | Search | Users and groups filters are kept in the address. The subject search is kept on the page only |
| 53 | Removing a subject or level | There is no delete button. "Hide" and "Show again" only |

## Step 36 — Install the Graph Library

Run from `frontend/`:

```powershell
npm install recharts
```

## Step 37 — The Guard and the Pages

| File | What it does |
|---|---|
| `app/(site)/(protected)/(admin)/layout.tsx` | Puts the guard around every admin page. The folder name in brackets is not part of the address |
| `components/admin/require-admin.tsx` | Shows "Page not found" to anyone who is not an admin |
| `app/(site)/not-found.tsx`, `app/not-found.tsx` | The shared "Page not found" card. The first one stops a second header from appearing |
| `lib/admin.ts` | `useAdminData` loads one address and can try again. It also holds the text limits and the date writers |
| `types/admin.ts` | The shapes of the admin replies |

**Safety:** the guard only decides what the browser shows. The real lock is on the server, which answers every admin route with `403` for a student.

| Address | Page |
|---|---|
| `/admin` | Dashboard |
| `/admin/users` | Users table |
| `/admin/groups` | Groups table |
| `/admin/subjects` | Subjects and levels |

## Step 38 — The Dashboard

| File | What it does |
|---|---|
| `components/admin/dashboard-view.tsx` | The page: the range buttons, the number cards, and the graphs |
| `components/admin/dashboard-stats.tsx` | The four "right now" cards |
| `components/admin/stat-card.tsx` | One coloured number card |
| `components/admin/dashboard-charts.tsx` | Growth, Join requests, Sessions, Groups by status, and Most popular subjects |
| `hooks/use-in-view.ts` | Says when a part has come into view |
| `hooks/use-animated-number.ts` | Counts from 0 up to the real number |

The range buttons are "Last month", "Last 3 months", and "Last 12 months" (the default). "Groups by status" and "Most popular subjects" count all time and do not follow the range.

## Step 39 — The Users and Groups Tables

| File | What it does |
|---|---|
| `components/admin/users-table.tsx` | Search by name or email, role and status filters, pages |
| `components/admin/groups-table.tsx` | Status and subject filters, pages. When the list fails, "Try again" loads the subjects again too |
| `components/admin/table-parts.tsx` | The shared table look: the panel, coloured labels, and squares with letters |

The users table is the only place that shows another person's email.

## Step 40 — Subjects and Levels

| File | What it does |
|---|---|
| `components/admin/lookups-view.tsx` | Holds the two lists |
| `components/admin/subject-list.tsx`, `subject-form.tsx` | Search, add, edit, hide, and show again |
| `components/admin/level-list.tsx`, `level-form.tsx` | Add, edit, hide, and show again |

- The search waits 400 milliseconds after the last letter. It looks in the name, the category, and the course code, and starts again on page 1.
- A `409` or `400` message about the course code shows under the course code box.

## Step 41 — The Hover Card and the Student View

| File | What it does |
|---|---|
| `components/admin/user-hover-card.tsx` | The card (cover, photo, name, subject count, join date) and the "View profile" button |
| `components/admin/admin-student-view.tsx` | Four number cards, the groups (5 per page), a graph of sessions attended in the last 6 months, and the subjects |
| `components/profile/public-profile-view.tsx` | Picks the admin view or the student view |
| `lib/avatar.ts` | The colours of the circles and cards |

- The card opens after half a second and closes on `Esc`, a scroll, or a window resize. It opens only for a mouse, because a finger cannot hover. "View profile" works everywhere.
- A suspended account can be opened by the admin. Its card is grey and no photo is shown.
- The student view has no email address and no text of any chat or post.

## Step 42 — Verify Part 11

Run from `frontend/`. Stop the dev server with `Ctrl+C` first.

```powershell
npm run lint
```

```powershell
npm run build
```

Then check in the browser: the admin, a student on an admin address, a logged-out person, every filter and search, the pages, adding, editing and hiding, a narrow phone width, and the backend stopped.

## Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| "Page not found" on `/admin` | The login in this window is a student | Log in as the admin |
| `Cannot find module 'recharts'` | The library is not installed | Run Step 36 |
| A card or graph shows 0 for a moment | The count has not started yet | Scroll it into view |
| No photo on a suspended student | The server refuses photos of suspended accounts | Nothing to fix |

## Rules to Never Forget

- Never show a field that the server does not send.
- Put every new admin page inside the `(admin)` folder, so the guard covers it.
- Hide, never delete.
- Give every list with pages the shared pagination.

---

# Part 12 — Moderation, Impact, and Activity

**What problem this solves:** the admin can act on a report, see whether the platform helps students, and check later who did what and why.

## Decisions of Part 12

| # | Question | Decision |
|---|---|---|
| 58 | How reports are handled | A table with "Report #" and the time, oldest first unless "Newest first" is chosen. Open reports show first, and "All statuses" shows every one. A row opens a popup with a fixed top and bottom. Long text is cut, with "Show more". A note is needed to close a report |
| 59 | Actions on users and groups | A "⋯" menu on each row. Every action asks first in a popup, and most need a reason. Removed groups have "Restore". Admin accounts have no actions. The Groups page has a "Flag" filter |
| 60 | Impact numbers | Four cards on the Dashboard, above the growth graph. A number with nothing to count says "Not enough data yet" |
| 61 | Activity log | A timeline grouped by day, newest first, with filters for the action and the target. Each card has its action colour, the target name, the reason, the admin, and the time |

Names of people on these pages open the profile, and show the hover card with a mouse.

## Step 46 — The Reports Queue

| File (in `src/`) | Job |
|---|---|
| `app/(site)/(protected)/(admin)/admin/reports/page.tsx` | The `/admin/reports` page |
| `components/admin/reports-table.tsx`, `report-review-dialog.tsx` | The table and the popup |
| `components/ui/show-more.tsx` | Cuts long text |

## Step 47 — Actions on Users and Groups

| File (in `src/`) | Job |
|---|---|
| `components/admin/action-menu.tsx`, `moderation-dialog.tsx` | The "⋯" menu and the question popup |
| `lib/moderation.ts` | The seven actions, their words, and their calls |
| `components/admin/users-table.tsx`, `groups-table.tsx` | The menus, notices, and the "Flag" filter |

## Step 48 — The Impact Numbers

| File (in `src/`) | Job |
|---|---|
| `components/admin/dashboard-impact.tsx` | The four cards |
| `components/admin/stat-card.tsx`, `dashboard-view.tsx` | A card that can show "no number", and the place of the section |

## Step 49 — The Activity Log

| File (in `src/`) | Job |
|---|---|
| `app/(site)/(protected)/(admin)/admin/activity/page.tsx` | The `/admin/activity` page |
| `components/admin/activity-log.tsx` | The filters and the timeline |
| `components/header-nav.tsx` | The "Reports" and "Activity" links |

No package was added. **Checks that passed:** `npm run lint` and `npm run build`.

## Decision 63 — the join questions popup (29 December 2026)

| Question | Decision |
|---|---|
| Where to open it | "View group questions" in each row's arrow menu. A removed group has the menu too, with "Restore" in it |
| What it shows | A title band with the number of questions, the group with its subject tile and leader, and one numbered box for each question |
| Can it change anything | No. It is view only |

## Step 51 — View Group Questions

| File (in `src/`) | Job |
|---|---|
| `components/admin/join-questions-dialog.tsx` | The popup, with loading, empty, and error states |
| `components/admin/groups-table.tsx` | The menu row. Removed groups now use the arrow menu |
| `components/admin/action-menu.tsx` | A slightly wider menu |

**Checks that passed:** `npm run lint` and `npm run build`.

## Sort, Menu Icons, and Popups (30 December 2026)

**What problem this solves:** the admin can handle the oldest report first, and can also find a new one quickly.

| Part | Rule |
|---|---|
| Sort list | A fourth box beside Status, Type, and Reason: "Oldest first" (the default) or "Newest first". "Newest first" is kept in the address as `?sort=newest`. A new choice starts at page 1 |
| Groups and users | No sort list. Both stay newest first |
| Menu icons | `components/admin/menu-icons.tsx`: Suspend, Unsuspend, Delete account, View group questions, Restore, Flag for later, Remove flag, and Remove group |
| Question popup | Now the shared `components/ui/message-popup.tsx` |
| Report popup | A colored top line and the round picture style. The ✕ and the bottom buttons stay in place |
| Join questions popup | The same picture style, with the group, subject, and leader under the title, and a full width "Close". The whole popup scrolls |

No package was added. **Checks that passed:** `npm run lint` and `npm run build`.

## Decision 67 and Step 55 — Group search and the join questions popup (1 January 2027)

**What problem this solves:** the admin finds one study group among many without turning pages.

| Part | Rule |
|---|---|
| Search box | First in the filter row of `/admin/groups`, like on the users page. It searches the group name, the topic, and the leader's name |
| Typing | The search runs after a pause of 0.4 seconds. The word is kept in the address as `?q=`, and a new search starts at page 1 |
| Clear filters | Empties the box and all three filters |
| Join questions popup | Only the middle scrolls. The cross stays at the top and "Close" stays at the bottom. This replaces "The whole popup scrolls" above |

| File (in `src/`) | Job |
|---|---|
| `components/admin/groups-table.tsx` | The search box |
| `lib/admin.ts` | `GROUP_SEARCH_MAX` (255), the same as the backend limit |
| `components/admin/join-questions-dialog.tsx` | The fixed bottom part |

**Check it:** search part of a title, a topic, and a leader's name. Then open the questions of a group that has five, in a short window, and scroll.
