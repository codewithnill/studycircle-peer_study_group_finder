# StudyCircle — Next.js Frontend Setup (v2)

**Written:** 21 November 2026 (v1), 18 December 2026 (v2). Edited on 19 December 2026 (the version stays v2): the login and sign up screen, the logout button, the route groups, the shared form pieces, the image quality setting, the automatic refresh after a `401`, and the protected pages were added. Edited on 23 December 2026 (the version stays v2): the group page, the group chat, `socket.io-client`, and the footer rule were added. Edited on 24 December 2026 (the version stays v2): the search page, the custom date field, and the create group form were added. Edited on 24 December 2026 (the version stays v2): join requests were added, for the student and for the leader. Edited on 24 December 2026 (the version stays v2): leaving a group, removing a member, handing over leadership, and the edit group page were added. Edited on 25 December 2026 (the version stays v2): the study hub, the group files tab, and the same account in every tab were added. Edited on 25 December 2026 (the version stays v2): the own profile page and the public profile page were added. Edited on 26 December 2026 (the version stays v2): the Sessions tab with the attendance report, and the Posts tab, were added.
**Scope:** How the Next.js frontend in `frontend/` was created, set up, and checked, and how its shared frame works (layouts, shared states, login state, the automatic refresh, the protected pages, landing page, login and sign up screen, form pieces). This file grows the same way as the backend setup file: when the setup changes, make a new version (v2, v3) and add a row to the change log.
**Status (19 December 2026):** The project runs on `http://localhost:3001`. Lint and the production build pass. The normal pages share the full header and footer, and the login and sign up screen has its own slim header. The header asks `GET /auth/me` once and shows the logged-in or logged-out state, with a working logout button. An expired access cookie is renewed by itself: after a `401`, the shared Axios client calls `POST /auth/refresh` once and repeats the request, so a person stays logged in for the 7 days of the refresh cookie. Every page in the `(site)/(protected)` folder is shown only to a logged-in person: a logged-out person goes to `/login` and comes back to that page after logging in or signing up. The landing page (`/`) and the login and sign up screen (`/login` and `/register`) are built. The cross-port cookie test from v1 still passes. No package was added in v2 or in the 19 December edits.
**Update (23 December 2026):** The group page (`/groups/[id]`) and its live chat are built. One package was added: `socket.io-client` `4.8.4`. Pages that need a login have no footer.
**Update (24 December 2026):** The search page (`/groups`) is built, with a live search and a custom date field. The create group form (`/groups/new`) is built too. No package was added.
**Join requests (24 December 2026):** A student can ask to join a group, follow the answer on `/requests`, and cancel. The leader answers on the **Requests** tab of the group page. No package was added.
**Members and editing (24 December 2026):** A member can leave a group. The leader can remove a member, hand over leadership, and edit the group (`/groups/[id]/edit`). No package was added.
**Study hub (25 December 2026):** The study hub (`/dashboard`) is built and is the page after login. All page lists use one shared pagination, and the header has new links (Decisions 32 and 33, Step 31). No package was added.  
**Group files (25 December 2026):** Members share files on the **Files** tab of the group page (Decisions 34 and 35, Step 32). All open tabs now follow one logged in account (Decision 36). No package was added.
**Profile pages (25 December 2026):** A student can view and edit the own profile at `/profile`, with photos and subjects, and see another student at `/users/[id]` (Decisions 37 to 40, Step 33). No package was added.
**Sessions and posts (26 December 2026):** The group page has a **Sessions** tab, with PDF and Excel attendance reports, and a **Posts** tab (Decisions 41 to 43, Steps 34 and 35). No package was added.
**Related files:** `studycircle_design_system_v1.md` (colors, fonts, buttons, cards, motion, form fields), `backend_setups/nestjs/` (backend setup, CORS, cookies, the register password rule), `studycircle_api_shape_v6.md` (reply shapes), `studycircle_mvp_3_month_plan.md` (roadmap), `studycircle_fixed_values.md` (fixed words).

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
| `axios` | `1.21.1` (exact, no `^`) | The HTTP client. See Step 8. |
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

The cookie test page is **kept as a dev-only page** (option c). It lives at `src/app/(site)/dev/cookie-test/` and answers with `404` in a production build. Any teammate can run the cookie test again in one minute, for example when the deploy setup changes. v2 adds a second dev-only page, `src/app/(site)/dev/states/`, the same way, and a third one, `src/app/(site)/(protected)/dev/protected-test/`, tests the protected pages (Decision 21). Both moved into the `(site)` route group on 19 December 2026 (Decision 14). Their addresses did not change. **All three must be deleted before going live.**

### Decision 8 — where the frontend notes live

A separate, versioned file: `documentation/frontend_setups/nextjs_setup_v2.md` (this file). It mirrors `documentation/backend_setups/`. Each side has its own file, so a team of four gets fewer merge conflicts. Shared facts (ports, CORS, cookie names) point to the backend file instead of being copied. The look of the app has its own file, `studycircle_design_system_v1.md`, in the same folder.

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

