# StudyCircle — Frontend Setup: Next.js 3, Study Tools

**What this file is for:** the study tools: the study hub, group files, the profile pages, sessions, attendance, and posts.

**Last change (1 January 2027):** times show in the viewer's own zone (Step 144). Before that (1 January 2027): added the new look of the study hub, files, sessions, posts, reviews, and profile pages (Decision 66, Step 54). Before that (30 December 2026): confirm questions are now popups, and the photo menu has icons. Before that (29 December 2026): added session reviews (Decision 57, Step 45). Before that (26 December 2026), Decision 41 now says that the server also refuses an edit to an ended session. Before that, this file was split out of the old single frontend setup file, `nextjs_setup_v2.md`. No setup step, command, warning, or rule was rewritten.

## The Frontend Setup Files

| File | Decisions | Steps |
|---|---|---|
| `nextjs_setup_1_foundation.md` | 6 to 21, 64, 68 | 1 to 22, 52, 143 |
| `nextjs_setup_2_groups.md` | 22 to 31, 54 to 56, 65, 69 | 23 to 30, 43 to 44, 53, 144 |
| `nextjs_setup_3_study_tools.md` (this file) | 32 to 43, 57, 66 | 31 to 35, 45, 54 |
| `nextjs_setup_4_admin.md` | 44 to 53, 58 to 61, 67 | 36 to 42, 46 to 49, 55 |

A Decision, Step, or Part named in the text may be in another file. Use the table above. Every "Part" from 4 to 10 is in `nextjs_setup_1_foundation.md`. The rules in Part 10 apply to this file too.

## What Is in This File

- Part 2. Decisions
- Decision 32 — the study hub (25 December 2026)
- Decision 33 — shared pagination and header links (25 December 2026)
- Decision 34 — group files (25 December 2026)
- Decision 35 — file type icons (25 December 2026)
- Decision 36 — one account in every tab (25 December 2026)
- Decision 37 — the own profile page (25 December 2026)
- Decision 38 — profile and cover photos (25 December 2026)
- Decision 39 — the public profile page (25 December 2026)
- Decision 40 — comparing two students (25 December 2026)
- Decision 41 — the Sessions tab (26 December 2026)
- Decision 42 — attendance and the report (26 December 2026)
- Decision 43 — the Posts tab (26 December 2026)
- Decision 57 — session reviews (29 December 2026)
- Part 3. Setup Steps
- Step 31 — The study hub and the shared pagination (25 December 2026)
- Step 32 — The group files tab (25 December 2026)
- Step 33 — The profile pages (25 December 2026)
- Step 34 — The Sessions tab (26 December 2026)
- Step 35 — The Posts tab (26 December 2026)
- Step 45 — Session reviews (29 December 2026)

---

## Part 2. Decisions

### Decision 32 — the study hub (25 December 2026)

A student sees every group and the next study times in one place.

| Choice | What was chosen | Why |
|---|---|---|
| Name | "Study hub", in the title and the header | It reads like a home page |
| Layout | One column: stat boxes, upcoming sessions, exam countdown, groups | What happens next comes first |
| Loading | All groups are loaded once (50 per request). The sessions are the next 50 at most. | The totals are complete, and filtering needs no new request |
| Sessions | 3 first, then "Show all". Filters: When (all, today, next 7 days) and Mode. | The list stays short |
| Groups | 12 per page. A name search, and filters for Role and Mode. | A student finds one group fast |
| Filters | Run in the browser. They reset on reload. The stat boxes and the countdown keep the full totals. | No backend change |
| Times | The viewer's own time zone, for example "Today, 7:00 PM GMT+6" (`lib/session-time.ts`, Step 144) | The database stores UTC |
| Refresh | Loads again when the person returns to the tab | Old times do not stay on screen |
| No group | "Find groups" and "Create a group" | A clear way forward |

### Decision 33 — shared pagination and header links (25 December 2026)

