# StudyCircle — Frontend Setup: Next.js 1, Foundation

**What this file is for:** starting the frontend and building its shared frame: versions, project setup, Axios, the env files, layouts, login and sign up, the automatic refresh, and the protected pages. It also holds the traps, folder tree, commands, troubleshooting, notes, rules, and old change log of the whole frontend.

**Last change (1 January 2027):** added the frontend tests and removed the dev-only pages (Decision 70, Step 149). Before that (1 January 2027): added the top progress bar, the tab icon, and the clean-ups (Decision 68, Step 143). Before that (1 January 2027): added the shared button and icon rules, the header name chip line, and the landing page changes (Decision 64, Step 52). Before that (30 December 2026): logout now asks first and opens a fresh login page, and a saved "next" page is used only when it fits the role. Before that (29 December 2026): the file table now lists the new decision and step numbers of the groups, study tools, and admin files. Before that (28 December 2026), the file table now lists `nextjs_setup_4_admin.md`. Before that (26 December 2026), note 16 in Part 9 is closed, because the commit period rule is settled. Before that, notes 20, 22, 25, 26, and 27 in Part 9 now match the built backend. Before that, the design system file is now named `studycircle_design_system.md`. Before that, this file was split out of the old single frontend setup file, `nextjs_setup_v2.md`. No setup step, command, warning, or rule was rewritten. Only the lines that named the old file or asked for a new version number were changed.

## The Frontend Setup Files

| File | Decisions | Steps |
|---|---|---|
| `nextjs_setup_1_foundation.md` (this file) | 6 to 21, 64, 68, 70 | 1 to 22, 52, 143, 149 |
| `nextjs_setup_2_groups.md` | 22 to 31, 54 to 56, 65, 69 | 23 to 30, 43 to 44, 53, 144 |
| `nextjs_setup_3_study_tools.md` | 32 to 43, 57, 66 | 31 to 35, 45, 54 |
| `nextjs_setup_4_admin.md` | 44 to 53, 58 to 61, 67 | 36 to 42, 46 to 49, 55 |

A Decision, Step, or Part named in the text may be in another file. Use the table above. Every "Part" from 4 to 10 is in `nextjs_setup_1_foundation.md`.

## What Is in This File

- Part 1. Versions
- Part 2. Decisions
- Decision 6 — the `create-next-app` answers
- Decision 7 — the dev-only pages
- Decision 8 — where the frontend notes live
- Decision 9 — the code style follows the course boilerplate
- Decision 10 — the look of the app
- Decision 11 — "who is logged in"
- Decision 12 — frontend addresses
- Decision 13 — the scroll reveal
- Decision 14 — route groups and the three frames (19 December 2026)
- Decision 15 — the login and sign up screen (19 December 2026)
- Decision 16 — the password rules and the strength meter (19 December 2026)
- Decision 17 — the department list (19 December 2026)
- Decision 18 — the custom dropdown (19 December 2026)
- Decision 19 — browser autofill and the focus look (19 December 2026)
- Decision 20 — the automatic refresh after a `401` (19 December 2026)
- Decision 21 — the protected pages (19 December 2026)
- Part 3. Setup Steps
- Step 1 — Prove Git ignores the files before they exist
- Step 2 — Check the version that would be installed
- Step 3 — Create the project
- Step 4 — Prove there is no nested `.git`
- Step 5 — Move the app to port 3001
- Step 6 — Run, lint, and build
- Step 7 — Check the untracked list and commit the scaffold
- Step 8 — Install Axios with an exact version
- Step 9 — The environment files
- Step 10 — The Axios file
- Step 11 — The dev-only cookie test page
- Step 12 — The app layout (v2, changed on 19 December 2026)
- Step 13 — The shared states (v2)
- Step 14 — "Who is logged in" (v2)
- Step 15 — The landing page (v2)
- Step 16 — Move the pages into route groups (19 December 2026)
- Step 17 — The login and sign up screen (19 December 2026)
- Step 18 — The shared form pieces (19 December 2026)
- Step 19 — Allow a higher image quality (19 December 2026)
- Step 20 — Checks that passed (19 December 2026)
- Step 21 — The automatic refresh (19 December 2026)
- Step 22 — The protected pages (19 December 2026)
- Part 4. The Cookie Test (21 November 2026)
- Part 5. Known Traps
- Part 6. Folder Tree (new and changed)
- Part 7. Commands
- Part 8. Troubleshooting
- Part 9. Notes for Later
- Part 10. Rules to Never Forget
- Change Log

---

**Written:** 21 November 2026 (v1), 18 December 2026 (v2). Edited on 19 December 2026 (the version stays v2): the login and sign up screen, the logout button, the route groups, the shared form pieces, the image quality setting, the automatic refresh after a `401`, and the protected pages were added. Edited on 23 December 2026 (the version stays v2): the group page, the group chat, `socket.io-client`, and the footer rule were added. Edited on 24 December 2026 (the version stays v2): the search page, the custom date field, and the create group form were added. Edited on 24 December 2026 (the version stays v2): join requests were added, for the student and for the leader. Edited on 24 December 2026 (the version stays v2): leaving a group, removing a member, handing over leadership, and the edit group page were added. Edited on 25 December 2026 (the version stays v2): the study hub, the group files tab, and the same account in every tab were added. Edited on 25 December 2026 (the version stays v2): the own profile page and the public profile page were added. Edited on 26 December 2026 (the version stays v2): the Sessions tab with the attendance report, and the Posts tab, were added.
**Scope:** How the Next.js frontend in `frontend/` was created, set up, and checked, and how its shared frame works (layouts, shared states, login state, the automatic refresh, the protected pages, landing page, login and sign up screen, form pieces). This file grows the same way as the backend setup file: when the setup changes, update the file that holds that topic, and update the "Last change" line at its top.
**Status (19 December 2026):** The project runs on `http://localhost:3001`. Lint and the production build pass. The normal pages share the full header and footer, and the login and sign up screen has its own slim header. The header asks `GET /auth/me` once and shows the logged-in or logged-out state, with a working logout button. An expired access cookie is renewed by itself: after a `401`, the shared Axios client calls `POST /auth/refresh` once and repeats the request, so a person stays logged in for the 7 days of the refresh cookie. Every page in the `(site)/(protected)` folder is shown only to a logged-in person: a logged-out person goes to `/login` and comes back to that page after logging in or signing up. The landing page (`/`) and the login and sign up screen (`/login` and `/register`) are built. The cross-port cookie test from v1 still passes. No package was added in v2 or in the 19 December edits.
**Update (23 December 2026):** The group page (`/groups/[id]`) and its live chat are built. One package was added: `socket.io-client` `4.8.4`. Pages that need a login have no footer.
**Update (24 December 2026):** The search page (`/groups`) is built, with a live search and a custom date field. The create group form (`/groups/new`) is built too. No package was added.
**Join requests (24 December 2026):** A student can ask to join a group, follow the answer on `/requests`, and cancel. The leader answers on the **Requests** tab of the group page. No package was added.
**Members and editing (24 December 2026):** A member can leave a group. The leader can remove a member, hand over leadership, and edit the group (`/groups/[id]/edit`). No package was added.
**Study hub (25 December 2026):** The study hub (`/dashboard`) is built and is the page after login. All page lists use one shared pagination, and the header has new links (Decisions 32 and 33, Step 31). No package was added.  
**Group files (25 December 2026):** Members share files on the **Files** tab of the group page (Decisions 34 and 35, Step 32). All open tabs now follow one logged in account (Decision 36). No package was added.
**Profile pages (25 December 2026):** A student can view and edit the own profile at `/profile`, with photos and subjects, and see another student at `/users/[id]` (Decisions 37 to 40, Step 33). No package was added.
**Sessions and posts (26 December 2026):** The group page has a **Sessions** tab, with PDF and Excel attendance reports, and a **Posts** tab (Decisions 41 to 43, Steps 34 and 35). No package was added.
**Related files:** `studycircle_design_system.md` (colors, fonts, buttons, cards, motion, form fields), `backend_setups/nestjs/` (backend setup, CORS, cookies, the register password rule), `studycircle_api_shape.md` (reply shapes), `studycircle_mvp_3_month_plan.md` (roadmap), `studycircle_fixed_values.md` (fixed words).

> **What this file is:** the record of every command, choice, and check for the frontend, so any teammate can repeat the setup or find out why something is the way it is.
> **Golden rule:** keep frontend and backend fully separate. The frontend talks to the API only over HTTP, through one Axios file.

---

## Part 1. Versions

| Tool | Version | Note |
|---|---|---|
| `create-next-app` | `16.4.6` | Pinned in the command, so the scaffold matches this file. |
| `next` | `16.4.6` | Next.js 16, with Turbopack on by default. |
| `react`, `react-dom` | `19.3.0` | React 19. |
| `tailwindcss`, `@tailwindcss/turbopack` | `4.3.3` | Tailwind CSS 4. The scaffold uses the Turbopack plugin, not a PostCSS file. |
| `typescript` | `^5` | Separate from the backend, which uses TypeScript 6. |
| `eslint` | `^9` (installed `9.39.5`) | npm warns that this version is no longer supported. Next.js chose it. See Part 9. |
| `eslint-config-next` | `16.4.6` | The Next.js lint rules. |
| `axios` | `1.23.0` (exact, no `^`) | The HTTP client. See Step 8. |
| `socket.io-client` | `4.8.4` (exact, no `^`) | The live chat connection. Added on 23 December 2026. See Step 23. |
| npm | `12.0.2` | npm 12 blocks install scripts unless they are approved. No frontend package needed one. |

**No package was added in v2 or on 19 December.** The fonts come from `next/font/google`, the icons are SVG drawings in the code, the scroll reveal uses the browser's own Intersection Observer, the custom dropdown uses React's own `createPortal`, and the lock between tabs uses the browser's own Web Locks API.

---

## Part 2. Decisions

### Decision 6 — the `create-next-app` answers

The current options were checked in the official docs: https://nextjs.org/docs/app/api-reference/cli/create-next-app

| Question | Answer | Flag | Why |
|---|---|---|---|
| TypeScript | Yes | `--ts` | Decided in the project plan. |
| Linter | ESLint | `--eslint` | The standard choice, with Next.js rules built in. |
| React Compiler | No | `--no-react-compiler` | It adds an extra Babel package and slower builds. Easy to add later. |
| Tailwind CSS | Yes | `--tailwind` | Decided in the project plan. |
| `src/` folder | Yes | `--src-dir` | The project keeps code in `frontend/src/` (for example `src/lib`). |
| App Router | Yes | `--app` | Decided in the project plan. |
| Cache Components | No | `--no-cache-components` | New and on by default. It changes how pages cache data and gives confusing build errors while learning. One line in `next.config.ts` turns it on later. |
| Import alias | `@/*` | `--import-alias "@/*"` | Lets code write `@/lib/api` instead of `../../lib/api`. |
| AGENTS.md | Yes | `--agents-md` | A small file that points AI helpers to the docs for this exact Next.js version. The backend has one too. |
| Agent feedback | No | `--no-agent-feedback` | Sends anonymous data to Next.js. Not needed. |
| Package manager | npm | `--use-npm` | Same as the backend. |
| Git | Off | `--disable-git` | **A nested `.git` inside `frontend/` must never exist.** This flag makes sure of it. |