The Midnight Neon theme (navy, violet, cyan), dark only, with Sora for headings and Inter for text, and clearly rounded, glowing cards. Every detail is in `studycircle_design_system_v1.md`. All colors live in `globals.css`, inside `@theme`.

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
| The logout button | In the header, after the name chip, and at the bottom of the phone menu. It calls `POST /auth/logout`, then `clearUser()`, then goes to `/`. If the server does not answer, it keeps the person logged in and shows "Retry log out". | The cookies may still be there when the server did not answer, so the app must not pretend the person is logged out |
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
| The page after a login | `getAfterAuthPath(next)`: the safe `next` page, or `AFTER_AUTH_PATH` | One rule for every way into the app |
| The test page | `/dev/protected-test` inside the `(protected)` group, "You are logged in as [name]", `404` in a production build | `/dev/cookie-test` must stay open to logged-out people (it has its own login form) |
| Real protection | The server | The guard only decides what the browser shows. Every private API route checks the login cookie itself, so skipping the guard gives no data. |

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
| Full or not active group | "Approve" is turned off and a note says why. "Reject" still works. | The backend says "This group is full" for a closed group too |
| An old screen | A clear message ("already answered", or full), then the list loads again | The student may cancel, or the last seat may fill |
| More than 10 | "Show more" | Keeps the first view short |
| After an answer | The list, the count, the member count, and the member circles update | No reload needed |
| Real protection | The server checks the leader on every call | Hiding the tab only changes what the browser shows |

### Decision 30 — leave, remove, and hand over (24 December 2026)

A group stays usable when people stop studying together, without help from an admin.

| Choice | What was chosen | Why |
|---|---|---|
| Where | On the members card of the group page | The people are already listed there |
| Leader actions | A "⋯" button on each other member, with "Make leader" and "Remove" | The list stays tidy |
| Long member list | Four members show at once, and the list scrolls inside the card | A group of 30 does not make the page very long |
| "Leave group" | At the bottom of the members card, for every member | It is used rarely, so it stays out of the way |
| Confirm | Every action asks first, in place (`ui/confirm-box.tsx`). The quiet choice comes first and gets the keyboard focus. | No action by mistake |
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
| Times | Bangladesh time, for example "Today, 7:00 PM" (`lib/session-time.ts`) | The database stores UTC |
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
| Time format | A "12-hour" and "24-hour" switch, saved in `localStorage` as `studycircle-time-format` | Each person reads time in the usual way. All times are Bangladesh time. |
| Card | A big start time, day and length, a status chip (days left, "Happening now", "Not marked yet", "Completed", "Cancelled"), and the mode chip | The most needed facts come first |
| Long text | The description shows 2 lines, then "Show more" | One long session does not fill the screen |
| Replies | "I will attend" and "Take back" before the start. "Show who" lists the names, and each name opens that profile. | Members see who is coming |
| Meeting link | "Join meeting" opens an `https` link in a new tab. A pasted Google Meet or Zoom link without `https://` gets it added. | One press to join |
| Leader actions | "+ New session", and a "Manage" menu with "Edit", "Mark as completed", and "Cancel session" | The card stays tidy |
| Time and length | A clock face: drag a dot, or tap a value and type it. A new session starts with 7:00 PM and 60 minutes. | Any time and any length can be chosen, not only a fixed list |
| Editing | "Edit" hides after the end time. A running session shows a warning, because an edit sends no notification. An edit with no change shows "No changes yet." | A leader can still move a late meeting |
| Archived group | Read only | The server refuses every change |

"Edit" is hidden only by the frontend after the end time. The server does not refuse it yet (Part 9).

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
│       ├── nextjs_setup_v2.md                   (this file, replaces v1)
│       └── studycircle_design_system_v1.md      (the look of the app)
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
    │   │   ├── favicon.ico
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
    ├── package.json                             (port 3001, axios 1.21.1, socket.io-client 4.8.4)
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
| Open the cookie test | browser | `http://localhost:3001/dev/cookie-test` (API must run on 3000) |
| Open the states preview | browser | `http://localhost:3001/dev/states` |
| Open the protected test page | browser | `http://localhost:3001/dev/protected-test` (sends a logged-out person to `/login?next=...`) |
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
| `LF will be replaced by CRLF` warning | Windows line endings. The backend has a `.gitattributes` file, the frontend does not yet. | Harmless. See Part 9. |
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