| Choice | What was chosen | Why |
|---|---|---|
| One pagination | `components/ui/pagination.tsx` on every list with pages: the study hub, the search page, the join requests page, and the Files, Sessions, and Posts tabs | One look, and any page is easy to reach |
| Many pages | Above 7 pages, "…" opens a "Jump to page" box | The row stays short |
| Header order | Study hub, Find groups, Create group, Join requests | The home page comes first, and creating a group is easy to find |
| Landing page | A logged-in person sees "Study hub" (main button), then "Find groups" | The same order as the header |

### Decision 34 — group files (25 December 2026)

Members keep slides and notes inside the group, so nobody has to search old social media chats.

| Choice | What was chosen | Why |
|---|---|---|
| Where | A "Files" tab on the group page, for members only, kept in the address as `?tab=files` | The files stay beside the group, and a reload keeps the tab |
| Upload | Drop or choose up to 10 files, see their names, then press "Upload" | A wrong file can be removed before it is sent |
| Sending | One file per request, one after another, with a progress bar for each | The server takes one file per request |
| 10 at once | A line in the upload box says it | It matches the server limit of 10 uploads in a minute |
| Types and size | PDF, PNG, JPEG, DOCX, PPTX, TXT, or ZIP, up to 10 MB. Checked in the browser first. | The student hears about a bad file at once. The server checks the real content again. |
| ZIP rules | No password, no other archive inside, no programs or scripts | Shown in the upload box, checked by the server |
| Same file again | The server answers `409`, and the file stays in the box with the message | A group does not fill with copies |
| Download | Through the shared Axios client, then saved by the browser | An old login renews itself, and errors show on the page |
| Delete one | "Delete" on the row, for the uploader or the leader, after a question | No delete by mistake |
| Delete multiple | Checkboxes show only after "Delete multiple". "Select all on this page", then "Delete selected". | The list stays clean for people who only download |
| Delete run | One file after another. A file that is already gone is skipped. Another error stops the run, and the rest stay ticked. | The student can try again |
| Archived group | The upload box is replaced by a note, with no delete buttons | History is kept |
| Pages | 10 files a page, newest first, with the shared pagination | The same as other lists |
| Lost access | A `404` closes the tab and loads the group again | A removed member loses the files at once |
| Real protection | The server checks the membership and the right on every call | Hiding a button only changes what the browser shows |

### Decision 35 — file type icons (25 December 2026)

Each type has its own color and short letters on a small sheet drawing, so a file is found at a glance. The letters matter, because color alone does not help a color-blind person. No icon package was added. See the design system, Part 21.

### Decision 36 — one account in every tab (25 December 2026)

All normal tabs of one browser share the login cookies. After a login as another person in a second tab, the first tab still showed the old name, while its requests already went out as the new person.

| Choice | What was chosen | Why |
|---|---|---|
| How tabs hear about it | `AuthProvider` writes a note to `localStorage` under `studycircle-account`, and listens for the browser's `storage` event | Built into the browser, no package |
| What the note holds | Only the user id number, or `out` | Never a token, a name, or an email |
| What an old tab does | Reloads by itself | Lists, typed text, and the chat connection of the old account are thrown away |
| Blocked storage | The app works as before, without this check | Some browser settings block storage |

To test two accounts side by side, use a normal window and a private window.

### Decision 37 — the own profile page (25 December 2026)

A clear profile helps a group leader decide about a join request, and helps students see who they study with.

| Choice | What was chosen | Why |
|---|---|---|
| Addresses | `/profile` for the own page, `/users/[id]` for others, both inside `(protected)` | The API needs a login for both |
| Editing | A form opens on the same page with "Edit profile". Only changed values are sent. An emptied field is sent as `null`. | No second page, and the server refuses an empty change |
| Department | The shared list (Decision 17) with "Other" | The same names as the sign up form |
| Subjects | Added and removed one at a time, saved at once, at most 10 | The API works one subject at a time |
| Completeness | A ring with a percent over 6 items: profile photo, cover, department, year, bio, and at least one subject. Each missing item is a button that jumps to it. At 100% it offers "Find study groups". | A fuller profile helps others choose. Worked out in the browser. |
| Suggested groups | Up to 3 open groups for the own subjects, without joined or full groups | A short way from the profile to a study group |
| Account card | Email with "Copy email", "View public profile", and "Log out" | The account actions in one place |
| Header | The name chip shows the photo and opens `/profile` | Easy to find |
| Links to profiles | Names in the members list and on join requests open `/users/[id]` | A leader can check a student before answering |