Turbopack is no longer a question in `create-next-app` 16. It is on by default. `--webpack` would turn it off.

### Decision 7 — the dev-only pages

The cookie test page is **kept as a dev-only page** (option c). It lives at `src/app/(site)/dev/cookie-test/` and answers with `404` in a production build. Any teammate can run the cookie test again in one minute, for example when the deploy setup changes. v2 adds a second dev-only page, `src/app/(site)/dev/states/`, the same way, and a third one, `src/app/(site)/(protected)/dev/protected-test/`, tests the protected pages (Decision 21). Both moved into the `(site)` route group on 19 December 2026 (Decision 14). Their addresses did not change. **All three must be deleted before going live.** They were deleted on 1 January 2027 (Decision 70). The steps and tests below that use them are history.

### Decision 8 — where the frontend notes live

Separate files with no version numbers, in `documentation/frontend_setups/nextjs/`: `nextjs_setup_1_foundation.md` (this file), `nextjs_setup_2_groups.md`, and `nextjs_setup_3_study_tools.md`. They mirror `documentation/backend_setups/`. Each side has its own files, so a team of four gets fewer merge conflicts. Shared facts (ports, CORS, cookie names) point to the backend file instead of being copied. The look of the app has its own file, `studycircle_design_system_v1.md`, in `documentation/frontend_setups/`.

### Decision 9 — the code style follows the course boilerplate

| Rule | Example |
|---|---|
| File names in lowercase with dashes | `site-header.tsx`, `use-auth.ts` |
| Named exports for components | `export function SiteHeader()` |
| `export default` only for `page.tsx`, `layout.tsx`, and `not-found.tsx` | Next.js needs it there |
| Reusable pieces in `src/components/`, small basic pieces in `src/components/ui/`, and the pieces of one feature in their own subfolder | `ui/button-styles.ts`, `ui/select.tsx`, `auth/login-form.tsx` |
| A piece in `ui/` never imports from a feature folder | `ui/select.tsx` uses `ui/form-field.tsx`, never `auth/...` |
| Server Components by default, `"use client"` only for the small interactive part | The header is a server component, its right side (`header-nav.tsx`) is a client component |
| `<Link>` for moving between pages, a plain `<a>` only for a jump inside the same page | The skip link |
| npm, not pnpm | The project already has an npm lock file |

The boilerplate's shadcn/ui, Zod, and lucide-react are **not** installed. The boilerplate's fake sign-in returns tokens in JSON. That is a classroom shortcut and is never copied: tokens live only in HttpOnly cookies.

### Decision 10 — the look of the app

The Midnight Neon theme (navy, violet, cyan), dark only, with Sora for headings and Inter for text, and clearly rounded, glowing cards. Every detail is in `studycircle_design_system.md`. All colors live in `globals.css`, inside `@theme`.

### Decision 11 — "who is logged in"

| Choice | What was chosen | Why |
|---|---|---|
| Context or hook | Both: `AuthProvider` (a React context) asks the server once, and `useAuth()` reads it anywhere | A hook alone would send one request per component |
| What is remembered | One status word (`loading`, `logged-in`, `logged-out`, `error`) and the user from `/auth/me` | Separate true/false values could contradict each other |
| Where it lives | React memory only | Never `localStorage`, never the console. The one exception is the id number for other tabs (Decision 36). |
| A `401` | Means "logged out", not an error | No cookie, an expired session, or a suspended account. Since Decision 20, an expired access cookie is renewed before this code sees the reply, so a `401` here means the refresh failed too. |
| No reply from the server | Status `error`. The header shows Log in and Sign up, so the site still works. | Pages that need a login can show the error card |
| StrictMode double-run | One shared request: a second call reuses the running one | Protects the token refresh (Decision 20), because two refreshes in a row with the same cookie cancel every session |
| Tools for the login page | `reload()` (ask again after a login) and `clearUser()` (forget at once on logout) | Used by the login form, the sign up form, and the logout button since 19 December 2026 |

### Decision 12 — frontend addresses

| Address | Status | Page |
|---|---|---|
| `/` | Built | The landing page |
| `/register` | Built (19 December 2026) | Sign up (the shared auth screen) |
| `/login` | Built (19 December 2026) | Log in (the shared auth screen). `?next=` holds the "come back to" page (Decision 21). |
| `/dev/protected-test` | Built (19 December 2026), development only | The test page of the protected pages |
| `/groups` | Built (24 December 2026), needs a login | Find groups, the search page (Decision 25) |
| `/groups/new` | Built (24 December 2026), needs a login | The create group form (Decision 27) |
| `/groups/[id]` | Built (23 December 2026), needs a login | The group page (Decision 22). `?chat=open` opens the chat window (Decision 23). |
| `/groups/[id]?tab=requests` | Built (24 December 2026), leader only | The waiting join requests of the group (Decision 29) |
| `/groups/[id]?tab=files` | Built (25 December 2026), members only | The shared files of the group (Decision 34) |
| `/groups/[id]?tab=posts` | Built (26 December 2026), members only | The posts of the group (Decision 43) |
| `/groups/[id]?tab=sessions` | Built (26 December 2026), members only | The study sessions (Decision 41). `&when=past` opens the past list. |
| `/requests` | Built (24 December 2026), needs a login | The student's own join requests, titled "Join requests". `?page=` picks the page (Decision 28). |
| `/dashboard` | Built (25 December 2026), needs a login | Study hub, the home page after login (Decision 32) |
| `/profile` | Built (25 December 2026), needs a login | The own profile: view and edit (Decision 37) |
| `/users/[id]` | Built (25 December 2026), needs a login | The public profile of one student (Decision 39) |

`/dashboard` lives in the `(site)/(protected)` folder, so it needs a login. The header and the landing page link to it. The landing page sections are reached with `/#how-it-works`, `/#features`, `/#leaders`, `/#about`, and `/#faq`.

### Decision 13 — the scroll reveal

A small component of the project's own (`src/components/ui/reveal.tsx`) with the browser's Intersection Observer, instead of a library. No package to pin, full control, and very little code sent to the browser. CSS scroll-driven animations were not chosen, because not every browser supports them yet.

### Decision 14 — route groups and the three frames (19 December 2026)

A route group is a folder with round brackets in its name, for example `(site)`. The brackets keep the word out of the address, so `src/app/(site)/page.tsx` is still `/`. Each group can have its own layout.

| Frame | File | What it draws |
|---|---|---|
| Root layout | `src/app/layout.tsx` | Only what every page shares: the fonts, the `<noscript>` rule, the skip link, and `AuthProvider`. No header, no `<main>`, no footer. |
| `(site)` group | `src/app/(site)/layout.tsx` | The full header, `<main id="main-content">`, and the full footer (public pages only, Decision 24). The landing page, the group page, and the dev pages live here. |
| `(protected)` group (inside `(site)`) | `src/app/(site)/(protected)/layout.tsx` | Nothing of its own: it wraps every page inside it in the `RequireAuth` guard (Decision 21). The `(site)` layout around it still draws the full header and footer. |
| `(auth)` group | `src/app/(auth)/layout.tsx` | The slim auth header, `<main id="main-content">`, and the shared auth screen. No footer. `/login` and `/register` live here. |
| 404 page | `src/app/not-found.tsx` | The full header and footer itself, because Next.js shows it inside the root layout only. |

Every frame has its own `<main id="main-content">`, so the skip link works on every page. The header sits outside `<main>`, which is the correct order for screen readers.

### Decision 15 — the login and sign up screen (19 December 2026)

| Choice | What was chosen | Why |
|---|---|---|
| One screen or two pages | One shared screen (`AuthScreen`) inside the `(auth)` layout. The pages `login/page.tsx` and `register/page.tsx` only set the tab title and draw nothing. | Next.js keeps a layout on screen between its pages, so the forms slide instead of loading a new page, while both addresses stay real (links, bookmarks, the Back button) |
| The slide (from 768px) | The photo stays on the left. The two forms sit side by side in a track twice as wide as its window and slide. The window follows the height of the form on screen (a `ResizeObserver`). | Only the part that matters moves |
| Phones | No photo. A "Log in \| Sign up" switch (two links), and the form fades in. | The form must be the first thing visible on a small screen |
| The hidden form | Switched off with `inert`. Its password, its "show password" state, and its messages are cleared the moment it is switched off. The email is shared by both forms and kept. | Tab and screen readers never reach a hidden form, and a typed password never waits in one |
| The heading | The form on screen has the `h1`, the hidden one an `h2`. After a switch, the focus moves to the new title. | One `h1` per page, and keyboard users know where they are |
| After a sign up | The backend sets no cookies on register, so the form logs in by itself with the same email and password. If that login fails (for example `429`), it goes to `/login?registered=1`, which shows "Account created. Please log in." | One step less for the student. `registered=1` holds no personal data. |
| After a login or sign up | `reload()`, then the screen sends the person to the safe `?next=` page, or to `AFTER_AUTH_PATH` (`/dashboard` since 25 December 2026) when there is none, with `router.replace()`. A logged-in person who opens `/login` or `/register` is sent there too. | `replace` keeps the Back button from returning to the form. Since 19 December 2026 the constant lives in `src/lib/safe-redirect.ts` (Decision 21). Change it there when the dashboard is built. |
| Errors | `400` field errors under each field (`getFieldErrors()`), `409` under the email with a "Log in instead" link, `401`, `429`, and "no reply" in one red box above the button. | The student sees exactly which box to fix |
| The logout button | In the header, after the name chip, at the bottom of the phone menu, and on the account card. It asks "Log out?" first. After "Log out" it calls `POST /auth/logout`, then loads `/login` from the start with `window.location.replace()`, with no `?next=` in the address. If the server does not answer, the popup stays open with "Try again". | The next person on a shared computer does not land on the last person's page. A full load also empties everything kept in memory. |
| Social login (GitHub, LinkedIn, Facebook) | Not built | It needs OAuth on the backend and a schema change, and it is not in the MVP plan |
| "Forgot password?" | Not built, and no link is shown | The backend has no password reset yet. It is planned as its own piece (backend: email, a reset token table, two routes; frontend: the link and two pages). |

### Decision 16 — the password rules and the strength meter (19 December 2026)

`src/lib/auth-rules.ts` holds exact copies of the backend limits and the two password patterns (`PASSWORD_STRENGTH_REGEX` and `PASSWORD_ALLOWED_CHARACTERS_REGEX`, see `nestjs_setup_4_chat_files.md`, Part 20). The sign up form blocks the send until `isPasswordAccepted()` is true, and the server checks the same rules again.