1. **Delete the dev-only pages before going live.** Remove the whole `src/app/(site)/dev/` folder (the cookie test and the states preview) and `src/app/(site)/(protected)/dev/` (the protected test page). Keep the `(protected)/layout.tsx` file.
2. **Automatic refresh (done, 19 December 2026).** Built in `src/lib/api.ts` (Decision 20, Step 21).
3. **Protected pages (done, 19 December 2026).** Built with the `(protected)` route group (Decision 21, Step 22).
4. **The dashboard (done, 25 December 2026).** Built as the study hub (Decision 32, Step 31).
5. **Password reset.** Planned as its own piece: on the backend, email sending, a reset token table (hashed, about 30 minutes), `POST /auth/forgot-password` (always the same answer, so nobody learns which emails exist) and `POST /auth/reset-password` (the same password rules as register, and every refresh token cancelled); on the frontend, a "Forgot password?" link under the login password and two small pages in the `(auth)` group. No link is shown until it works.
6. **ESLint 9 warning.** npm says `eslint@9.39.5` is no longer supported. It came from the Next.js scaffold. Check again when `eslint-config-next` supports a newer ESLint. The scaffold's dev tools (`eslint`, `typescript`, `@types/...`) also use `^` ranges. Every new package is pinned exactly.
7. **`X-Powered-By: Express`.** The API's replies show this header, which tells strangers what server is used. A small backend task.
8. **`Cache-Control: no-store` on private replies.** `GET /auth/me` and other private replies are saved in the browser's cache today (the `304` in Part 5). A small backend task. The automatic refresh does not depend on it.
9. **Root `.gitignore`.** It has the line `.next-env.d.ts` (with a leading dot), which matches nothing. The real file `next-env.d.ts` is already ignored by `frontend/.gitignore`, so nothing leaks. The root line can be fixed or removed in a small chore commit.
10. **Line endings.** The frontend has no `.gitattributes` file. Consider copying the backend's rule so every teammate gets the same line endings.
11. **Telemetry.** Next.js collects anonymous usage data. Turn it off with `npx next telemetry disable` if the team prefers.
12. **Network address.** `npm run dev` also listens on the laptop's Wi-Fi address (for example `192.168.x.x:3001`). Other devices on the same Wi-Fi could open it. The API's CORS still allows only `http://localhost:3001`, so cookies would not work from there. Such a page is also not secure, so the Web Lock between tabs would not run there.
13. **Cache Components and React Compiler** are off. Turn them on later only on purpose, with a new version of this file.
14. **The Features card "Group chat and files"** is now true: both are built.
15. **Unused scaffold files.** `public/next.svg`, `public/vercel.svg`, and the other scaffold SVG files are no longer used. They can be removed in a small chore commit.
16. **Commit message rule.** `git_commit_guide.md` says "no period at the end of the message", but the project instructions say the first line must end with a period. The team should pick one and fix the other document.
17. **The auth photos are PNG files.** Next.js serves smaller copies, but the files in the repository are large. They could be saved as JPG later, with a new name (Part 5).
18. **Frontend tests.** The password rules in `auth-rules.ts`, the keyboard handling of `select.tsx`, the refresh logic in `api.ts` (one shared refresh, the no-refresh list, only a `401` ends the session), and the open redirect cases of `readSafeNext()` (for example `//evil.com`, `/\evil.com`, `/..//evil.com`, and a tab inside the value) are good first candidates for Jest tests, next to the auth hook.
19. **npm audit (23 December 2026).** Two warnings: `cross-spawn` (critical) and `minimatch` under `@typescript-eslint/typescript-estree` (low). Neither comes from `socket.io-client`. Check them in a separate task, and do not run `npm audit fix` without reading what it changes.
20. **The message for a closed group.** Approving a request in a group that is not active answers `409` "This group is full". The frontend turns "Approve" off first, but the backend message should be fixed in a small backend task.
21. **Join request tests.** `use-group-requests.ts`, `use-join-request.ts`, and the request card are good candidates for Jest tests.
22. **Archived groups can still be changed by the API.** `PATCH /groups/:id` does not refuse an archived group. The frontend hides the form. A small backend task.
23. **Member and edit tests.** `lib/members.ts`, the member row, and the checks and `PATCH` body in `lib/group-form.ts` are good candidates for Jest tests.
24. **Profile tests.** `lib/profile.ts` (`checkPhoto`, `getProfileItems`), the math in `lib/cover-crop.ts`, and the words of the comparison in `you-and-them.tsx` are good candidates for Jest tests.
25. **Session edits after the end time.** The frontend hides "Edit", but the API still accepts `PATCH /sessions/:id`. A small backend task.
26. **Closing or archiving a group.** No route lets a leader do it by hand. It needs a team decision, a backend route, and a button.
27. **Ideas for the group card.** A "Copy link" button, a "Close group" button (needs note 26 first), and a new card style.
28. **Session and post tests.** `completeLink()`, the time and length readers in `time-clock.tsx`, `lib/xlsx.ts`, `lib/pdf.ts`, `lib/session-report.ts`, and the post age words are good candidates for Jest tests.

---

## Part 10. Rules to Never Forget

- Never create a nested `.git` inside `frontend/`. Use `--disable-git` when scaffolding.
- `.env.local` is never committed. Only `.env.example`, with public or fake values.
- `NEXT_PUBLIC_` values are public. Never put a secret in them.
- All API calls go through `src/lib/api.ts`. Never call the API with a hand-written address in a page.
- Never make a second Axios client. The shared refresh works only when every request uses `api`.
- Never add a request header in `src/lib/api.ts` or in a request. The API's CORS allows only `Content-Type` and `Accept`.
- Never call `POST /auth/refresh` from a page. The shared client refreshes by itself. The cookie test page is the only exception.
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
- Colors, fonts, buttons, cards, and fields come only from the design system (`studycircle_design_system_v1.md`). Never a new color code inside a page.

---

## Change Log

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