### Decision 38 — profile and cover photos (25 December 2026)

| Choice | What was chosen | Why |
|---|---|---|
| Rules | PNG or JPEG, up to 5 MB, written in the photo menu. Checked in the browser first. | The student hears about a bad file at once. The server checks the real content again. |
| Reading a photo | Through the shared Axios client as a file in memory (`hooks/use-photo.ts`) | The photos need a login, and an old login renews itself |
| Profile photo | A preview, then "Save profile photo" | A wrong photo is not sent |
| Cover photo | Moved and zoomed before saving (drag, slider, pinch, or keys). The browser cuts the chosen part and sends a 1500 x 500 JPEG. | The saved cover looks exactly like the preview, with no backend change |
| Cover shape | 4 to 1 on every screen | The same part shows on a phone and a laptop |
| Remove | The shared confirm box asks first | No removal by mistake |

### Decision 39 — the public profile page (25 December 2026)

| Choice | What was chosen | Why |
|---|---|---|
| What shows | Name, department, year, bio, subjects, and photos. No email and no role. | The server never sends them for another person |
| Missing account | "This profile does not exist" for an unknown id, a wrong id, and a suspended or deleted account. A wrong id sends no request. | Nobody learns why an account is hidden |
| Own id | "Edit my profile", and no comparison or shared groups | There is nothing to compare |

### Decision 40 — comparing two students (25 December 2026)

It helps a student see quickly whether another student is a good study partner.

| Choice | What was chosen | Why |
|---|---|---|
| "You and ..." card | Three boxes: department, year, and subjects, using the full name of the other student | A first word like "Md" is not enough to name a person |
| Words | "Same", "Different", "None in common", "Not added" (they have not filled it), and "Add yours" (the own value is missing) | A missing value is not shown as a difference |
| Shared groups | Reads the own groups, then the members of each one, 5 at a time, then the details of the shared ones | Only the own groups are checked, so no other group of that student is shown. No backend change. |
| Cost | One request per own group | Fine for a few groups. A backend route would be better if students join many groups. |

### Decision 41 — the Sessions tab (26 December 2026)

It helps a group agree on study times and see who is coming, without searching old chats.

| Choice | What was chosen | Why |
|---|---|---|
| Who sees it | Active members only, as `?tab=sessions` | The server gives sessions to members only |
| Lists | "Upcoming" and "Past" (`&when=past`), 5 per page | The list stays short |
| Past sessions | Never deleted. An ended session moves to "Past", and a cancelled one is kept. | The history and the attendance stay |
| Time format | A "12-hour" and "24-hour" switch, saved in `localStorage` as `studycircle-time-format` | Each person reads time in the usual way. All times are in the viewer's own zone (Step 144). |
| Card | A big start time, day and length, a status chip (days left, "Happening now", "Not marked yet", "Completed", "Cancelled"), and the mode chip | The most needed facts come first |
| Long text | The description shows 2 lines, then "Show more" | One long session does not fill the screen |
| Replies | "I will attend" and "Take back" before the start. "Show who" lists the names, and each name opens that profile. | Members see who is coming |
| Meeting link | "Join meeting" opens an `https` link in a new tab. A pasted Google Meet or Zoom link without `https://` gets it added. | One press to join |
| Leader actions | "+ New session", and a "Manage" menu with "Edit", "Mark as completed", and "Cancel session" | The card stays tidy |
| Time and length | A clock face: drag a dot, or tap a value and type it. A new session starts with 7:00 PM and 60 minutes. | Any time and any length can be chosen, not only a fixed list |
| Editing | "Edit" hides after the end time. A running session shows a warning, because an edit sends no notification. An edit with no change shows "No changes yet." | A leader can still move a late meeting |
| Archived group | Read only | The server refuses every change |

The frontend hides "Edit" after the end time, and the server also refuses the change with `409` "A session that has ended cannot be edited".

### Decision 42 — attendance and the report (26 December 2026)