| Part | Rule |
|---|---|
| Rules card | 5 rules: at least 8 characters, one uppercase letter, one lowercase letter, one number, one symbol. Each gets a cyan ✓ when met. Missing rules turn red only after a failed send. |
| Wrong characters | Not on the card. A red line appears at once under the box when a Bangla letter, an emoji, a tab, or a line break gets in. |
| Maximum length | The box stops at 72 characters (`maxLength`). |
| Confirm password | A second box, "Confirm password", compared in the browser only and never sent (the server refuses unknown fields). A cyan "✓ Passwords match" shows as soon as both are the same. "Passwords do not match" shows only after the student leaves the box or presses send, and "Confirm your password" after a send with an empty box. Both boxes are cleared together. It matters here because there is no password reset yet, so a typo at sign up would lock the student out for good. |
| Strength grades | Weak (a rule missing or a wrong character), Fair (every rule, 8 to 11 characters), Good (12 to 15), Strong (16 or more). Graded by length only. |
| Login | Uses none of these rules, the same as the backend, so older accounts still log in. |

### Decision 17 — the department list (19 December 2026)

The backend stores the department as plain text (up to 100 characters) and has no list. `src/lib/departments.ts` holds 15 common department names of Bangladeshi universities, plus "Other", which shows a text box. The full name is saved. The profile page must reuse the same list. The server still accepts any text, so a page must never assume a saved department is one of the list.

### Decision 18 — the custom dropdown (19 December 2026)

Every dropdown of the site uses `src/components/ui/select.tsx`, never the browser's own `<select>`. It follows the "select-only combobox" pattern of the W3C ARIA guide (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/): the box is a real `<button>` with `role="combobox"` that keeps the focus, and `aria-activedescendant` names the highlighted choice. The open list is drawn at the end of `<body>` through React's `createPortal`, so the sliding window of the auth screen cannot clip it, and it always opens downward (at most 256px tall, with its own scrollbar). No package was used.

### Decision 19 — browser autofill and the focus look (19 December 2026)

| Case | What was chosen | Why |
|---|---|---|
| A saved email or password | Login keeps `autoComplete="email"` and `"current-password"`. The sign up email uses `autoComplete="off"`. A box the browser fills is restyled to look like a typed value (`autofill:` classes in `inputClasses()`). | Saved logins and password managers still work. Chrome and Edge otherwise paint a light box that looks like a placeholder. |
| Focus on a text box | One violet border with a soft violet ring. The global cyan outline is made see-through on text boxes only. | A browser always treats a text box as `:focus-visible`, so it would show two borders together |
| Edge's own password eye | Hidden with `[&::-ms-reveal]:hidden` | The form has its own eye button |

### Decision 20 — the automatic refresh after a `401` (19 December 2026)

The access cookie lives 15 minutes, but the refresh cookie lives 7 days. Before this decision, a student looked logged out after 15 minutes, in the middle of reading a group page. Now an expired access cookie is renewed by itself.

| Choice | What was chosen | Why |
|---|---|---|
| Where it lives | One Axios response interceptor in `src/lib/api.ts` | Every request goes through the one client, so no page needs its own refresh code |
| When it runs | After a `401`, `POST /auth/refresh` once, then the first request is repeated once. The repeat carries the mark `isAuthRetry`, so a second `401` never starts another refresh. | One request can never loop |
| Routes that never refresh | `/auth/login`, `/auth/register`, `/auth/logout`, `/auth/refresh` (one fixed list, `NO_REFRESH_PATHS`) | A `401` there means a wrong password or a dead session. A refresh of the refresh would loop forever. One list in one file cannot be forgotten by a new page. |
| Two requests at the same moment | One shared refresh (`refreshPromise`). Every request that gets a `401` while it runs waits for it, then repeats. | A second refresh with the same old cookie looks like a stolen token, and the backend cancels every session |
| Two browser tabs at the same moment | The refresh runs inside a Web Lock (`navigator.locks`, name `studycircle-auth-refresh`), so tabs refresh one after the other. The second tab then sends the new cookie. Without lock support (an old browser, or a page that is not https or `localhost`), the refresh runs without it. | The same reason. Docs: https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API |
| What counts as "the session ended" | Only a `401` from the refresh. A `429`, a `5xx`, or no reply keeps the person logged in, and the page shows its error state. | A busy moment or a server restart must not log people out |
| How the provider learns about it | `api.ts` has one "session ended" slot (`setSessionEndedListener()`). `AuthProvider` fills it. `api.ts` has no React code. | The client stays plain code, and there is exactly one listener |
| What the provider does | Forgets the person. Only a person who was logged in is moved to `/login?next=<the current page>` (Decision 21), with `router.replace()`, and never from `/login` or `/register`. A visitor stays on the page as "logged out". | A visitor has no cookies, so the first `me` and the refresh both give `401`. Moving visitors would break the landing page. `replace` keeps the Back button from returning to a page that would only fail again. |
| `304` on `GET /auth/me` | Left alone | It is a check with the server ("has this changed?"). Axios still gets a normal `200` with the saved body, and a `401` is never served from the saved copy. The backend `Cache-Control: no-store` task stays in Part 9. |
| New request headers | None | The API's CORS allows only `Content-Type` and `Accept`. Any new header would make the browser refuse every request. |

### Decision 21 — the protected pages (19 December 2026)

A student who opens a members-only page while logged out goes to the login, and comes back to that same page after logging in or signing up.

| Choice | What was chosen | Why |
|---|---|---|
| Where the check lives | A nested route group, `src/app/(site)/(protected)/`. Its `layout.tsx` wraps every page inside it in `RequireAuth` (`src/components/require-auth.tsx`). | Any page placed in the folder is protected by itself, so no page can forget the check. The brackets keep the word out of the address. |
| Not Next.js middleware | Middleware (called "proxy" in Next.js 16) is not used | It runs on the frontend server, which has no secret to check the token, and the refresh (Decision 20) happens in the browser. It would send people with an expired access cookie to `/login` for no reason. |
| What the guard shows | `loading`: the shared `LoadingState`. `logged-out`: `LoadingState` while it moves to `/login?next=...` with `router.replace()`. `logged-in`: the page. `error`: the shared `ErrorState` ("Could not check your login") with "Try again", which calls `reload()`. | The page never shows before the check, and neither does the login form. A server that does not answer is not a reason to log someone out. |
| The "come back to" address | `?next=` in the address, with the page's path and its `?` part (the `#` part is dropped) | It survives a reload and a new tab |
| The open redirect check | One helper, `src/lib/safe-redirect.ts`. `readSafeNext()` lets through only a path of this site: it must start with exactly one `/`, have no `\` and no control character, keep the site's own origin when read by the browser's `URL` tool, still start with one `/` after the URL tool cleans `.` and `..` parts, be at most 2048 characters, and not be `/login` or `/register`. Anything else falls back to `AFTER_AUTH_PATH`. | An open redirect is a page that sends people to any address in a link. A crafted link like `/login?next=https://fake-site.com` could send a student to a fake login page right after a real login. Background: https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html |
| Keeping `next` on the auth screen | `addNextParam()` keeps it on the phone switch, the "Sign up" and "Log in" links under the forms, the "Log in instead" link after a `409`, and the `/login?registered=1` fallback | A new student who signs up instead still comes back to the page |
| The page after a login | `getAfterAuthPath(next, role)`: the safe `next` page when it fits the role, or the home of the role (`/dashboard` for a student, `/admin` for the admin). A new account ignores `next` and opens the home page. | An admin is never sent to a student page, and a student is never sent to an admin page. One rule for every way into the app. |
| The test page | `/dev/protected-test` inside the `(protected)` group, "You are logged in as [name]", `404` in a production build | `/dev/cookie-test` must stay open to logged-out people (it has its own login form) |
| Real protection | The server | The guard only decides what the browser shows. Every private API route checks the login cookie itself, so skipping the guard gives no data. |

---

## Part 3. Setup Steps

All commands run in PowerShell. Each step says the folder.

### Step 1 — Prove Git ignores the files before they exist

Run from the repository root:

```powershell
git check-ignore -v frontend/.env.local
```

Expected: `.gitignore:10:.env.*	frontend/.env.local`.

```powershell
git check-ignore -v frontend/node_modules/ frontend/.next/
```

Expected: two lines, one for `node_modules/` and one for `.next/`.

**Note:** the slash at the end of the paths matters. The rules `node_modules/` and `.next/` match folders only. A folder that does not exist yet cannot be recognised as a folder, so without the slash the command prints nothing. That is not a failure.

### Step 2 — Check the version that would be installed

Run from the repository root (reads only, installs nothing):

```powershell
npm view create-next-app version
```

Result on 21 November 2026: `16.4.6`.

### Step 3 — Create the project

Run from the repository root (not inside `frontend/`). The empty `frontend/` folder is used as the target.

```powershell
npx create-next-app@16.4.6 frontend --ts --eslint --no-react-compiler --tailwind --src-dir --app --no-cache-components --import-alias "@/*" --agents-md --no-agent-feedback --use-npm --disable-git
```

Type `y` when npx asks `Ok to proceed?`. No other question appears, because the flags answer them all.

Expected end of the output: `found 0 vulnerabilities`, `Skipping git initialization.`, and `Success! Created frontend at ...`. No install script was blocked.

### Step 4 — Prove there is no nested `.git`

Run from the repository root:

```powershell
Test-Path frontend\.git
```

Expected: `False`.

### Step 5 — Move the app to port 3001

The API uses port 3000. In `frontend/package.json`, two scripts were changed:

| Script | Before | After |
|---|---|---|
| `dev` | `next dev` | `next dev --port 3001` |
| `start` | `next start` | `next start --port 3001` |

`http://localhost:3001` is also the value of `FRONTEND_URL` in `backend/.env`, so CORS allows exactly this address.

### Step 6 — Run, lint, and build

Run from `frontend/`:

```powershell
npm run dev
```

Expected: `Local: http://localhost:3001`. Press `Ctrl + C` to stop.

```powershell
npm run lint
```

Expected: no output (no problems). In Next.js 16 the `lint` script runs `eslint` directly. The old `next lint` command is gone.

```powershell
npm run build
```

Expected: `Compiled successfully`, TypeScript finished, and a route list. Since 19 December 2026: `/`, `/_not-found`, `/dev/cookie-test`, `/dev/states`, `/login`, and `/register`, all `○ (Static)`.

### Step 7 — Check the untracked list and commit the scaffold

Run from the repository root:

```powershell
git status --short --untracked-files=all frontend
```

Expected: 17 scaffold files (`.gitignore`, `AGENTS.md`, `README.md`, `eslint.config.mjs`, `next.config.ts`, `package-lock.json`, `package.json`, five SVG files in `public/`, `favicon.ico`, `globals.css`, `layout.tsx`, `page.tsx`, `tsconfig.json`). Never `.env.local`, `node_modules`, `.next`, or `.git`. `next-env.d.ts` is not listed because `frontend/.gitignore` ignores it.

### Step 8 — Install Axios with an exact version

**Why Axios:** the frontend needs one way to send requests to the API. Axios is set up once with the API address and `withCredentials: true`, so the browser sends the HttpOnly login cookies with every request. The browser's own `fetch` could do the same, but the project plan chose Axios.

**Safety note:** in March 2026 an attacker took over an Axios maintainer's npm account and published two bad versions, `1.14.1` and `0.30.4`. npm removed them within hours. So the version is checked first and pinned exactly.

Run from the repository root:

```powershell
npm view axios version
```