| Choice | What was chosen | Why |
|---|---|---|
| Where | "Attendance and report" on a completed session, for the leader. The same button hides it. | Attendance belongs to one session |
| Marking | One row per member with the shared tick box, "Present" or "Absent", and "Select all". "Said yes" shows before the first save. | Quick to mark, and clear without color |
| Export | "Download Excel" and "Download PDF", only after the marks are saved | The report always matches the saved marks |
| People who left | A person with a saved mark stays in the report | Old counts do not change |
| Excel | The project's own small writer (`lib/xlsx.ts`) | No package |
| PDF | A4 pages with the StudyCircle logo, drawn on a canvas and wrapped in a small PDF file (`lib/report-page.ts`, `lib/pdf.ts`). It downloads at once, with no print window. | No package, and Bangla names show correctly. The text in the PDF is a picture, so it cannot be selected. |

### Decision 43 — the Posts tab (26 December 2026)

Plans and notices stay easy to find, instead of getting buried in the chat.

| Choice | What was chosen | Why |
|---|---|---|
| Who sees it | Active members only, as `?tab=posts` | There is no global feed |
| Order and pages | Pinned first, then the newest, 5 per page | Important posts stay on top |
| Who writes | The leader always. A member only while "Members can post" is on. A member sees why when it is off. | The same rule as the server |
| The switch | At the top of the tab, for the leader | It sits where its effect is seen |
| New post | "+ New post" opens a box: an optional title (150) and a message (2000) with a counter. A leader sees that all members get a notification. | The same pattern as "+ New session" |
| Long posts | 3 lines, then "View full" | The list stays short |
| Age | "just now", "x minutes ago", or "x hours ago" after the time, for the first 24 hours. It updates every minute. | New posts are easy to spot |
| Menu | "⋯" with "Pin" or "Unpin" (leader), "Edit" (the writer), and "Delete" (the writer or the leader) | Only allowed actions show |
| Delete | Asks "Delete this post?" in a red confirm box | No delete by mistake |
| Messages | A failed pin, unpin, or delete shows below that post. A success shows at the top of the tab, and the screen scrolls there. | The result is always in view |
| Posting turned off while writing | The typed words stay in the box, with the server's message | Nothing is lost |
| Lost access | A `404` on the list closes the tab and loads the group again | A removed member loses the posts at once |
| Comments and reactions | Not built. Talk happens in the chat. | Replies are planned for later |

### Decision 57 — session reviews (29 December 2026)

A leader learns which sessions helped, and a member can say so without their name showing.

| Choice | What was chosen | Why |
|---|---|---|
| Where | On the card of a completed session | The review belongs to that session |
| Form | Opens inside the card: 1 to 5 stars with a word, and an optional comment (500) | The same pattern as attendance |
| After sending | "Your review" stays on the card, with "Edit" | The member sees what was saved |
| Leader | A button with the average and the count. It opens the average, a bar for each star count, and every review without a name | The spread is seen at a glance |
| Not allowed | A member who joined late or was marked absent sees the server's message after sending | The rules stay in one place |
| Archived group | Reading only | The server refuses changes |
| Colour | Pink stars and bars | Chosen over gold, cyan, and violet |

---

## Part 3. Setup Steps

All commands run in PowerShell. Each step says the folder.

### Step 31 — The study hub and the shared pagination (25 December 2026)

| File (in `src/`) | Job |
|---|---|
| `app/(site)/(protected)/dashboard/page.tsx` | The `/dashboard` page |
| `components/dashboard/study-hub.tsx` | Loads both lists and draws the page |
| `components/dashboard/stat-boxes.tsx`, `exam-countdown.tsx` | The quick facts and the nearest exams |
| `components/dashboard/sessions-section.tsx`, `session-item.tsx` | The session filters and rows |
| `components/dashboard/groups-section.tsx`, `my-group-card.tsx` | The search, filters, cards, and pages |
| `components/dashboard/filter-chips.tsx` | The filter buttons and "Clear filters" |
| `components/ui/pagination.tsx` | The shared page numbers |
| `lib/dashboard.ts`, `lib/session-time.ts`, `types/dashboard.ts` | The two calls, the time words, and the reply shapes |
| `lib/safe-redirect.ts` | `AFTER_AUTH_PATH` is now `/dashboard` |
| `components/ui/empty-state.tsx` | New `secondaryAction` |
| `components/header-nav.tsx`, `landing-actions.tsx`, `ui/icons.tsx` | The new links, their order, and `PlusIcon` |
| `components/groups/group-search.tsx`, `join-requests/my-requests.tsx` | Use the shared pagination |

No package was added. **Checks that passed:** `npm run lint`, `npm run build` (`/dashboard` is `○ (Static)`), and the browser tests (page numbers and the jump box, search and filters, session filters, the links, a new account with no group, landing after login, a narrow phone width, the API stopped, the header and landing page, and the pages of the search and join requests).

### Step 32 — The group files tab (25 December 2026)

| File (in `src/`) | Job |
|---|---|
| `components/files/group-files.tsx` | The whole tab: the list, the notices, and the pages |
| `components/files/file-upload.tsx` | The upload box, up to 10 files, with progress |
| `components/files/file-row.tsx` | One file, with download and delete |
| `components/files/file-selection-bar.tsx` | "Delete multiple" and the delete run |
| `components/files/select-box.tsx` | The checkbox |
| `components/files/file-type-icon.tsx` | The icon and the type word of a file |
| `lib/group-files.ts`, `types/group-file.ts` | The calls, the checks, the error texts, and the reply shapes |
| `components/groups/group-view.tsx` | The "Files" tab |
| `app/(site)/page.tsx` | A comment only |
| `components/auth-provider.tsx` | The same account in every tab (Decision 36) |

No package was added. File calls wait up to 2 minutes instead of 10 seconds, because 10 MB can be slow.

**Sample files.** The `test_files/` folder in the repository root holds files for hand testing: every allowed type, refused cases, one file over 10 MB, and a `many/` folder for the 10 file limit. Its `README.md` explains each file. Its `.gitattributes` keeps Git from changing their line endings.

**Browser checks that passed:** every allowed type, download, a blocked type and a renamed file, a file over 10 MB, unsafe ZIP files, a duplicate, the 10 file and rate limits, the pages, deleting one and several, member rights, a non-member, a removed member, an archived group, the empty and loading states, the API stopped, a phone width with keyboard use, and the landing card.


### Step 33 — The profile pages (25 December 2026)

| File (in `src/`) | Job |
|---|---|
| `app/(site)/(protected)/profile/page.tsx`, `users/[id]/page.tsx` | The two pages |
| `components/profile/my-profile.tsx`, `public-profile-view.tsx` | Load and draw each page |
| `components/profile/profile-hero.tsx`, `user-avatar.tsx` | The top card and the round picture |
| `components/profile/photo-control.tsx`, `cover-cropper.tsx` | The photo menu and buttons, and the cover placement |
| `components/profile/profile-details.tsx` | The edit form |
| `components/profile/subjects-card.tsx`, `profile-progress.tsx`, `suggested-groups.tsx`, `account-card.tsx` | The other cards of the own page |
| `components/profile/you-and-them.tsx`, `shared-groups.tsx` | The comparison and the shared groups |
| `hooks/use-photo.ts`, `use-photo-editor.ts` | Download a photo, and upload or remove one |
| `lib/profile.ts`, `lib/cover-crop.ts`, `types/profile.ts` | The calls, limits, and error texts, the cover cutting, and the reply shapes |
| `components/auth-provider.tsx` | New `updateUser()`, so the header shows a new name at once |
| `components/header-nav.tsx`, `logout-button.tsx` | The name chip opens `/profile`, and a list row look for "Log out" |
| `components/groups/member-row.tsx`, `join-requests/request-card.tsx` | Names open the profiles |

No package was added. A photo upload waits up to 2 minutes, because a slow network needs time.

**Checks that passed:** `npm run lint`, `npm run build` (`/profile` is `○ (Static)`, `/users/[id]` is `ƒ (Dynamic)`), and 21 browser tests: editing each field, year 7 refused by the server, adding and removing subjects and an 11th subject refused, both photos with cover placement and removal, a non-photo file and a file over 5 MB, the completeness ring, suggested groups, the account card, another student's profile and the comparison states, a missing and a suspended account, the name links, keyboard use, a 360px width, and the API stopped.