Result on 21 November 2026: `1.21.1` (not one of the bad versions).

Run from `frontend/`:

```powershell
npm install axios@1.21.1 --save-exact
```

Expected: `found 0 vulnerabilities`, no blocked install scripts. `--save-exact` writes `"1.21.1"` without `^`, so npm never moves to a newer version on its own.

Check the diff before the commit (from `frontend/`):

```powershell
git --no-pager diff package.json
```

Expected: one added line, `"axios": "1.21.1"`, in `dependencies`.

### Step 9 — The environment files

| File | Committed? | Content |
|---|---|---|
| `frontend/.env.example` | Yes | `NEXT_PUBLIC_API_URL="http://localhost:3000/api/v1"`, with comments |
| `frontend/.env.local` | **Never** | The same value on a laptop (made with `Copy-Item .env.example .env.local` from `frontend/`) |

**Safety:** every variable whose name starts with `NEXT_PUBLIC_` is copied into the browser code, so anyone who opens the site can read it. Only public values (like the API address) go there. Never a password, a secret, or a token.

**The `.gitignore` trap that was found:** the scaffold's `frontend/.gitignore` has the rule `.env*`. It also hid `.env.example`, and a `.gitignore` inside a folder wins over the root one. The fix was one line right after `.env*`:

```text
!.env.example
```

Check from `frontend/`:

```powershell
git check-ignore -v .env.example .env.local
```

Expected:

```text
frontend/.gitignore:38:!.env.example	.env.example
frontend/.gitignore:35:.env*	.env.local
```

The `!` line means `.env.example` is allowed. `.env.local` stays ignored.

**Note:** Next.js reads env files when `npm run dev` or `npm run build` starts. After a change to `.env.local`, restart the app. The build output shows `Environments: .env.local` when the file was found.

### Step 10 — The Axios file

File: `frontend/src/lib/api.ts`. It exports one client, `api`, that every page and hook imports.

| Setting | Value | Why |
|---|---|---|
| `baseURL` | `NEXT_PUBLIC_API_URL`, with any end slash removed | `api.get('/auth/me')` calls `http://localhost:3000/api/v1/auth/me`. |
| `withCredentials` | `true` | The browser sends and saves the HttpOnly cookies across ports. |
| `headers.Accept` | `application/json` | One of the two headers the API's CORS setup allows. |
| `timeout` | `10_000` (10 seconds) | A page never waits forever when the API is down. |

The file **throws an error at once** when `NEXT_PUBLIC_API_URL` is missing. There is no fallback address, the same rule the backend follows for `FRONTEND_URL`.

The variable is written out in full (`process.env.NEXT_PUBLIC_API_URL`). Next.js replaces that exact text when it builds the browser code. A dynamic lookup would find nothing in the browser.

**Since 19 December 2026** the same file also holds the automatic refresh after a `401` (Decision 20, Step 21).

### Step 11 — The dev-only cookie test page

| File | Job |
|---|---|
| `src/app/(site)/dev/cookie-test/page.tsx` | A server component. It calls `notFound()` when `NODE_ENV` is `production`, otherwise it shows the panel. It also tells search engines not to list the page. |
| `src/app/(site)/dev/cookie-test/cookie-test-panel.tsx` | A client component (`'use client'`). A login form, six buttons (Who am I, Two at once, Refresh, Log out, Show document.cookie, Clear results), and a results list, newest first. Two at once (since 19 December 2026) sends two `GET /auth/me` at the same moment, to test the shared refresh. |

Rules followed in the page:

1. Plain HTML only, no Tailwind classes (UI workflow rule). Only small inline styles for layout and borders.
2. The password is typed into an input field. It is never written in the code, and the field is cleared after each login.
3. Every request runs on a button click, never in `useEffect` (see the StrictMode trap in Part 5).
4. Nothing is printed to the browser console. Replies are shown on the page. The API never puts tokens in JSON, so the replies are safe to show.

Since the automatic refresh, the Refresh and Log out buttons behave the same as before (both routes are on the no-refresh list), but Who am I renews an expired access cookie by itself.

Address: `http://localhost:3001/dev/cookie-test`.

**Production guard check.** From `frontend/`, run `npm run build`, then:

```powershell
npm run start
```

Open `http://localhost:3001/dev/cookie-test`. Expected: the `404` page. Press `Ctrl + C` to stop.

**Tailwind border fix.** Tailwind's reset (Preflight) removes the browser's default borders from inputs and buttons. On the dark background they were invisible. Two inline style objects (`fieldStyle` and `buttonStyle`) give them a one-pixel border again. These are not Tailwind classes.

### Step 12 — The app layout (v2, changed on 19 December 2026)

| File | Job |
|---|---|
| `src/app/layout.tsx` | The root layout: loads Sora and Inter, sets the title template (`%s · StudyCircle`) and the phone bar color, adds the skip link and the `<noscript>` rule for the scroll reveal, and wraps everything in `AuthProvider`. Since 19 December 2026 it has no header, `<main>`, or footer (Decision 14). |
| `src/app/(site)/layout.tsx` | The full header, `<main id="main-content">`, and the full footer, for the normal pages. |
| `src/app/not-found.tsx` | The 404 page, with the full header and footer and a "Go to the home page" button. |
| `src/app/globals.css` | The theme colors and glows (`@theme`), the fonts (`@theme inline`), the page background, the focus outline, and smooth scrolling (only when reduce motion is off). |
| `src/components/site-header.tsx` | A server component: the sticky, full-width header with the logo. |
| `src/components/header-nav.tsx` | A client component: the right side of the header. Logged out: Features, About, FAQ (from 768px), Log in, Sign up. Logged in: Study hub, Find groups, Create group, Join requests, the name chip, and the Log out button from 1024px. Below that, the ☰ menu holds them. |
| `src/components/logout-button.tsx` | A client component: the Log out button (Decision 15). |
| `src/components/site-footer.tsx` | A server component: the logo, Explore and Account link columns, and the copyright line. |
| `src/components/ui/button-styles.ts` | The shared button classes: `primary`, `outline`, `ghost`, in `sm` and `md`, with hover and press states. |

The scaffold's dark-mode rule and its `font-family: Arial` line were removed from `globals.css`. Arial had been hiding the loaded font.

### Step 13 — The shared states (v2)

| File | Job |
|---|---|
| `src/components/ui/loading-state.tsx` | A spinning ring with "Loading...", `role="status"` |
| `src/components/ui/empty-state.tsx` | A title, an optional message, and an optional button (a link or an action) |
| `src/components/ui/error-state.tsx` | A red-tinted card, `role="alert"`, and "Try again" only when the page passes `onRetry` |
| `src/lib/api-error.ts` | `getErrorMessage(error)` reads `message` from the backend's error shape, with plain backup texts. `getErrorStatus(error)` gives the status code. Since 19 December 2026, `getFieldErrors(error)` groups the `errors` list of a `400` reply by field. |
| `src/app/(site)/dev/states/page.tsx` and `states-preview.tsx` | A dev-only preview of every state, `404` in a production build |

### Step 14 — "Who is logged in" (v2)

| File | Job |
|---|---|
| `src/types/user.ts` | `CurrentUser`: exactly the fields of `GET /auth/me` (`id`, `name`, `department`, `academic_year`, `bio`, `role`, `email`) |
| `src/components/auth-provider.tsx` | Asks `GET /auth/me` once when the app opens, shares the answer, and gives `reload()` and `clearUser()`. Since 19 December 2026 it also fills the api client's "session ended" slot (Decision 20). |
| `src/hooks/use-auth.ts` | `useAuth()` reads the shared answer from any client component |

**Checks that passed:** logged out, the header shows Log in and Sign up. Logged in, it shows the links, the name chip, and Log out. With the backend stopped, it falls back to Log in and Sign up. DevTools showed exactly one `me` request on each reload in development.

### Step 15 — The landing page (v2)

`src/app/(site)/page.tsx` replaces the scaffold welcome page. It moved into the `(site)` group on 19 December 2026 and is still `/`. It is a server component; only the buttons (`src/components/landing-actions.tsx`) and the reveal wrappers (`src/components/ui/reveal.tsx`) run in the browser. The page is still `○ (Static)`.

Sections, in order: the hero with a sample group card, How it works, Features, Why StudyCircle (photo), Study your way (two photo cards), For group leaders (sample leader panel), About (the story and the team card), the FAQ, and the final band. Visitors see Sign up and Log in. A logged-in person sees Study hub and Find groups.

The photos and logos live in `frontend/public/images/` and `frontend/public/logos/`. Their sizes and rules are in the design system file.

### Step 16 — Move the pages into route groups (19 December 2026)

Run from the repository root, one at a time. The quotes are needed, because PowerShell treats round brackets as special. `git mv` moves a file and keeps its history.

```powershell
New-Item -ItemType Directory -Path "frontend/src/app/(site)"
```

```powershell
git mv "frontend/src/app/page.tsx" "frontend/src/app/(site)/page.tsx"
```

```powershell
git mv "frontend/src/app/dev" "frontend/src/app/(site)/dev"
```

**Stop `npm run dev` first.** It watches every file, and Windows refuses to rename a folder that a program is using (Part 5). Then delete `.next` before the next build, because the dev server's old type file still points to the old paths (Part 8).

The landing page imports only `@/`, `next/`, and `react` paths, so the move needed no import change.

### Step 17 — The login and sign up screen (19 December 2026)

| File | Job |
|---|---|
| `src/app/(auth)/layout.tsx` | The slim header, `<main>`, and the shared screen inside a `Suspense` (needed because the screen reads `?registered=1` with `useSearchParams`) |
| `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx` | Set the tab titles "Log in" and "Sign up". They draw nothing. |
| `src/components/auth/auth-header.tsx` | The slim header: the logo and an `outline` "← Back to home" button, full width like the landing header |
| `src/components/auth/auth-screen.tsx` | The card: the photo panel (two photos that fade), the slide, the phone switch, the height follow, the redirect of a logged-in person, and the focus move after a switch. `AFTER_AUTH_PATH` lives here. |
| `src/components/auth/login-form.tsx` | The login form |
| `src/components/auth/register-form.tsx` | The sign up form, with the automatic login after a good sign up |
| `src/components/auth/password-field.tsx` | The password box with the eye button |
| `src/components/auth/password-checklist.tsx` | The strength meter and the rules card |
| `src/lib/auth-rules.ts` | The copied backend limits, the two password patterns, `checkPassword()`, `isPasswordAccepted()`, and `getPasswordStrength()` |
| `src/lib/departments.ts` | The department list and the "Other" value |
| `public/images/auth-login.png`, `public/images/auth-register.png` | The two photos of the photo panel (sizes in the design system, Part 9) |

### Step 18 — The shared form pieces (19 December 2026)

| File | Job |
|---|---|
| `src/components/ui/form-field.tsx` | `FormField` (a labelled text box), `FieldLabel` (with the id `<field id>-label`), `FieldMessages`, `inputClasses()` (with the autofill look and the focus ring), `describedBy()`, and `toSentence()`. It moved from `components/auth/` to `components/ui/` with `git mv`, so every form of the site can use it. |
| `src/components/ui/select.tsx` | The custom dropdown (Decision 18) |

### Step 19 — Allow a higher image quality (19 December 2026)

Since Next.js 16, `next/image` makes only quality 75 unless more values are listed. The large auth photos use 90. `frontend/next.config.ts` keeps the scaffold's Turbopack rule for Tailwind (without it no Tailwind class works) and adds:

```ts
images: {
  qualities: [75, 90],
},
```

A short fixed list also stops strangers from asking the server to make many different copies of every photo. Restart `npm run dev` after a change to `next.config.ts`.

### Step 20 — Checks that passed (19 December 2026)

| Check | Result |
|---|---|
| `npm run lint` and `npm run build` | No lint output. The build lists `/login` and `/register` as `○ (Static)`. |
| Slide | Login and sign up slide into each other, the photo fades, the card height follows, and the Back button slides back |
| Tab order | Tab never reaches the hidden form |
| Sign up | `register` `201`, `login` `200`, `me` `200`, then the home page with the name chip and Log out |
| Errors | Empty boxes, the `409` duplicate email with "Log in instead", the wrong login password, the server stopped, and the `429` after six tries all show in the right place |
| Password card and meter | The ticks follow the typing, a Bangla letter shows the red line at once, and the four grades show their own bar colors |
| Logout | `logout` `200`, both cookies gone, the logged-out header |
| A logged-in person on `/register` | A short loading state, then the home page |
| Dropdowns | Open downward with their own scrollbar, follow the page when it scrolls, and work with every key of the ARIA pattern |
| Scrollbars | `document.documentElement.scrollWidth - document.documentElement.clientWidth` and the same for the height both give `0` on `/login` |
| Phones (375px) | No photo, the switch on top, the form fades in, the menu's Log out closes the menu |
| Reduce motion | No slide and no fade |

### Step 21 — The automatic refresh (19 December 2026)