### Step 34 — The Sessions tab (26 December 2026)

| File (in `src/`) | Job |
|---|---|
| `components/sessions/group-sessions.tsx` | The whole tab: the lists, the switches, the form, and the pages |
| `components/sessions/session-card.tsx`, `session-text.tsx`, `session-menu.tsx` | One session, its long text, and the leader's "Manage" menu |
| `components/sessions/session-form.tsx`, `time-clock.tsx`, `clock-face.tsx` | The new and edit form with the clock |
| `components/sessions/attendance-panel.tsx` | Marking and the two downloads |
| `lib/sessions.ts`, `types/session.ts` | The calls, limits, error texts, and reply shapes |
| `lib/session-report.ts`, `report-page.ts`, `pdf.ts`, `xlsx.ts` | The report |
| `hooks/use-time-format.ts` | The 12 or 24 hour choice |
| `components/ui/tick-box.tsx` | The shared tick box, also used by the group form |
| `components/groups/group-view.tsx` | The "Sessions" tab |
| `components/groups/group-members-card.tsx` | Four members at once, then scroll |

No package was added. **Checks that passed:** `npm run lint`, `npm run build`, and 12 browser tests.

### Step 35 — The Posts tab (26 December 2026)

| File (in `src/`) | Job |
|---|---|
| `components/posts/group-posts.tsx` | The whole tab: the switch, the list, the messages, and the pages |
| `components/posts/post-card.tsx`, `post-menu.tsx`, `post-form.tsx` | One post, its menu, and the writing box |
| `lib/posts.ts`, `types/post.ts` | The calls, limits, error texts, and reply shape |
| `components/ui/confirm-box.tsx` | New `tone="danger"` setting |
| `components/groups/group-view.tsx` | The "Posts" tab and the new switch value |

No package was added. **Checks that passed:** `npm run lint`, `npm run build`, and 8 browser tests (the list and pages, pinning and the limit, writing, editing, deleting, a member with posting on and off, the API stopped, and a narrow phone width).

### Step 45 — Session reviews (29 December 2026)

| File (in `src/`) | Job |
|---|---|
| `components/sessions/session-reviews.tsx` | The loader, the form, the member's review, and the leader's summary |
| `components/sessions/session-card.tsx` | The two new buttons |
| `lib/reviews.ts`, `types/session.ts` | The calls and reply shapes |

No package was added. **Checks that passed:** `npm run lint`, `npm run build`, and a browser test.

## Popups and Icons (30 December 2026)

| Part | What changed |
|---|---|
| Cancel a session | A popup with the reason box. It closes when the server refuses, so the message can be read |
| Mark as completed, delete a post, delete files, remove a photo | The shared popup (`components/ui/message-popup.tsx`). This replaces "confirm box" in the older decisions |
| Photo menu | "Upload photo" has an upload arrow, "Change photo" a camera, and "Remove photo" a trash can |

No package was added. **Checks that passed:** `npm run lint` and `npm run build`.

## Decision 66 and Step 54 — The new study tool pages (1 January 2027)

**What problem this solves:** a student sees the next session, the nearest exam, and the group news at a glance.

| Part | Rule |
|---|---|
| Study hub | Colored stat cards with numbers that count up, new session, exam, and group cards. The shared pieces are in `components/dashboard/hub-look.tsx` |
| Files | Every action button has a colored icon |
| Sessions and reviews | New session cards, attendance list, review summary, and rating box. Bars grow from 0 |
| Posts | No colored top line. A pinned post keeps its "📌 Pinned" label. Long text opens with "Show more" |
| Own profile | Subject labels are plain dark. At 100% the progress card is hidden and a "Profile complete" label stands beside the name (not for an admin) |
| Another student's page | Subject labels are plain dark, and a shared one has a tick. All cards of "Groups you are both in" share one color |

**Check it:** open `/dashboard`, one group of each tab, `/profile`, and one other student's page, on a wide and a narrow window.