| File | Change |
|---|---|
| `src/lib/api.ts` | The response interceptor, `NO_REFRESH_PATHS`, the shared `refreshPromise`, the Web Lock, the `isAuthRetry` mark (added to Axios's types with a `declare module 'axios'` block, which adds no browser code), and `setSessionEndedListener()` |
| `src/components/auth-provider.tsx` | Fills the "session ended" slot. When the session ends, it forgets the person, and moves a person who was logged in to `/login` with `router.replace()` |
| `src/app/(site)/dev/cookie-test/cookie-test-panel.tsx` | The new Two at once button |

No package was added.

**How to test without a 15-minute wait.** Start the API and the frontend. Open DevTools **in the same tab as the page** (DevTools belongs to one tab only). In **Network**, the record button must be red, **Keep log** ticked, the Filter box empty, and **Fetch/XHR** chosen. Delete cookies in **Application**, then **Cookies**, then `http://localhost:3001` (click a row and press Delete).

| Test | Steps | Expected | Result |
|---|---|---|---|
| A. Expired access cookie | Log in, delete `access_token` only, reload the page | `me` `401`, `refresh` `200`, `me` `200` (or `304`). Still logged in, with a new `access_token`. | ✅ |
| B. Two requests at once | Log in, open `/dev/cookie-test`, delete `access_token`, press Two at once | `me` `401` twice (initiator `cookie-test-panel.tsx`), exactly one `refresh` `200` (initiator `api.ts`), then `me` `200` or `304` twice (initiator `api.ts`). Both results on the page show `200`. | ✅ |
| C1. Refresh fails, logged in | Log in, open `/dev/cookie-test`, delete both cookies, press Who am I | `me` `401`, `refresh` `401`, then the page moves to `/login` with the logged-out header | ✅ |
| C2. Refresh fails, visitor | No cookies at all, open `/` | `me` `401`, `refresh` `401`. The landing page stays, with Sign up and Log in (the "logged out" state, not "error"). | ✅ |
| Lint and build | `npm run lint` and `npm run build` in `frontend/` | No lint output. The same six routes, all `○ (Static)`. | ✅ |

**Safety:** never screenshot the response headers of the `refresh` or `login` rows (the `Set-Cookie` lines hold the tokens), the cookie table with the Value column visible, or the login **Payload** tab.

### Step 22 — The protected pages (19 December 2026)

| File | Job |
|---|---|
| `src/lib/safe-redirect.ts` | `AFTER_AUTH_PATH` (moved here from `auth-screen.tsx`), `NEXT_PARAM`, `readSafeNext()` (the open redirect check), `getAfterAuthPath()`, `addNextParam()`, and `currentPathForNext()` |
| `src/components/require-auth.tsx` | The guard (Decision 21) |
| `src/app/(site)/(protected)/layout.tsx` | Wraps every protected page in the guard |
| `src/app/(site)/(protected)/dev/protected-test/page.tsx` and `protected-test-panel.tsx` | The dev-only test page, plain HTML |
| `src/components/auth/auth-screen.tsx` | Reads `?next=` with `readSafeNext()`, goes there after a login, and keeps it on the phone switch |
| `src/components/auth/login-form.tsx`, `src/components/auth/register-form.tsx` | Keep `next` on their links and on the `registered=1` fallback |
| `src/components/auth-provider.tsx` | The "session ended" move adds the current page as `next` |

No package was added. A page that needs a login goes in `src/app/(site)/(protected)/`. For example, `src/app/(site)/(protected)/dashboard/page.tsx` is `/dashboard`.

**Checks that passed.** Use one tab with DevTools open in it. Delete cookies in **Application**, then **Cookies**, then `http://localhost:3001`.

| Test | Steps | Expected | Result |
|---|---|---|---|
| Lint and build | `npm run lint` and `npm run build` in `frontend/` | No lint output. Seven routes, all `○ (Static)`, now with `/dev/protected-test`. | ✅ |
| T1. A logged-out visit | Delete both cookies, open `/dev/protected-test` | A short loading ring, then `/login?next=%2Fdev%2Fprotected-test`. The test page never shows. | ✅ |
| T2. Back after login | Log in on that screen | `/dev/protected-test` with "You are logged in as" and the name | ✅ |
| T3. Back after sign up | Log out, open `/dev/protected-test`, click Sign up (the address keeps `?next=`), create an account | `/dev/protected-test` with the new name | ✅ |
| T4. Open redirect | Logged in, open `/login?next=https://example.com`, `/login?next=//example.com`, and `/login?next=/..//example.com` | All three land on `/`, never on `example.com`. `/login?next=/dev/protected-test` lands on the test page. | ✅ |
| T5. Server down | Logged in on `/dev/protected-test`, stop the API, reload | The red card "Could not check your login" with Try again, no move to `/login`. After the API starts again, Try again shows the page. | ✅ |
| T6. Session ended mid-use | Logged in on `/dev/cookie-test`, delete both cookies, press Who am I | `me` `401`, `refresh` `401`, then `/login?next=%2Fdev%2Fcookie-test`. After the login, back on the cookie test page. | ✅ |

---

## Part 4. The Cookie Test (21 November 2026)

### How to run it

1. Terminal 1, from `backend/`: `npm run start:dev` (API on port 3000).
2. Terminal 2, from `frontend/`: `npm run dev` (frontend on port 3001).
3. Open `http://localhost:3001/dev/cookie-test`. Always `localhost`, never `127.0.0.1`, because CORS allows only the exact address in `FRONTEND_URL`.
4. Open DevTools with right-click and **Inspect**, or `Ctrl + Shift + I`. On some laptops `F12` is the airplane-mode key, and in Edge `Ctrl + Shift + P` on the page opens Print.
5. Clear old cookies: **Application**, then **Storage** (under Application), then **Clear selected**.
6. Open **Network**, tick **Keep log** (Edge's name for Preserve log), and choose the **All** filter. With Fetch/XHR, the preflight row can be hidden.
7. Log in with `student01@studycircle.test` and the public demo password (typed by hand).

### Results

| Check | What was seen | Result |
|---|---|---|
| Preflight | `login` row, type `preflight`, status `204`. Response headers: `Access-Control-Allow-Origin: http://localhost:3001`, `Access-Control-Allow-Credentials: true`, `Access-Control-Allow-Headers: Content-Type,Accept`, `Access-Control-Allow-Methods: GET,POST,PUT,PATCH,DELETE`, `Vary: Origin` | ✅ |
| Login | `POST /auth/login` status `200`, own data and own email in `data`, no token in the body | ✅ |
| Cookies | `access_token`: path `/`, 15 minutes, HttpOnly, SameSite Lax. `refresh_token`: path `/api/v1/auth`, 7 days, HttpOnly, SameSite Lax. Secure is empty in development. | ✅ |
| `document.cookie` | `(empty)` | ✅ |
| Me | `GET /auth/me` status `200` with own data. No preflight row, because a simple GET with only `Accept` does not need one. | ✅ |
| Refresh | `POST /auth/refresh` status `200`, `data: null`. Expiry times moved: access 13:31:06 → 13:33:56 GMT, refresh 28 Nov 13:16:06 → 13:18:56 GMT. The refresh value changed too. | ✅ |
| Logout | `POST /auth/logout` status `200`, `data: null`. The cookie table is empty after the reload arrow. | ✅ |
| Me after logout | `GET /auth/me` status `401`, `"Please log in to continue"`, `errors: []` | ✅ |

The red error count in DevTools after the last step is expected. The browser logs every `401` reply as an error.

**Safety: never let a token value show in a screenshot.**
- Edge cannot hide the Value column. Drag its border until it shows no letters.
- Selecting a cookie row opens a "Cookie Value" box at the bottom with the full token. Crop it out with `Windows + Shift + S`.
- Never screenshot the response headers of the login or refresh POST. The `Set-Cookie` lines hold the tokens. The preflight headers are safe.
- The login and register requests show the typed password under **Payload** in DevTools. Never screenshot that tab.

---

## Part 5. Known Traps

| Trap | What happens | How the project handles it |
|---|---|---|
| (a) Cookies are not separated by port | On `localhost`, a cookie from any port is visible to every port. Another local app that sets `access_token` could clash with ours. | Clear site data before a test. Only run one app that uses these cookie names at a time. |
| (b) React StrictMode runs effects twice in development | A request inside `useEffect` runs twice. Two refreshes in a row fail, because a refresh token works only once. | `AuthProvider` shares one running `/auth/me` request, so the double-run sends only one, and `api.ts` shares one running refresh. Test requests on the dev pages run only on button clicks. The focus move after a form switch compares with the last form, so the double-run never moves the focus on the first load. |
| (c) The refresh cookie is sent only to `/api/v1/auth` | The browser does not send it to other routes, like `/users/me/profile`. | Correct by design. Only the auth routes need it. |
| `127.0.0.1` instead of `localhost` | A different origin. CORS refuses it and the cookies are not shared. | Always open `http://localhost:3001`. |
| Tailwind Preflight | Inputs and buttons lose their borders and become invisible on a dark page. | Inline border styles on the dev pages. Real pages use the shared form pieces. |
| `.env*` in `frontend/.gitignore` | Hides `.env.example` too. | `!.env.example` right after it (Step 9). |
| The access cookie lives 15 minutes | Every request gives `401` after a pause. | Since 19 December 2026 the shared client refreshes by itself and repeats the request (Decision 20). |
| A visitor sees two red `401` rows | With no cookies, `me` gives `401`, then the refresh gives `401` too. The frontend can never read the HttpOnly cookies, so it cannot skip the refresh. | Expected. One extra request per page load for a visitor. |
| A new request header in `api.ts` | The API's CORS allows only `Content-Type` and `Accept`. A new header makes the browser refuse every request. | Never add a request header (Part 10). |
| An empty Network list during a test | DevTools belongs to one tab only, or the record button is grey. | Open DevTools in the same tab as the page, and check that the record button is red. |
| A typed address shows the loading ring for 1 to 2 seconds | A typed address loads the whole app again, so it asks `/auth/me` first. In `npm run dev` the page is also built the first time it opens. | Expected. The login screen shows the loading ring on purpose, never a flash of the form. A link click inside the app does not reload it, and a production build is much faster. |
| A new page that needs a login outside `(protected)` | The guard never runs, so a logged-out person sees an empty page full of `401` errors. | Put every page that needs a login in `src/app/(site)/(protected)/`. |
| A test page for the refresh still shows `refresh` `200` after "deleting the cookies" | Only `access_token` was deleted, so the session was renewed. | Delete both rows, or use the "Clear all cookies" button above the cookie list. |
| `GET /auth/me` shows `304` in DevTools | The backend adds an ETag, so the browser reuses its saved copy. Axios still gets the full data. | Harmless. A backend task: private replies should send `Cache-Control: no-store` (Part 9). |
| A hydration error after changing files | The page HTML is new, but the browser still runs old JavaScript. | Hard reload with `Ctrl + Shift + R`. If it stays, delete `.next` (Part 7) and restart. |
| The cookie test login does not update the header | The cookie test page does not tell `AuthProvider` about a login. | Reload the page after logging in there. The real login form calls `reload()`. |
| `next/image` `width` and `height` | For a fixed-size image they are the size shown on screen. The file size would send a huge picture. | Logos use the display size. Photos use the file size with `sizes` and `h-auto w-full`, or `fill` with `sizes` for a photo that covers a panel. |
| `overflow-x: hidden` on a page | Breaks the sticky header. | Use `overflow-x-clip` instead. |
| Clicking a `/#section` link when the address already ends with it | The address does not change, so the page does not scroll again. | Expected. Load the page without the `#` part to test a jump link. |
| Windows refuses to rename a folder during `git mv` | "Rename ... failed. Should I try again? (y/n)" | Answer `n`, stop `npm run dev`, close the folder's files in VS Code, and run the command again. |
| A photo replaced under the same name | The old picture still shows. Next.js keeps compressed copies in `.next/cache/images/`, and the browser keeps its own. | Delete `.next`, restart, and hard reload. Better: give a new photo a new name. |
| `overflow-hidden` without `relative` | An element with `position: absolute` inside (for example the `sr-only` texts of the hidden form) is not clipped and stretches the page, which adds scrollbars. | The sliding window has `relative overflow-hidden` (design system, Part 7, rule 6). |
| A text box always counts as `:focus-visible` | The global cyan outline and the violet focus border show together. | Text boxes use one violet border with a ring, and the outline is made see-through on them (Decision 19). |
| Microsoft Edge adds its own password eye | Two eyes in the password box. | `[&::-ms-reveal]:hidden` on the password box. |
| Browser autofill | Chrome and Edge paint a filled box in their own light color, and a saved email can look like a placeholder. | The `autofill:` classes in `inputClasses()`. To remove a saved email from a browser, delete it in the browser's password settings. |
| `useSearchParams` without `Suspense` | The production build stops with a "missing Suspense boundary" error. | The `(auth)` layout wraps the screen in `Suspense`. |
| A dropdown list inside a clipping box | The list is cut off at the box's edge. | The `Select` list is drawn at the end of `<body>` through a portal. |
| "Element type is invalid" for a component that does exist | The dev server still holds old saved files. | Stop `npm run dev`, delete `.next` (Part 7), start again, and press `Ctrl + F5`. |
| The build stops at "Running TypeScript" with errors inside `.next/dev/types/` | The type files that the dev server wrote are broken. | Stop `npm run dev`, delete `.next` (Part 7), and build again. |
| A blocked address in DevTools "Request conditions" stays ticked after a test | Requests fail with "Cannot reach the server" although the API runs. | Untick the line when the test ends. |
| Browser zoom is not 100% during a phone width test | The page looks cut off in the DevTools phone view, although the layout is fine. | Press `Ctrl + 0`, then reload. |

---

## Part 6. Folder Tree (new and changed)

```text
studycircle-peer_study_group_finder/
├── documentation/
│   └── frontend_setups/
│       ├── nextjs/
│       │   ├── nextjs_setup_1_foundation.md     (this file)
│       │   ├── nextjs_setup_2_groups.md
│       │   └── nextjs_setup_3_study_tools.md
│       └── studycircle_design_system.md         (the look of the app)
└── frontend/
    ├── public/
    │   ├── images/                              (three landing photos, two auth photos)
    │   └── logos/                               (StudyCircle and team logos)
    ├── src/
    │   ├── app/
    │   │   ├── (auth)/                          (NEW: the login and sign up frame)
    │   │   │   ├── layout.tsx
    │   │   │   ├── login/
    │   │   │   │   └── page.tsx                 (the tab title only)
    │   │   │   └── register/
    │   │   │       └── page.tsx                 (the tab title only)
    │   │   ├── (site)/                          (NEW: the frame with the full header and footer)
    │   │   │   ├── (protected)/                 (NEW: the pages that need a login)
    │   │   │   │   ├── layout.tsx               (wraps every page inside it in RequireAuth)
    │   │   │   │   ├── groups/page.tsx          (NEW: the search page)
│   │   │   │   ├── groups/new/page.tsx      (NEW: the create group form)
│   │   │   │   ├── groups/[id]/page.tsx     (NEW: the group page)
│   │   │   │   ├── groups/[id]/edit/page.tsx (NEW: the edit group page)
│   │   │   │   ├── requests/page.tsx        (NEW: the student's join requests)
    │   │   │   │   ├── profile/page.tsx         (NEW: the own profile)
    │   │   │   │   ├── users/[id]/page.tsx      (NEW: the public profile)
│   │   │   │   ├── dashboard/page.tsx       (NEW: the study hub)
    │   │   │   │   └── dev/
    │   │   │   │       └── protected-test/      (NEW: the dev-only test page)
    │   │   │   │           ├── page.tsx
    │   │   │   │           └── protected-test-panel.tsx
    │   │   │   ├── layout.tsx
    │   │   │   ├── page.tsx                     (MOVED: the landing page)
    │   │   │   └── dev/                         (MOVED: the dev-only pages)
    │   │   │       ├── cookie-test/
    │   │   │       │   ├── page.tsx
    │   │   │       │   └── cookie-test-panel.tsx (CHANGED: the Two at once button)
    │   │   │       └── states/
    │   │   │           ├── page.tsx
    │   │   │           └── states-preview.tsx
    │   │   ├── icon.svg
    │   │   ├── globals.css
    │   │   ├── layout.tsx                       (CHANGED: fonts, skip link, AuthProvider only)
    │   │   └── not-found.tsx                    (NEW: the 404 page with the full header and footer)
    │   ├── components/
    │   │   ├── auth/                            (NEW)
    │   │   │   ├── auth-header.tsx
    │   │   │   ├── auth-screen.tsx              (CHANGED: the "come back to" page)
    │   │   │   ├── login-form.tsx               (CHANGED: keeps ?next=)
    │   │   │   ├── password-checklist.tsx
    │   │   │   ├── password-field.tsx
    │   │   │   └── register-form.tsx            (CHANGED: keeps ?next=)
    │   │   ├── auth-provider.tsx                (CHANGED: the "session ended" slot, with ?next=)
    │   │   ├── header-nav.tsx                   (CHANGED: the Log out button)
    │   │   ├── landing-actions.tsx
    │   │   ├── logout-button.tsx                (NEW)
    │   │   ├── require-auth.tsx                 (NEW: the guard of the protected pages)
    │   │   ├── hide-on-protected.tsx            (NEW: hides the footer inside the app)
    │   │   ├── groups/                          (NEW: the group page, chat, search, form, members, and editing, Steps 24 to 26, 29, and 30)
    │   │   ├── join-requests/                   (NEW: both sides of join requests, Steps 27 and 28)
    │   │   ├── dashboard/                       (NEW: the study hub pieces, Step 31)
    │   │   ├── files/                           (NEW: the group files tab, Step 32)
    │   │   ├── profile/                         (NEW: both profile pages, Step 33)
    │   │   ├── sessions/                        (NEW: the Sessions tab, Step 34)
    │   │   ├── posts/                           (NEW: the Posts tab, Step 35)
    │   │   ├── site-footer.tsx
    │   │   ├── site-header.tsx
    │   │   └── ui/
    │   │       ├── button-styles.ts
    │   │       ├── confirm-box.tsx                  (NEW: the "Are you sure?" box)
│   │       ├── date-picker.tsx              (NEW: the date field)
    │   │       ├── empty-state.tsx
    │   │       ├── error-state.tsx
    │   │       ├── form-field.tsx               (NEW: the shared field pieces)
    │   │       ├── icons.tsx                    (the shared icons)
    │   │       ├── loading-state.tsx
    │   │       ├── pagination.tsx               (NEW: the shared page numbers)
    │   │       ├── reveal.tsx
    │   │       ├── select.tsx                   (NEW: the custom dropdown)
    │   │       └── tick-box.tsx                 (NEW: the shared tick box)
    │   ├── hooks/
    │   │   ├── use-auth.ts
    │   │   ├── use-group-chat.ts                (NEW)
    │   │   ├── use-group-requests.ts            (NEW)
    │   │   ├── use-join-request.ts              (NEW)
    │   │   ├── use-photo.ts                     (NEW)
    │   │   ├── use-photo-editor.ts              (NEW)
    │   │   ├── use-time-format.ts               (NEW)
    │   │   └── use-refresh-on-return.ts         (NEW)
    │   ├── lib/
    │   │   ├── api.ts                           (the one Axios client, CHANGED: the automatic refresh)
    │   │   ├── api-error.ts                     (CHANGED: getFieldErrors)
    │   │   ├── auth-rules.ts                    (NEW: limits and password rules)
    │   │   ├── departments.ts                   (NEW: the department list)
    │   │   ├── safe-redirect.ts                 (NEW: the open redirect check and ?next= helpers)
    │   │   ├── chat-socket.ts                   (NEW)
    │   │   ├── exam-date.ts                     (NEW)
│   │   ├── group-search.ts                  (NEW)
    │   │   ├── group-form.ts                    (NEW)
    │   │   ├── group-files.ts                   (NEW)
    │   │   ├── join-requests.ts                 (NEW)
    │   │   ├── members.ts                       (NEW)
    │   │   ├── dashboard.ts                     (NEW)
    │   │   ├── session-time.ts                  (NEW)
    │   │   ├── profile.ts                       (NEW)
    │   │   ├── cover-crop.ts                    (NEW)
    │   │   ├── sessions.ts                      (NEW)
    │   │   ├── session-report.ts                (NEW)
    │   │   ├── report-page.ts                   (NEW)
    │   │   ├── pdf.ts                           (NEW)
    │   │   ├── xlsx.ts                          (NEW)
    │   │   ├── posts.ts                         (NEW)
    │   │   └── initials.ts                      (NEW)
    │   └── types/
    │       ├── chat.ts                          (NEW)
    │       ├── dashboard.ts                     (NEW)
    │       ├── group.ts                         (NEW)
    │       ├── group-file.ts                    (NEW)
    │       ├── join-request.ts                  (NEW)
    │       ├── profile.ts                       (NEW)
    │       ├── session.ts                       (NEW)
    │       ├── post.ts                          (NEW)
    │       └── user.ts
    ├── .env.example                             (committed, public values only)
    ├── .env.local                               (never committed)
    ├── .gitignore                               (!.env.example)
    ├── AGENTS.md
    ├── eslint.config.mjs
    ├── next.config.ts                           (CHANGED: images.qualities)
    ├── package.json                             (port 3001, axios 1.23.0, socket.io-client 4.8.4)
    ├── package-lock.json
    ├── README.md
    └── tsconfig.json
```

---

## Part 7. Commands

| Task | Folder | Command |
|---|---|---|
| Start the frontend | `frontend/` | `npm run dev` |
| Lint | `frontend/` | `npm run lint` |
| Production build | `frontend/` | `npm run build` |
| Run the production build | `frontend/` | `npm run start` |
| Delete the saved build files (fixes a stuck hydration error, old types after a move, and old photo copies) | `frontend/` | `Remove-Item -Recurse -Force .next` |
| Move a file or folder and keep its history | root | `git mv "old/path" "new/path"` (quotes are needed for a path with round brackets) |
| Check which version would be installed | root | `npm view package_name version` |
| Show the `package.json` changes | `frontend/` | `git --no-pager diff package.json` |
| See which rule ignores a path | root or `frontend/` | `git check-ignore -v path_here` (add `/` at the end for a folder that does not exist yet) |
| Prove there is no nested `.git` | root | `Test-Path frontend\.git` (must say `False`) |
| List every new frontend file | root | `git status --short --untracked-files=all frontend` |
| Make `.env.local` from the example | `frontend/` | `Copy-Item .env.example .env.local` |
| Turn off Next.js telemetry (optional) | `frontend/` | `npx next telemetry disable` |
| Check that nothing sticks out of the page | browser Console | `document.documentElement.scrollWidth - document.documentElement.clientWidth` (must be `0`) |
| Run the frontend tests | `frontend/` | `npm run test` |
| Check the packages of the live site | `frontend/` | `npm audit --omit=dev` |
| Open the login and sign up screen | browser | `http://localhost:3001/login` and `http://localhost:3001/register` |

---

## Part 8. Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| The page throws `NEXT_PUBLIC_API_URL is missing` | `frontend/.env.local` is missing, or the app was not restarted after it was made. | Copy it from `.env.example`, then restart `npm run dev`. |
| A test result says `status no reply` | The API is not running, or the browser blocked the reply because of CORS. | Start the API on port 3000. Check that the page is opened as `http://localhost:3001`, not `127.0.0.1`. Look for a CORS error in the Console. |
| `/auth/me` gives `401` right after a login | Old cookies clash, or the refresh cookie was cancelled. An expired access cookie alone is renewed by itself. | Clear site data, then log in again. |
| Refresh gives `401` | The refresh token was already used, or the person logged out. | This is the rule working. Log in again. |
| Network shows two `refresh` rows for one moment | The shared refresh did not work, because a request did not go through the shared client. | Check that every request uses `api` from `src/lib/api.ts`, never a new Axios client. |
| Logged out in every tab after reloading two tabs together | Two tabs sent the same old refresh cookie. The Web Lock stops this in current browsers on `localhost` or https. | Check that the page is opened as `http://localhost:3001`. Log in again. |
| After a login, the app goes to `/` instead of the page that was asked for | `?next=` is missing, or `readSafeNext()` refused it (another site, `//`, a backslash, `/login`, or `/register`). | Check the address of the login screen. A safe value looks like `?next=%2Fdev%2Fprotected-test`. |
| A protected page shows the error card "Could not check your login" | The API did not answer `GET /auth/me`. | Start the API, then press Try again. |
| A person is sent to `/login` while using the site | The refresh answered `401`: the session ended (7 days passed, a logout in another tab, a cancelled token, or a suspended account). | Correct. Log in again. |
| `git check-ignore` prints nothing for `node_modules` or `.next` | The folder does not exist yet, and the rule matches folders only. | Add a `/` at the end of the path. |
| Inputs or buttons are invisible | Tailwind Preflight removed their borders. | Use the shared form pieces, or give them a border. |
| `F12` turns on airplane mode | A laptop function key. | Use `Ctrl + Shift + I`, `Fn + F12`, or right-click and Inspect. |
| `Ctrl + Shift + P` opens Print | The page had focus, not DevTools. | Click inside DevTools first, or use the `+` in the DevTools top bar to open a panel. |
| `Slow filesystem detected` in the dev output | Usually Windows antivirus scanning the D: drive, or a hard disk. | Harmless. Adding the project folder to the antivirus exclusions can help. |
| `LF will be replaced by CRLF` warning | Windows line endings. | `frontend/.gitattributes` and `backend/.gitattributes` set LF (Step 143). |
| `/dev/cookie-test` or `/dev/states` shows `404` | The app runs as a production build (`npm run start`). | Correct. Use `npm run dev`. |
| `Hydration failed because the server rendered HTML didn't match the client` | Old JavaScript in the browser after a file change, or a browser extension that changes pages. | `Ctrl + Shift + R`. Then delete `.next` and restart. Then try an InPrivate window. |
| The page looks pure black, not navy | The scaffold's dark-mode rule is still in `globals.css`. | Use the v2 `globals.css`. |
| A photo or logo shows a broken image icon | The file name in `public/` does not match the code exactly. | Check the name and the folder (`public/images/` or `public/logos/`). Windows can hide endings and save `name.png.png`. |
| A header link shows `404` | The page behind it is planned, not built yet (Decision 12). | Expected until that page exists. |
| The build fails with `.next/dev/types/validator.ts ... Cannot find module '../../../src/app/dev/...'` | The dev server's old type file still points to a page that was moved. | Stop `npm run dev`, delete `.next`, and build again. |
| `git mv` says "Rename ... failed. Should I try again?" | A program (often `npm run dev` or VS Code) is using the folder. | Answer `n`, stop the program, and run the command again. |
| A new photo still shows the old picture | Saved copies under the old address (Part 5). | Delete `.next`, restart, hard reload. |
| The photo looks blurry | A tall panel zooms the photo, or the quality is 75. | Use a photo with the panel's shape, `quality={90}` (allowed in `next.config.ts`), and the real display width in `sizes`. |
| Scrollbars on `/login` although the form fits | An absolute element escapes a clipping box that is not `relative`. | Check the numbers with the Console command in Part 7, then add `relative` to the clipping box. |
| Two eyes in the password box | Microsoft Edge's own eye. | `[&::-ms-reveal]:hidden` (Part 5). |

---

## Part 9. Notes for Later

1. **Dev-only pages (done, 1 January 2027).** They were deleted (Decision 70). The `(protected)/layout.tsx` file stays.
2. **Automatic refresh (done, 19 December 2026).** Built in `src/lib/api.ts` (Decision 20, Step 21).
3. **Protected pages (done, 19 December 2026).** Built with the `(protected)` route group (Decision 21, Step 22).
4. **The dashboard (done, 25 December 2026).** Built as the study hub (Decision 32, Step 31).
5. **Password reset.** Planned as its own piece: on the backend, email sending, a reset token table (hashed, about 30 minutes), `POST /auth/forgot-password` (always the same answer, so nobody learns which emails exist) and `POST /auth/reset-password` (the same password rules as register, and every refresh token cancelled); on the frontend, a "Forgot password?" link under the login password and two small pages in the `(auth)` group. No link is shown until it works.
6. **ESLint 9 warning.** npm says `eslint@9.39.5` is no longer supported. Checked again on 1 January 2027: it stays, because some plugins of `eslint-config-next` do not support ESLint 10 yet.
7. **`X-Powered-By: Express` (done, 1 January 2027).** The header is turned off (Step 141).
8. **`Cache-Control: no-store` (done, 1 January 2027).** Every API reply sends `private, no-store` (Step 141).
9. **Root `.gitignore` (done, 1 January 2027).** The line that matched nothing was removed.
10. **Line endings (done, 1 January 2027).** See Step 143.
11. **Telemetry.** Next.js collects anonymous usage data. Turn it off with `npx next telemetry disable` if the team prefers.
12. **Network address.** `npm run dev` also listens on the laptop's Wi-Fi address (for example `192.168.x.x:3001`). Other devices on the same Wi-Fi could open it. The API's CORS still allows only `http://localhost:3001`, so cookies would not work from there. Such a page is also not secure, so the Web Lock between tabs would not run there.
13. **Cache Components and React Compiler** are off. Turn them on later only on purpose, and record it in this file.
14. **The Features card "Group chat and files"** is now true: both are built.
15. **Unused scaffold files (done, 1 January 2027).** They were deleted (Step 143).
16. **Commit message rule (done, 26 December 2026).** The first line of a commit message ends with a period. `git_commit_guide.md` and the project instructions now say the same.
17. **The auth photos are PNG files.** Next.js serves smaller copies, but the files in the repository are large. They could be saved as JPG later, with a new name (Part 5).
18. **Frontend tests (started, 1 January 2027).** See Decision 70. The keyboard handling of `select.tsx` and the auth hook have no tests yet.
19. **npm audit (done, 1 January 2027).** `frontend` shows 0 warnings.
20. **The message for a closed group (done, 26 December 2026).** Approving a request in a group that is not active now answers `409` "This group is not open". A group that is really full still gives "This group is full". The frontend also turns "Approve" off first.
21. **Join request tests.** `use-group-requests.ts`, `use-join-request.ts`, and the request card are good candidates for Jest tests.
22. **Edits to archived groups (done, 26 December 2026).** `PATCH /groups/:id` now refuses an archived group with `409` "An archived group cannot be edited". The frontend also hides the form.
23. **Member and edit tests.** `lib/members.ts`, the member row, and the checks and `PATCH` body in `lib/group-form.ts` are good candidates for Jest tests.
24. **Profile tests.** `lib/profile.ts` (`checkPhoto`, `getProfileItems`), the math in `lib/cover-crop.ts`, and the words of the comparison in `you-and-them.tsx` are good candidates for Jest tests.
25. **Session edits after the end time (done, 26 December 2026).** The API now refuses `PATCH /sessions/:id` with `409` after a session has ended. The frontend also hides "Edit".
26. **Closing or archiving a group.** The backend routes are built (26 December 2026): `POST /groups/:id/close`, `/archive`, and `/reopen`, for the leader only. The frontend has no button yet.
27. **Ideas for the group card.** A "Copy link" button, a "Close group" button (the route is ready, see note 26), and a new card style.
28. **Session and post tests.** `completeLink()`, the time and length readers in `time-clock.tsx`, `lib/xlsx.ts`, `lib/pdf.ts`, `lib/session-report.ts`, and the post age words are good candidates for Jest tests.

---

## Part 10. Rules to Never Forget

- Never create a nested `.git` inside `frontend/`. Use `--disable-git` when scaffolding.
- `.env.local` is never committed. Only `.env.example`, with public or fake values.
- `NEXT_PUBLIC_` values are public. Never put a secret in them.
- All API calls go through `src/lib/api.ts`. Never call the API with a hand-written address in a page.
- Never make a second Axios client. The shared refresh works only when every request uses `api`.
- Never add a request header in `src/lib/api.ts` or in a request. The API's CORS allows only `Content-Type` and `Accept`.
- Never call `POST /auth/refresh` from a page. The shared client refreshes by itself.
- Every page that needs a login goes in `src/app/(site)/(protected)/`. Never write a login check inside a page.
- Read `?next=` only through `readSafeNext()` or `getAfterAuthPath()` from `src/lib/safe-redirect.ts`. Never move to a raw `next` value.
- Never read, store, or log a token in the frontend. Tokens live only in HttpOnly cookies. No `localStorage`, no JSON, no console, no screenshot.
- Never store, log, or put a password in the address. It lives only in the form's React memory and is cleared after use and when its form is switched off.
- Read "who is logged in" only with `useAuth()`. Never call `/auth/me` again in a page. The one exception is the chat reconnect in `use-group-chat.ts` (Decision 23).
- Never use a Next.js proxy or rewrite to hide the two ports. The cookies are proven to work across ports.
- Open the app as `http://localhost:3001`, never `127.0.0.1`.
- Pin new packages to an exact, checked version. Check the `package.json` diff before every commit.
- Real pages follow the UI workflow: blueprint, then design. The skeleton step may be skipped on purpose, as it was for the login and sign up screen.
- Every page that loads data uses `LoadingState`, `EmptyState`, and `ErrorState`.
- Every list with pages uses `Pagination` from `src/components/ui/pagination.tsx`.
- `localStorage` holds no private data. The account note is only an id number or `out`, and the time format is only `12` or `24`.
- Every text box uses `FormField` (or the shared field pieces), and every dropdown uses `Select`. Never a raw `<input>` style or a browser `<select>` in a page.
- The password rules and field limits come only from `src/lib/auth-rules.ts`, and they must stay exact copies of the backend rules.
- A new normal page goes in the `(site)` group. Only login, sign up, and the later password reset pages go in the `(auth)` group.
- Colors, fonts, buttons, cards, and fields come only from the design system (`studycircle_design_system.md`). Never a new color code inside a page.

---

## Decision 64 and Step 52 — Shared buttons, icons, the name chip, and the landing page (1 January 2027)

**What problem this solves:** the same action looks the same on every page, so a student learns it once while finding or managing a study group.

| Question | Decision |
|---|---|
| Short buttons | `flatButtonStyles()` in `components/ui/button-styles.ts`: smaller corners and a colored icon. Tall buttons stay round. The buttons of the group top card stay round too |
| Drawings | One drawing for one meaning, all in `components/ui/icons.tsx`. No typed marks such as a check or an arrow |
| Closing a popup or a drawer | `components/ui/close-button.tsx`: a gray cross with no border |
| Name chip in the header | A violet line runs round it at one steady speed, on hover, on keyboard focus, and on `/profile`. The rules are `.chip-ring` in `app/globals.css` |
| Log out in the header | It has a border, like the other header buttons |
| Landing page | The text was matched to the built features. "How it works" and the features use `components/landing/pattern-card.tsx`. The example cards are `group-demo-card.tsx` and `demo-cards.tsx`. The footer was redrawn |

**Check it:** move the mouse over the name chip, then open `/profile`. With animations turned off on the computer, the chip shows a still ring. Run `npm run lint` and `npm run build` in `frontend/`.

---

## Decision 68 and Step 143 — The progress bar, the tab icon, and clean-ups (1 January 2027)

**What problem this solves:** a student sees at once that the next page is loading, and finds the StudyCircle tab among many.

| Part | Rule |
|---|---|
| Top progress bar | `components/ui/top-progress-bar.tsx`, added once in `app/layout.tsx`. A thin violet bar on every page. It never blocks a click |
| When it starts | `src/instrumentation-client.ts` (a file name fixed by Next.js) sends the signal when the path changes |
| Tab icon | `src/app/icon.svg`. Next.js links it by itself. `favicon.ico` was deleted |
| Unused files | The five scaffold SVG files in `public/` were deleted |
| Line endings | `frontend/.gitattributes` saves text files with LF |
| Axios | `1.23.0` (exact). Install with `npm install axios@1.23.0 --save-exact` |

**ESLint:** it stays on version 9, because the React, import, and accessibility plugins of `eslint-config-next` do not support version 10 yet.

**Check it:** click between pages and watch the top of the window, then look at the tab icon. Run `npm run lint` and `npm run build` in `frontend/`.

---

## Decision 70 and Step 149 — Frontend tests, and the dev-only pages removed (1 January 2027)

**What problem this solves:** a change that breaks login or the group list pages is caught before a student sees it.

| Question | Decision |
|---|---|
| Test tool | Jest with `next/jest`, a pretend browser (`jsdom`), and Testing Library |
| Where tests live | Next to the file, as `name.test.ts` or `name.test.tsx` |
| First tests | The open redirect check, the password rules, the token refresh in `api.ts`, `Pagination`, and the time zone formatting |
| Time zone in tests | Fixed to `Asia/Dhaka`, so the results are the same on every computer |
| Dev-only pages | `/dev/cookie-test`, `/dev/states`, and `/dev/protected-test` are deleted |

Run in the **frontend** terminal:

```
npm install --save-dev jest jest-environment-jsdom @types/jest @testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event
```

`jest.config.mjs` and `jest.setup.ts` are in `frontend/`, and `package.json` has the script `"test": "jest"`. The setup file gives the tests a made-up API address, so no test calls the real server.

**Check it:** `npm run test` (84 tests in 5 suites on 1 January 2027), `npm run lint`, and `npm run build`. If the build names a deleted page under `.next/dev/types/`, delete the `.next` folder and build again.

---

## Change Log

> This change log comes from the old single file. In it, "this file" means that old file.

| Version | Date | Change |
|---|---|---|
| v1 | 21 November 2026 | First version. Scaffold with `create-next-app` 16.4.6 and the chosen flags, port 3001, Axios 1.21.1 with `withCredentials`, the env files and the `.env.example` fix, the dev-only cookie test page, and the cookie test results (all five checks passed). |
| v2 | 18 December 2026 | The app layout (header, footer, skip link, theme, fonts), the shared loading, empty, and error states with the error message helper, "who is logged in" (`AuthProvider` and `useAuth()`, one shared request), the landing page with its nine sections and the scroll reveal, the dev-only states preview, Decisions 9 to 13, new traps and troubleshooting rows, and the link to the new design system file. Removed the old progress tracker references from the header, Decision 7, and Part 9. No package added. |
| v2 (edit) | 19 December 2026 | The login and sign up screen at `/login` and `/register` (Decisions 15 to 17, Step 17), the logout button, the route groups `(site)` and `(auth)` with the 404 page (Decision 14, Step 16), the shared form pieces and the custom dropdown (Decisions 18 and 19, Step 18), `images.qualities` in `next.config.ts` (Step 19), the checks (Step 20), new traps, troubleshooting rows, commands, notes, and rules, and the new folder tree. No package added. |
| v2 (edit) | 23 December 2026 | The group page at `/groups/[id]` (Decision 22), the live group chat (Decision 23), no footer on protected pages (Decision 24), `socket.io-client` 4.8.4 (Step 23), the files and checks (Step 24), a new trap, the npm audit note, and the new files in the folder tree. |
| v2 (edit) | 19 December 2026 | The automatic refresh after a `401` (Decision 20, Step 21): one shared refresh, a Web Lock between tabs, the no-refresh list, only a `401` from the refresh ends the session, and the "session ended" slot in `AuthProvider`. The protected pages (Decision 21, Step 22): the `(protected)` route group with the `RequireAuth` guard, the "come back to" page in `?next=` with the open redirect check in `src/lib/safe-redirect.ts` (where `AFTER_AUTH_PATH` now lives), and the dev-only `/dev/protected-test` page. The cookie test page got the Two at once button. The browser tests of both parts, new traps, troubleshooting rows, commands, notes, and rules, and the new folder tree. No package added. |
| v2 (edit) | 24 December 2026 | The search page at `/groups` (Decision 25, Step 25), the custom date field (Decision 26), the `/groups/new` stand-in, a new troubleshooting row, and the new files in the folder tree. No package added. |
| v2 (edit) | 24 December 2026 | The create group form at `/groups/new` (Decision 27, Step 26), the text area with a counter, new date field settings, and the new files in the folder tree. No package added. |
| v2 (edit) | 24 December 2026 | Join requests: the student side (Decision 28, Step 27) with `/requests`, and the leader side (Decision 29, Step 28) with the "Requests" tab. The "Join requests" header link, the 1024px menu rule, a new trap, two notes, and the new files in the folder tree. No package added. |
| v2 (edit) | 24 December 2026 | Leave, remove, and hand over (Decision 30, Step 29), and the edit group page (Decision 31, Step 30). The shared confirm box, two notes, and the new files in the folder tree. No package added. |
| v2 (edit) | 25 December 2026 | The study hub at `/dashboard` (Decision 32, Step 31), the shared pagination and new header links (Decision 33), `AFTER_AUTH_PATH` changed to `/dashboard`, one rule, and the new files in the folder tree. No package added. |
| v2 (edit) | 25 December 2026 | The group files tab (Decisions 34 and 35, Step 32) with upload of up to 10 files, ZIP, download, and deleting one or several, the file type icons, the `test_files/` folder, and the same account in every tab (Decision 36). No package added. |
| v2 (edit) | 25 December 2026 | The own profile page at `/profile` and the public profile page at `/users/[id]` (Decisions 37 to 40, Step 33): editing, subjects, photos with cover placement, the completeness ring, suggested groups, the account card, the comparison of two students, and the shared groups. No package added. |
| v2 (edit) | 26 December 2026 | The Sessions tab with the clock, attendance, and PDF and Excel reports (Decisions 41 and 42, Step 34), the Posts tab (Decision 43, Step 35), the shared tick box, the danger confirm box, four members at once on the members card, the scrolling tab bar, a new trap, four notes, and the new files in the folder tree. No package added. |

| (none) | 30 December 2026 | Logout asks first and opens a fresh login page. A saved `next` page is used only when it fits the role, and a new account ignores it. |
| (none) | 1 January 2027 | Decision 64 and Step 52: shared buttons and icons, the gray close cross, the name chip line, and the landing page changes. |
| (none) | 1 January 2027 | Decision 70 and Step 149: Jest tests for the frontend, and the dev-only pages removed. |
