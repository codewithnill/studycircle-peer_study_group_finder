# StudyCircle — Design System

**What this file is for:** the look of the frontend (colors, fonts, parts, and page rules). Read it before building or styling any page.

**Last change (1 January 2027):** added the top progress bar and the tab icon (Part 35), and times show in the viewer's own zone (Parts 12, 15, and 23). Before that (1 January 2027): button, icon, menu, and popup rules, plain subject chips, the name chip line, and the new group, search, profile, and admin looks (Part 34, and Parts 3, 5, 12, 14, 16, 18, 19, 21, 22, 24, and 30). The group top card no longer has member circles (Parts 5, 14, and 29). Before that (30 December 2026): one popup style for every question (Part 30), icons in menus and member actions, the sort list of the reports table, and the report notice. Before that (29 December 2026), added the tooltip, the confirm popup, the messages list, the notifications page, and the account pages (Parts 29 to 33), and updated the chat window (Part 15) and the sessions (Part 23). Before that (29 December 2026), added the contact section (Part 28). Before that (29 December 2026), added message cards (Part 25), the admin moderation and activity parts (Part 26), session reviews (Part 27), and the new chat design (Part 15). Before that (26 December 2026), this file was renamed from `studycircle_design_system_v1.md` and stopped using version numbers. The text below that names v1 is history.

**Written:** 18 December 2026 (v1). Edited on 19 December 2026 (no rule changed, the version stays v1): the form parts (Part 12), the auth screen (Part 13), the auth photos (Part 9), and the slide and fade motions (Part 7) were added. Edited on 23 December 2026 (the version stays v1): two letter name circles, the menu and chat icons, the footer rule, the group page card (Part 14), and the chat window (Part 15) were added. Edited on 25 December 2026 (the version stays v1): the group files parts (Part 21) were added. Edited on 24 December 2026 (the version stays v1): the custom date field (Part 12), the search page (Part 16), and the create group form parts (Parts 4 and 12) were added. Edited on 24 December 2026 (the version stays v1): join requests (Part 17) were added. Edited on 24 December 2026 (the version stays v1): the confirm box, the member actions, and the edit group parts (Part 18) were added. Edited on 25 December 2026 (the version stays v1): the study hub page (Part 19), the shared pagination (Part 20), the second button of the empty state, and the plus icon were added. Edited on 25 December 2026 (the version stays v1): the profile pages (Part 22) were added. Edited on 26 December 2026 (the version stays v1): the shared tick box (Part 12), the sessions parts (Part 23), and the posts parts (Part 24) were added.
**Scope:** The look and feel of the StudyCircle frontend: colors, fonts, buttons, cards, chips, glows, motion, images, form fields, and the rules that keep every page the same. Read this before building or styling any page.
**Related files:** `nextjs/nextjs_setup_1_foundation.md`, `nextjs/nextjs_setup_2_groups.md`, and `nextjs/nextjs_setup_3_study_tools.md` (frontend setup and code structure).

> **What this file is:** one place that lists every visual choice, so every page looks like part of the same app, and any teammate can build a new page without guessing.
> **Golden rule:** never invent a new color, radius, or button style inside a page. Use the theme names and the shared helpers below. If something new is truly needed, add it here and in `globals.css` first.

---

## Part 1. The Theme: Midnight Neon

A dark, modern theme with violet and cyan "neon" accents. It feels a little like a gaming launcher, but stays calm and easy to read, because students read and type a lot.

**Dark only for now.** There is no light theme yet. All colors live in one place, so a light theme can be added later.

### Colors

All colors are defined once, in `frontend/src/app/globals.css`, inside `@theme`. Tailwind turns each name into classes, for example `--color-surface` becomes `bg-surface`, `text-surface`, and `border-surface`.

| Name | Code | Class example | Used for |
|---|---|---|---|
| `background` | `#0b1020` | `bg-background` | The page background (deep navy) |
| `surface` | `#141a2e` | `bg-surface` | Cards, panels, menus |
| `surface-raised` | `#1b2340` | `bg-surface-raised` | A box inside a card, chips, small frames |
| `line` | `#2a3352` | `border-line` | Thin borders and divider lines |
| `foreground` | `#e6e9f5` | `text-foreground` | Main text (soft white) |
| `muted` | `#9aa3c0` | `text-muted` | Second text: notes, card text, footer |
| `primary` | `#8b5cf6` | `border-primary` | Brand violet: borders, glows, highlights |
| `primary-strong` | `#7c3aed` | `from-primary-strong` | Deep violet: the start of the button gradient |
| `electric` | `#2563eb` | `to-electric` | Electric blue: the end of the button gradient |
| `accent` | `#22d3ee` | `text-accent` | Neon cyan: labels, icons, the "Online" chip, focus outline |
| `danger` | `#f87171` | `text-danger` | Errors only |

**Readability rules (contrast):**
1. White text sits only on `primary-strong` or `electric`, never on bright `primary` violet or `accent` cyan. White on bright cyan is very hard to read.
2. `accent` cyan is fine as text on dark backgrounds (labels, chips, icons), but never as a background behind text.
3. Red (`danger`) means "something is wrong" and nothing else.

**Soft tints:** a slash adds see-through, for example `bg-primary/10` (10% violet) or `border-accent/40` (40% cyan). Use tints instead of new colors.

**To change the colors later** (for example to match a new logo): change only the codes in `@theme`. Every page updates by itself.

### The page background

The `body` has the navy color plus two soft lights near the top: violet on the left and cyan on the right (set in `globals.css`, `@layer base`). This gives the neon feel without hurting readability.

### Glows

| Name | Class | Used for |
|---|---|---|
| `glow` | `shadow-glow` | A soft violet glow around primary buttons, sample cards, and bands |
| `glow-accent` | `shadow-glow-accent` | A cyan glow (kept for later use; buttons no longer change glow on hover) |

A larger, softer glow behind a sample card or a photo is a blurred gradient box:

```tsx
<div aria-hidden="true" className="absolute -inset-4 rounded-3xl bg-linear-to-br from-primary/30 to-accent/20 blur-2xl" />
```

The parent needs `relative`, and the card on top needs `relative` too, so it sits above the light.

---

## Part 2. Fonts

Both fonts load through `next/font/google` in `layout.tsx`. No npm package is needed. Next.js downloads them at build time and serves them from the site itself.

| Font | Class | Used for |
|---|---|---|
| **Sora** | `font-display` | Headings, buttons, numbers, the name chip initials |
| **Inter** | `font-sans` (the default) | All normal text: paragraphs, labels, chips, forms |

**Sizes used so far:**

| Element | Classes |
|---|---|
| Page title (h1) | `font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl` |
| Section title (h2) | `font-display text-3xl font-bold tracking-tight` (add `sm:text-4xl` for big sections) |
| Card title (h3) | `font-display text-lg font-semibold` (or `text-xl` for photo cards) |
| Section label (above a title) | `text-xs font-semibold uppercase tracking-wider text-accent` |
| Body text | `text-muted` (add `text-lg` under a page title) |
| Card text | `text-sm leading-relaxed text-muted` |

**Gradient text** (only for one or two important words, like "study group" or "StudyCircle"):

```tsx
<span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">study group</span>
```

---

## Part 3. Buttons

Every button uses the shared helper in `frontend/src/components/ui/button-styles.ts`. Never write button classes by hand.

```tsx
import { buttonStyles } from "@/components/ui/button-styles";

<Link href="/register" className={buttonStyles({ variant: "primary" })}>Sign up</Link>
<button type="button" className={buttonStyles({ variant: "outline", size: "sm" })}>Cancel</button>
```

It returns class names, so it works on both `<Link>` and `<button>`.

### Variants

| Variant | Look | Use for |
|---|---|---|
| `primary` (the default) | Violet-to-blue gradient, white text, soft violet glow | The main action of a section: Sign up, Create, Save |
| `outline` | Thin border, dark card color | A second action next to a primary one: Log in, Cancel, Try again |
| `ghost` | No border, muted text | Old quiet actions. New buttons use `outline`, because every button has a border (Part 34) |
| `danger` | Solid red, dark text | Only the final "yes" of a delete or another harmful action |

**One primary button per area.** Two gradient buttons side by side fight for attention.

### Sizes

| Size | Height | Use for |
|---|---|---|
| `sm` | 36px (`h-9`) | The header, small cards |
| `md` (the default) | 44px (`h-11`) | Pages, forms, cards |

### States

| State | What happens |
|---|---|
| Normal | The look above, with clearly rounded corners (`rounded-xl`) |
| Hover | Lifts 2px. Primary gets 10% brighter. Outline gets a violet border. No extra glow. |
| Pressed (click) | Sinks back, shrinks to 98%. Primary gets 5% darker. Outline and ghost get a darker background. |
| Keyboard focus | The cyan outline from `globals.css` (`:focus-visible`) |
| Disabled | Faded to 50%, does not react |
| Reduce motion on | No lift and no shrink. The color changes stay. |

**A picture of a button** (on a sample card, where pressing should do nothing): use a `<span>` with the same classes plus `cursor-default select-none`, never a real `<button>`.

---

## Part 4. Cards

All cards share clearly rounded corners, a thin border, and the dark card color. The radius is the same everywhere: `rounded-2xl` (16px). Big bands use `rounded-3xl` (24px).

| Card | Classes | Where |
|---|---|---|
| **Content card** (steps, features) | `rounded-2xl border border-line bg-surface/70 p-6 transition duration-200 hover:border-primary/60 hover:shadow-glow` | How it works, Features |
| **Photo card** | Content card + `group overflow-hidden`, the photo on top with `group-hover:scale-105` | Study your way |
| **Sample card** (a picture of the product) | `relative rounded-2xl border border-line bg-surface p-6 shadow-glow`, with the blurred glow behind it | Hero group card, leader panel |
| **State card** (loading, empty) | `rounded-2xl border border-line bg-surface/70 px-4 py-12 text-center` | Shared states |
| **Error card** | `rounded-2xl border border-danger/40 bg-danger/5 px-4 py-12 text-center` | Shared error state |
| **Team card** | `rounded-2xl border border-line bg-surface p-8 text-center shadow-glow` | About section |
| **Call-to-action band** | `rounded-3xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 px-6 py-14 text-center shadow-glow` | The last section of a page |
| **Form card** (the group form) | `rounded-2xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 p-4 shadow-glow sm:p-8` | `/groups/new` |
| **Inner box** (facts inside a card) | `rounded-xl border border-line bg-background/60`, with `grid grid-cols-2 divide-x divide-line` for two facts | Exam and seats, next session |

**Rules:**
1. A card that reacts to hover gets the quick 0.2 second change (`transition duration-200`). A card that is only a picture (a sample card) does not react to hover.
2. A sample card that shows made-up data always has a caption below it that says it is an example (`<figure>` with `<figcaption>`). The card itself needs no "Example" label.
3. In a grid, put `h-full` on the card (and on its `Reveal` wrapper), so every card in a row is the same height.

---

## Part 5. Chips, Icons, and Small Parts

### Chips (small rounded labels)

| Chip | Classes | Meaning |
|---|---|---|
| Plain fact | `rounded-full border border-line bg-surface-raised px-3 py-1 text-xs font-medium text-foreground` | Subject, level, a tool name |
| Online | `rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent` | Mode: online (always cyan) |
| In person | `rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-foreground` | Mode: in person (always violet) |
| Info badge | `inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 text-xs font-semibold`, with a small cyan dot | "For university students" |

The words "Online" and "In person" are the same words the group search filter uses, so students learn them once.

### Check circles (benefit lists)

```tsx
<span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent"><CheckIcon /></span>
```

### Number squares (steps)

`h-10 w-10 rounded-xl bg-linear-to-br from-primary-strong to-electric font-display font-bold text-white`

### Icons

Icons are small SVG drawings written in the code, with no icon package. Each one is a few lines on a 24 x 24 grid:

```tsx
<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
  {/* shapes */}
</svg>
```

The shared icons live in `src/components/ui/icons.tsx` (search, groups, requests, log out, chat, the three dots, and the plus). They are `h-5 w-5` by default and hidden from screen readers, so the text beside them carries the meaning. The phone menu shows one beside each entry, and a button can hold one before its words.

A large decorative icon sits in a soft violet square: `flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-accent`. No emoji as icons, because emoji look different on every device.

### Name circles

Every round circle that stands for a person shows the same two letters: the first letter of the first two words of the name ("Anika Rahman" gives "AR"). The letters come from one helper, `getInitials()` in `src/lib/initials.ts`. The circle uses the gradient `from-primary-strong to-electric` with white bold letters. It is used in the header chip, the phone menu, the members list, and the group card.

When profile photos exist, the photo replaces the letters.

### The name chip (user chip)

A name circle next to the name, in a fully rounded box. The name is cut with "..." when it is too long (`max-w-40 truncate`).

---

## Part 6. Layout and Spacing

| Part | Rule |
|---|---|
| Page column | `mx-auto max-w-6xl px-4 sm:px-6` (1152px wide at most) |
| Reading column | `max-w-3xl` for long text (the FAQ), `max-w-xl` or `max-w-md` for a paragraph |
| Space between sections | `gap-24` on the page column |
| Space inside a section | `gap-10` between the title block and the content, `gap-5` between cards |
| Header | Full width, sticky, `h-16` on phones and `sm:h-18` (72px) from 640px, frosted glass (`bg-background/75 backdrop-blur-md`) |
| Footer | Four columns from 768px (brand takes two), two from 640px, one on phones. Shown on public pages only: pages that need a login have no footer. |
| Screen sizes | Phones first. `sm:` = 640px, `md:` = 768px, `lg:` = 1024px |
| Two-column sections | `grid items-center gap-12 md:grid-cols-2` |
| Zigzag | Sections with a picture alternate sides (right, left, right), so the page does not feel repetitive |

**Jump targets:** a section that a link jumps to (for example `/#faq`) gets an `id` and `scroll-mt-28`, so the sticky header does not cover its title.

---

## Part 7. Motion

| Motion | How | Rule |
|---|---|---|
| Scroll reveal | Wrap content in `<Reveal>` from `@/components/ui/reveal` | Fades and slides into place once, in 0.7 seconds |
| Direction | `from="up"` (default), `"left"`, `"right"` | Phones always fade up. Sides only from 768px. |
| Stagger | `delay={index * STAGGER_MS}` (120ms) | Cards in a row appear one after another. Use `index % 3` for long grids. |
| Hover on cards | `transition duration-200` | Quick and small |
| Photo zoom | `group-hover:scale-105` with `duration-500` | Only on photo cards |
| Smooth scroll | `scroll-behavior: smooth` in `globals.css` | Only when reduce motion is off |
| Spinner | `animate-spin` | Stops when reduce motion is on |
| Form slide (auth screen, from 768px) | `transition-transform duration-500 ease-out` on a track twice as wide as its window | The window has `relative overflow-hidden` and follows the height of the form on screen (`transition-[height] duration-500`) |
| Photo fade (auth screen) | Two photos on top of each other, `transition-opacity duration-500` | The words on the photo change with it |
| Fade in on appear (phone forms, dropdown lists) | `transition-opacity` with `starting:opacity-0` | Needs no new CSS. Browsers without `@starting-style` simply show it at once. |

**Rules:**
1. **Never animate the first view** (the hero). It must be there at once.
2. **Respect "reduce motion".** Every movement has a `motion-reduce:` class that removes it. Colors may still change.
3. **Keep it subtle:** short distances (24 to 32px) and short times. Nothing repeats when scrolling back up.
4. **Never hide content for good.** The `<noscript>` rule in `layout.tsx` shows every reveal section when JavaScript is off.
5. A page with a side reveal needs `overflow-x-clip` on its column, so the slide never adds a sideways scrollbar. Use `clip`, not `hidden`, because `hidden` breaks the sticky header.
6. A box that clips sliding content with `overflow-hidden` must also be `relative`. An element with `position: absolute` inside it (for example a screen-reader-only text, `sr-only`) is clipped only by a positioned box. Without `relative`, those tiny texts escape and add scrollbars to the whole page.

---

## Part 8. Shared States

Every page that loads data uses the three shared states from `src/components/ui/`, never its own version:

| State | Component | Rule |
|---|---|---|
| Loading | `<LoadingState />` | A spinning ring and "Loading..." |
| Empty | `<EmptyState title message action secondaryAction />` | Always say what to do next. The button is a link (`href`) or an action (`onClick`). `secondaryAction` adds a second, `outline` link beside it, for two ways forward. |
| Error | `<ErrorState message onRetry />` | The message comes from `getErrorMessage(error)`. "Try again" shows only when `onRetry` is given. |

All three use the same card shape, so a page can switch between them without jumping.

---

## Part 9. Images and Logos

### Logos

| File | Size | Use |
|---|---|---|
| `public/logos/studycircle-logo-dark.png` | 2400 x 600 (4:1), transparent | Header (`h-10 sm:h-14`) and footer (`h-10`) |
| `public/logos/syntax-slayers-logo.png` | 1599 x 1599 (square) | The team card in the About section (`h-28 w-28`) |

### Photos

| File | Size | Where |
|---|---|---|
| `public/images/landing-studying-together.jpg` | 2368 x 1776 (4:3) | Why StudyCircle |
| `public/images/landing-in-person.jpg` | 2368 x 1776 (4:3) | Study your way: in person |
| `public/images/landing-online.jpg` | 2368 x 1776 (4:3) | Study your way: online |

**Auth screen photos** (the left panel of the login and sign up screen, Part 13):

| File | Size | Where |
|---|---|---|
| `public/images/auth-login.png` | 1824 x 2280 (4:5), PNG | Login: students in a session, one waves to a friend who arrives |
| `public/images/auth-register.png` | Tall 9:16, PNG | Sign up: three students smile and wave hello toward the camera |

These two are portrait PNG files, not 4:3 JPG files, because the panel is tall and the sign up panel is much taller than the login one. Each has a calm, dark lower third, because the title is written over it. They are shown with `fill`, `object-cover`, an object position a little above the middle (so the faces stay in view), their real display width in `sizes`, and `quality={90}` (allowed in `next.config.ts`). Every other photo keeps the default quality 75.

**When a photo changes,** give the new file a new name (for example `-v2`), or delete `.next` and hard reload. Next.js and the browser both keep saved copies under the old address.

**Photo style** (for any new photo, so the site looks like one photo shoot): realistic candid photos, evening light, warm lamps mixed with cool violet and blue screen light, deep navy shadows, South Asian university students in everyday clothes, no readable text, no logos, no watermarks, natural hands. Saved as JPG, in 4:3.

**Image rules in code:**
1. Always use `next/image`, never a plain `<img>`.
2. For a fixed-size image (a logo), `width` and `height` are the size shown on screen, not the file size.
3. For a photo that fills its column, `width` and `height` are the file size (for the shape), with `sizes` set to the real display width and `className="h-auto w-full"`.
4. Images low on the page load lazily (the default). Only the header logo loads first (`loading="eager"`, `fetchPriority="high"`).
5. Every photo gets a short, real description in `alt`. A decorative picture gets `aria-hidden="true"` and no alt text.

---

## Part 10. Accessibility Rules

1. One `h1` per page, then `h2` for sections and `h3` for cards, in order.
2. Keyboard users can reach everything with Tab, and see the cyan focus outline.
3. The skip link ("Skip to main content") is the first thing Tab reaches.
4. Decoration (glows, dots, check marks, icons, number squares) has `aria-hidden="true"`.
5. Lists of links, chips, steps, or cards use `<ul>` or `<ol>`.
6. Loading uses `role="status"` with `aria-live="polite"`. Errors use `role="alert"`.
7. The phone menu button has `aria-expanded`, `aria-controls`, and a readable `aria-label`.
8. FAQ questions use `<details>` and `<summary>`, which work with the keyboard and need no JavaScript.
9. Every form field has a real `<label>`. Its hint and error lines are linked with `aria-describedby`, and a field with a problem gets `aria-invalid`. After a failed send, the cursor moves to the first field with a problem.
10. A part of the page that is on screen but switched off (the hidden form of the auth screen) gets the `inert` attribute, so Tab cannot reach it and screen readers skip it.
11. An icon-only button has an `aria-label`. An on and off button (the password eye) keeps one name and uses `aria-pressed`.

---

## Part 11. Content Rules

1. **Describe only real features.** If a feature is not built yet, the page must say so, or the feature must be built before going live.
2. **No made-up numbers** ("1,000 students") and **no made-up quotes** presented as real.
3. Sample cards show made-up names and data only with a caption that says they are examples.
4. Simple words and short sentences, the same as the rest of the project.

---

## Part 12. Form Fields

Every form uses the shared pieces in `src/components/ui/`, never its own input styles.

| Piece | File | Use for |
|---|---|---|
| `FormField` | `ui/form-field.tsx` | A labelled text box with its hint and error lines |
| `Select` | `ui/select.tsx` | **Every dropdown of the site.** Never the browser's own `<select>`. |
| `TextAreaField` | `ui/form-field.tsx` | A labelled box for longer text, with a counter like "120 / 2000". It can be made taller by dragging. |
| `DatePicker` | `ui/date-picker.tsx` | **Every date field of the site.** Never the browser's own date box. |
| `FieldLabel`, `FieldMessages`, `inputClasses()`, `describedBy()`, `toSentence()` | `ui/form-field.tsx` | Building a new kind of field that still matches the others (for example the password box) |

### The text box

| State | Look |
|---|---|
| Normal | `h-11 w-full rounded-xl border border-line bg-background/60 px-3.5 text-sm`, the same height as the `md` button |
| Hover | Violet border, 60% (`hover:border-primary/60`) |
| Focus (typing) | One violet border with a soft violet ring (`focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30`). The global cyan outline is made see-through on text boxes (`focus-visible:outline-hidden!`), so there are never two borders. Buttons and links keep the cyan outline. |
| Error | Red border (`border-danger/70`), and the red error lines under the box (`text-xs text-danger`) |
| Filled by the browser (autofill) | Restyled to look like a typed value: a wide inner shadow in the page color and the normal text color (`autofill:` classes in `inputClasses()`) |
| Label | `text-sm font-medium`, with a soft "(optional)" in `text-muted` for optional fields |
| Server messages | Shown with a capital first letter (`toSentence()`), because the server's field messages start with the field name |

### The dropdown (`Select`)

| Part | Look and behavior |
|---|---|
| Closed box | The same look as a text box, with a small chevron on the right that turns up when open. Grey placeholder words ("Choose") while nothing is chosen. |
| Open list | `rounded-xl border border-line bg-surface p-1 shadow-glow`, as wide as the box, **always below it**, at most 256px tall (about 7 choices), with a thin dark scrollbar. It is drawn at the end of `<body>` through a portal, so no clipping box can cut it off, and it follows the box when the page scrolls. |
| Choices | At least 40px tall (easy to tap). The highlighted one gets `bg-surface-raised`, and the saved one has a cyan tick (`CheckIcon`). |
| Optional fields | Pass `emptyOptionLabel` (for example "None"), so a student can take a choice back. |
| Keyboard | The select-only combobox pattern of the W3C ARIA guide: arrows, Home, End, Enter, Space, Escape, Tab, and jump by typing. |

### The date field (`DatePicker`)

| Part | Look and behavior |
|---|---|
| Closed box | The same look as a text box, with a cyan calendar picture on the right. "Any day" in grey while nothing is chosen, otherwise the day like "5 January 2027". |
| Calendar | `rounded-2xl border border-primary/50 bg-surface shadow-glow`, 304px wide, drawn at the end of `<body>`. Under the box, or above it when there is no room, and always inside the window. |
| Top row | Previous year, previous month, the month title, next month, next year |
| Days | 6 weeks from Sunday. The chosen day has the violet to blue gradient, today (the viewer's own day) has a cyan border, and days of other months are faded. |
| Bottom row | "Clear" and "Today" |
| Settings | `optional` shows "(optional)" on the label. `placeholder` changes the grey words (default "Any day"). `min` blocks earlier days: they are crossed out and cannot be picked. |
| Keyboard | Arrows move by day and week, Home and End go to the start and end of the week, Page Up and Page Down move by month (with Shift, by year), Enter picks, Escape closes. Tab stays inside the calendar. |

### The checkbox

A real checkbox with its own look, so the keyboard and screen readers work as usual. It is one shared piece, `TickBox` in `ui/tick-box.tsx`, used on the group form ("Members can write posts") and on the attendance rows.

| Part | Look and behavior |
|---|---|
| Row | The whole row is the label: `rounded-xl border border-line bg-background/60 p-4`, with a title and one line of `text-muted` help |
| Row hover and ticked | Hover: violet border, 60%. Ticked: `has-checked:border-primary has-checked:bg-primary/10` |
| Box | `h-6 w-6 rounded-md border-2 border-muted/60`. Ticked: the violet to blue gradient (`from-primary to-electric`) with `shadow-glow` |
| Tick | A white line that draws itself in 0.3 seconds. No drawing when reduce motion is on. |

### The group form button

The primary button, full width on phones and on the right from 640px. It holds a small team icon before the words, and shows "Creating group..." while the request runs.

### The password box

An eye icon button sits inside the right end of the box (`EyeIcon` and `EyeOffIcon`, SVG in the code). The open eye means "click to show", the crossed-out eye means "click to hide". Edge's own extra eye is hidden with `[&::-ms-reveal]:hidden`.

On sign up, a "Confirm password" box follows the rules card, with its own eye. A match shows a cyan line, `text-xs font-medium text-accent` (a drawn tick and "Passwords match"). A mismatch shows the normal red error line, but only after the student leaves the box or presses send.

### The password strength meter and rules card (sign up only)

| Grade | Bars | Bar color | Word color |
|---|---|---|---|
| None yet | 0 | none | `text-muted` |
| Weak (a rule is missing) | 1 | `bg-danger` | `text-danger` |
| Fair (every rule, 8 to 11 characters) | 2 | `bg-primary` | `text-foreground` |
| Good (12 to 15 characters) | 3 | `bg-electric` | `text-foreground` |
| Strong (16 or more) | 4 | `bg-accent` | `text-accent` |

Violet and electric blue are used only for the bars, because small text in those colors is hard to read on the dark card. The rules card is an inner box (`rounded-xl border border-line bg-background/60 p-4`) with no visible title (the list has `aria-label="Password rules"`). Each rule shows an empty ring, then a cyan tick when met. Missing rules turn red only after a failed send, never while typing.

### Messages inside a form

| Message | Classes |
|---|---|
| Form error (no single field) | `rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger`, with `role="alert"` |
| Info note (for example "Account created. Please log in.") | `rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-foreground`, with `role="status"` |

---

## Part 13. The Auth Screen (Log in and Sign up)

| Part | Rule |
|---|---|
| Frame | Its own slim header and **no footer**, so nothing pulls the student away from the form |
| Slim header | Full width like the landing header: the logo on the left (a link home), and one `outline` `sm` button on the right ("Back to home", "Home" on phones, with a drawn back arrow). No site links, no Log in or Sign up buttons. |
| Card | `rounded-3xl border border-line bg-surface shadow-glow`, at most `max-w-5xl`, two columns from 768px (`md:grid-cols-[5fr_6fr]`): the photo on the left, the forms on the right |
| Photo panel | The photo with a dark shade from the bottom (`bg-linear-to-t from-background`), and over it a cyan label, a title (`font-display text-3xl font-bold`), and one line of `text-muted`. Hidden on phones. |
| Forms | Slide between each other from 768px. On phones, a "Log in \| Sign up" switch on top, and the form fades in. |
| Main button | One primary button per form, full width |
| Spacing | Kept compact (`py-6 sm:py-8`, photo `min-h-[32rem]`, form column `sm:p-8`), so the login card fits on a laptop screen without scrolling |

---

## Part 14. The Group Page Card

The top card of `/groups/[id]` (`components/groups/group-header-card.tsx`).

| Part | Rule |
|---|---|
| Card | `rounded-2xl border border-line bg-surface` with a thin violet to cyan line on top, and a soft shadow in the mode color (cyan online, violet in person) |
| Upper part | A square with the subject letters, the title, "Subject:" and "Topic:", then the labels (mode, level, Full, Closed or Archived) and a note for a closed or archived group |
| Upper right | "Copy link", then "Edit group" (leader, not on an archived group) and "Open chat" (members), or the join button. These buttons stay round |
| Lower strip | "Led by [name]" with "(you)" or "You're a member", the exam date with the days left, and "2 of 10 members". No member circles: the members card below shows the people |
| Right end of the strip | The leader's status buttons (Close group, Archive, or Reopen), or "Report group" for others |
| Names | The leader's name opens the profile card on hover. It is never underlined |

---

## Part 15. The Chat Window

| Part | Rule |
|---|---|
| Place | From 640px: a floating window at the bottom right (`sm:right-5 sm:bottom-5 sm:w-96 sm:h-136`), at most the screen height minus 6rem. On phones it covers the whole screen. The page behind it does not move. |
| Frame | `bg-surface`, and from 640px `rounded-2xl border border-primary/70 shadow-glow`, so it stands apart from the page |
| Top bar | `bg-surface-raised` with a bottom line: the group avatar and name (cut with "...", both open the group page), an arrow menu beside the name (View group, Mute or Unmute, Report chat (not for the leader), Leave group, each with an icon), and a gray cross button labelled "Close chat" |
| Keyboard | The focus moves into the window when it opens. Escape closes it. |
| Own messages | On the right, a violet to blue gradient with white text |
| Other messages | On the left, `border-line bg-surface-raised` |
| Writers | The name (opens the profile) above the first bubble of a run, and the photo or two letters (also opens the profile) beside the last one |
| Days and time | A small day chip between days. The viewer's own time with the zone name, small and `text-muted`, above each run |
| Text | Plain text only, line breaks kept, long words cut |
| Actions | A small round arrow on the bubble, seen on hover, tap, or keyboard focus. It opens "Report" and "Delete" under the message |
| Delete | The red message popup (Part 30): "Delete this message?", "This cannot be undone.", then "Keep it" and "Yes, delete" |
| Older messages | They load on scroll to the top, and a "Load older messages" button does the same |
| Connection line | Shown only while not connected: "Connecting..." or "Reconnecting...", `bg-accent/10 text-accent` |
| Message box | A rounded growing box with a round primary send button. On a computer Enter sends and Shift+Enter makes a new line. On a phone Enter makes a new line. |
| Archived group | The message box is replaced by a note, and the delete buttons are hidden |

---

## Part 16. The Search Page (Find groups)

| Part | Rule |
|---|---|
| Search card | `rounded-2xl border border-line bg-surface/70`. The search box on top, then subject, level, mode, location, and the two exam dates: three columns from 768px. |
| Phones | A "Filters" button (with the number of filters that are on) opens and closes the filters |
| Live search | No Search button. Dropdowns and dates run at once, typed text after a 0.4 second pause. Earlier cards stay on screen, faded to 60%, while newer ones load. |
| Result line | "All open groups" with no search or filter, otherwise the number, like "2 groups found". "Sort by" is on the right. |
| Cards | One column on phones, two from 640px, three from 1024px. The whole card is one link. |
| Group card | Labels, title, subject and topic, leader, place, up to 3 lines of description, a seats bar that grows from 0, and the time left before the exam. The whole card is one link |
| Pages | The shared pagination (Part 20). Shown only when there is more than one page. |
| Placeholders | Place names in examples are American, for example "Boston" |

---

## Part 17. Join Requests

| Part | Rule |
|---|---|
| Buttons on the group card | "Ask to join" or "Ask again" is the primary button. A waiting request shows a "Request pending" chip with a cancel button. |
| Full group button | Cannot be pressed, but stays easy to see: `rounded-xl border border-danger/60 bg-danger/10 text-danger`, with `cursor-not-allowed` and a `text-sm text-muted` note. Not faded. |
| Confirm | The message popup (Part 30), for example "Cancel this request?" and "Add this student to the group?". The quiet choice comes first. |
| Status chips | Pending, Approved, Rejected, Cancelled, always with the word, never color alone |
| Tab count | A small cyan pill beside the tab name: `rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-xs text-accent`. Hidden at zero. |
| Tabs | The open tab has `border-b-2 border-accent`, the others `text-muted`. Arrow keys move between tabs. |
| Request card | `rounded-2xl border border-line bg-surface/70 p-5 sm:p-6`, as wide as the page column. Name circle, name, details, date, then the message in an inner box. |
| Card buttons | "Reject" (`outline`) then "Approve" (`primary`), small, on the right. Full width and stacked below 640px. |
| Good notice | `rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm`, with `role="status"` |
| Problem notice | `rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm`, with `role="alert"` |
| Blocked note | `rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm`, to say why a button is off |

## Part 18. Member Actions and the Edit Page

| Part | Rule |
|---|---|
| Confirm box | `components/ui/confirm-box.tsx`. It draws the message popup (Part 30). The quiet choice comes first and gets the keyboard focus. Use it for new "Are you sure?" steps. |
| Member actions | A "⋯" button on the row, for the leader only and never on the leader's own row. It opens "Make leader" (a person with an up arrow) and "Remove" (a person with a minus). |
| Answer words | They say what happens: "Keep member" or "Yes, remove", "Cancel" or "Yes, make leader", "Stay" or "Yes, leave" |
| "Leave group" | At the bottom of the members card, with the log out icon |
| Notice | One notice at the top of the members card, scrolled into view |
| Edit page | The same column and form card as `/groups/new`, titled "Edit group". "Save changes" has a tick icon. "Cancel" stands beside it, and below it on phones. |

---

## Part 19. The Study Hub (`/dashboard`)

One column, in this order: the page title, the stat boxes, "Upcoming sessions", "Exam countdown", and "Your groups".

| Part | Rule |
|---|---|
| Stat boxes | Three in a row from 640px, one below another on phones. `rounded-2xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 p-5 shadow-glow`. No hover effect, because they are not links. |
| Stat icon square | `h-14 w-14 rounded-xl bg-linear-to-br from-primary-strong to-electric text-white`, with an `h-7 w-7` icon |
| Sessions | The next 3, then "Show all" and "Show less" |
| Exam countdown | The 3 nearest exam dates, each a link to its group. Hidden when no group has a coming exam. |
| Groups | 12 cards a page: one column on phones, two from 640px, three from 1024px. A closed group is labelled "Closed". |
| Filter buttons | A row of small buttons, one choice on. `rounded-lg border px-3.5 py-1.5 text-xs font-semibold`. On: `border-accent/40 bg-accent/10 text-accent`, with `aria-pressed`. |
| Clear filters | An `outline` `sm` button with a colored cross icon. Shown only when a filter button is on. The search box has its own cross. |
| Nothing matches | The empty state "No matching ...", with "Clear filters" only when a filter button is on |

---

## Part 20. Pagination

**Every list with pages uses `components/ui/pagination.tsx`.** Never a hand-made "Previous" and "Next".

| Part | Rule |
|---|---|
| Row | "Previous", page numbers, "Next", centered. It wraps on narrow screens. Nothing shows for one page. |
| Numbers | Up to 7 pages all show. Above that: the first, the last, the pages near the current one, and "…" |
| Current page | Cyan, the same as a filter button that is on, with `aria-current="page"` |
| "…" | A button. It opens a "Jump to page" box above the row, with the hidden page range and 5 columns of numbers. A long list scrolls inside the box. |
| Closing the box | Picking a page, pressing Escape, or clicking outside |

## Part 21. Group Files

The "Files" tab of the group page (`components/files/`).

### The file type icon

An `h-11 w-11 rounded-xl border` square with a sheet of paper, a colored band, and short letters. The color comes as `border-[color]-400/35 bg-[color]-400/10 text-[color]-400`.

| Type | Letters | Color |
|---|---|---|
| PDF | PDF | red |
| DOCX | DOC | blue |
| PPTX | PPT | orange |
| PNG | PNG | green |
| JPEG (`.jpg`, `.jpeg`) | JPG | pink |
| TXT | TXT | slate (gray) |
| ZIP | ZIP | yellow |
| Anything else | FILE | slate (gray) |

Outside this Part, extra Tailwind colors are used only where Parts 26 and 27 say so. Do not use them for buttons.

### The other parts

| Part | Rule |
|---|---|
| Upload box | A card with the rules first, then a drop area with `border-2 border-dashed`. While a file is held over it: `border-accent bg-accent/10`. The drop words are hidden on phones. |
| Limit line | "You can upload up to 10 files at once." in a cyan pill, so it is seen before choosing |
| Chosen files | One row each with the icon, name, size, and "Remove". A problem shows under it in `text-danger`. |
| Progress | A thin rounded bar in `accent`, then "Checking the file..." at 100% |
| File row | Icon, name, type and size, uploader and date. "Download" and "Delete", both small bordered buttons with a colored icon. Stacked below 640px. |
| Ticked row | `border-primary bg-primary/10` |
| Delete multiple | At first only an `outline` button on the right. After a press: "Select all on this page", the number ticked, "Delete selected", and "Cancel". |
| Confirm | The shared confirm box: "Keep files" and "Yes, delete", with "Deleting... 2 of 5" while it runs |
| Checkbox | `components/files/select-box.tsx`, the look of the checkbox in Part 12, plus a short line when only some are ticked |

---

## Part 22. The Profile Pages (`/profile` and `/users/[id]`)

Both pages are `max-w-7xl` wide and share the same top card, so a person looks the same everywhere. The pieces live in `components/profile/`.

### The top card (`profile-hero.tsx`)

| Part | Rule |
|---|---|
| Card | `rounded-3xl border border-line bg-surface shadow-glow`, with no `overflow-hidden`, so a photo menu is never cut off |
| Cover | A 4 to 1 shape on every screen, with no fade over the photo. With no photo, a violet to blue gradient. |
| Profile photo | A circle of `h-28 w-28` (`h-32 w-32` from 640px) that overlaps the cover, with `ring-4 ring-surface`. With no photo, two letters. |
| Text | Name, a violet tag for the department, a cyan tag for the year, and the bio, all inside the card |
| "Edit cover" | Top right of the cover on phones, bottom right from 640px |
| Profile photo button | A round camera button on the circle, named "Edit profile photo" |

### Photo tools

| Part | Rule |
|---|---|
| Photo menu | "Upload photo" (an upload arrow) or "Change photo" (a camera), "Remove photo" (a trash can) in `text-danger`, and the line "PNG or JPEG, up to 5 MB." It closes with Escape or a click outside. |
| Profile photo preview | The chosen photo in the circle, with "Save profile photo" and "Cancel" |
| Cover placement | The chosen photo takes the place of the cover. It is moved by dragging, and zoomed with a slider, a pinch, or the keys. What is inside the frame is what is saved. |
| Remove | The shared confirm box: "Keep photo" and "Yes, remove" |

### The own page

| Part | Rule |
|---|---|
| Order | Top card, edit form (only while editing), subjects and completeness ring, suggested groups, account card |
| Completeness ring | `h-36 w-36`, a cyan arc with the percent inside. It counts up from 0 in 1.5 seconds, slow at both ends, and stays still when reduce motion is on. |
| Below 100% | A button for each missing item, which jumps to it |
| At 100% | The progress card is hidden, the subjects card takes the full width, and a "Profile complete" label stands beside the name (not for an admin) |
| Subjects and ring | Side by side from 1024px while the ring shows, one below another on smaller screens |
| Own subject labels | Plain dark (`border-line bg-surface-raised`), with a red remove cross |
| Account card | Rows for the email with "Copy email" (then "Copied"), "View public profile", and a red "Log out" |

### Another student's page

| Part | Rule |
|---|---|
| "You and ..." card | Two overlapping circles and the full name, then three boxes: Department, Year of study, Subjects. One column below 768px. |
| A matching box | `border-accent/50` with a cyan icon, and "Same" with a drawn tick, or "2 in common" |
| A box with no match | A plain border, and "Different", "None in common", "Not added" (they have not filled it), or an "Add yours" link |
| Subject chips | All plain dark. A shared one has a cyan border, bold words, and a cyan tick, so the mark does not depend on color alone |
| Groups you are both in | One card per group with title, subject, and mode, all in one violet look, two per row from 768px. With none, "Find study groups". |
| Own public view | Only the top card and the subjects, with "Edit my profile" |

---

## Part 23. Sessions (the group page tab)

| Part | Rule |
|---|---|
| Small switches | "Upcoming / Past" and "12-hour / 24-hour": `h-9 rounded-lg border`, the chosen one cyan (`border-accent/40 bg-accent/10 text-accent`) |
| Card | `rounded-2xl border border-l-4`, the left edge shows the state: violet for coming, cyan for happening or completed, grey for not marked, red for cancelled |
| Card top | The start time, with its zone name like "GMT+6", in `font-display text-2xl font-bold`, then the day and length, then the status chip, the mode chip, and "Manage" |
| Long text | Title and description cut to 2 lines, topic to 1, with "Show more" |
| Attendee names | Rounded pills with a violet border on hover, no underline, in a box that scrolls. A long name wraps to a second line. No tooltip, because the name is already shown |
| Menu | A rounded button that opens `rounded-2xl border border-line bg-surface-raised p-1.5 shadow-glow`. Each row has an icon square, a name, and one line of help. A dangerous row is red. |
| Time and length | A clock face with two dots to drag. Each value can also be tapped and typed. |
| Attendance rows | `min-h-12 rounded-xl border`, ticked rows turn violet (`has-checked:`), with the word "Present" or "Absent" |
| PDF report | A dark header with the logo, a percent ring, and "Present" and "Absent" columns |

## Part 24. Posts (the group page tab)

| Part | Rule |
|---|---|
| Switch | `role="switch"`, `h-6 w-11`, violet when on, in a card with a title and one line of help |
| Card | `rounded-2xl border bg-surface/70 p-5`. A pinned post has a cyan border (`border-accent/40`) and a "Pinned" chip. |
| Writer line | Name circle, name (no underline), a violet "Leader" chip, then the time and "x hours ago" |
| Message | 3 lines, then "Show more" |
| Menu | The three dots in a round button, with the same rows as the session menu |
| Danger confirm | `ConfirmBox` with `tone="danger"`: the red message popup (Part 30) |
| Writing box | `rounded-2xl border border-primary/50`, with "Cancel" and "Post" or "Save changes" on the right |

## Names and member lists

A person's name that links to a profile has **no underline**, also on hover (the chat writer name is the one exception). It may change color on hover. A members list longer than 4 scrolls inside its card with a thin scrollbar.

On admin pages, a person shows with a circle and a name. Both open the profile, and a mouse resting on them shows the hover card (`components/admin/user-hover-card.tsx`).

## Part 25. Message Cards and the Report Form

| Part | Rule |
|---|---|
| Report form | A popup, `max-w-md`, violet border: the privacy line, five reason rows, "More details", "Cancel" and "Send report" |
| Result card | In the same popup: a thin colored top line, a large round icon with a soft ring, a title, one line, and one full width button |
| Result colors | Done: cyan. Already done or waiting: violet. Missing or refused: red |
| Problem inside a form | A red box with an icon square, a short title, and one line. The typed words stay |
| Long text | `components/ui/show-more.tsx`: 3 or 4 lines, then "Show more" |

## Part 26. Admin Moderation, Impact, and Activity

| Part | Rule |
|---|---|
| Status pills | `Pill` in `components/admin/table-parts.tsx`, all one width, with tones green, red, amber, gray, blue, violet, and cyan |
| Row edge | The first cell of a table row has a left edge in the status color |
| Reports table | Columns: Item (with "Report #"), Reason, Sent by, Reported on (day and time), Status |
| Sort list | Beside the three report filters: "Oldest first" (the default) or "Newest first" |
| Report popup | A colored top line, a fixed gray cross, a scrolling middle, and full width buttons fixed at the bottom |
| Actions menu | A small arrow button on the row. Every row of the menu has an icon (`components/admin/menu-icons.tsx`). It closes with Escape, moves with the arrow keys, and shows harmful actions in red |
| Question popup | The message popup (Part 30), with a red warning when it cannot be undone, and a reason box when needed |
| Impact cards | Four stat cards in pink, cyan, green, and amber, under a small violet heading, above the growth graph. No number: "Not enough data yet" |
| Activity log | A timeline with day headings and two `Select` filters. Red: removed, suspended, deleted. Green: restored, unsuspended. Amber: flagged, hidden. Cyan: resolved. Violet: subjects and levels. Gray: dismissed, unflagged |

## Part 27. Session Reviews

| Part | Rule |
|---|---|
| Color | `pink-400` for stars and bars |
| Buttons on the card | Member: "Rate this session". Leader: "4.3 · 3 reviews", or "No reviews yet". Both with a star icon |
| Form | Opens inside the session card: five star radio buttons with the words Poor, Fair, Okay, Good, Great, an optional comment, a lock line about the hidden name, "Not now" and "Send review" |
| Own review | "Your review" with the stars, the comment, and "Edit" |
| Leader summary | The average, a bar for each star count from 5 to 1, "Names are hidden.", and a scrolling list |

---

## Part 28. The Contact Section

The "Contact us" section of the landing page (`components/contact/`), after the FAQ.

| Part | Rule |
|---|---|
| Layout | A centered title and one line, then a card at most `max-w-3xl`, then "Or email" with the team address in cyan |
| Card | The form card of Part 4 |
| Visitor | Name and email side by side from 640px, and "Already have an account? Log in" at the bottom |
| Student | An inner box with the photo or two letters, name, email, and a cyan badge with a lock: "From your account". Very narrow screens show only the lock |
| Button | One primary button, full width, with a spinner and "Sending..." |
| Results | Sent: cyan check. Too many: violet clock. Send failed: a red box above the fields |
| Links | "Contact us" in the visitor header, "Contact" in the footer. The admin sees neither the section nor the footer link |

---

## Part 29. The Tooltip

| Part | Rule |
|---|---|
| Piece | `components/ui/tooltip.tsx`. Use it instead of the browser's `title` attribute |
| Opens | On mouse rest or keyboard focus. Closes on leave, press, scroll, or resize |
| Use | Only to show what is not on screen: a cut name, an icon button, hidden people |

## Part 30. The Message Popup

`components/ui/message-popup.tsx` is the one popup for every question in the app, including "Log out?". `confirm-box.tsx` and `confirm-dialog.tsx` draw it too. Never ask inside a card.

| Part | Rule |
|---|---|
| Box | `max-w-md`, centered over a dark page, with a thin colored top line and a plain gray cross |
| Middle | A round picture, the title, and one line. A reason box or an error goes below |
| Buttons | The quiet choice first, both the same width |
| Color | Red (`danger`) for harmful actions, violet (`primary`) for the others |
| Keyboard | The focus starts on the quiet button, or on the reason box when there is one. Escape closes |

## Part 31. The Messages List

| Part | Rule |
|---|---|
| Header button | A message icon with a pop animation on hover |
| List | A window `sm:w-96`. An open chat window moves left (`sm:right-17`), so a strip of it stays visible |
| Search | A box at the top. It waits 0.3 seconds, and Escape first clears it |
| Rows | Group avatar, name (tooltip), last message, unread number, pin mark |
| Row menu | "⋯": View group, Pin, Mute, Mark as unread, Report chat, Leave group, with icons (`components/ui/row-menu.tsx`) |
| Pins | At most 3, always first |

## Part 32. The Notifications Page

| Part | Rule |
|---|---|
| Header button | A bell that rings on hover. Violet on hover, a violet to blue fill on the page itself |
| Rows | A colored icon for each kind. Group and person names are bold and open their pages. A session notice opens that session |
| Person name | A join request name shows the profile hover card |
| Report notice | A teal shield icon, the group name in bold with no link. Pressing it only marks it as read |
| Actions | Mark as read or unread, Delete (asks first), and "Mark all as read" with an icon |
| Pages | The shared pagination (Part 20) |

## Part 33. The Account Pages

Forgot password, reset password, change password, and change email share one layout: on the left, three numbered steps that light up as the person moves on, and on the right, the form card. The card is as tall as the login card.

---

## Part 34. Buttons, Icons, Menus, and Labels

These rules apply to every page. Where an older Part says something else, this Part wins.

| Part | Rule |
|---|---|
| Border | Every button has a border. The exceptions: "Show more", "Load more", "Use another email", "All requests", "Clear" and "Today" in the date box, the "Log out" rows of the phone menu and the profile, and the popup cross |
| Icon | Every button has an icon, except "Save answers". A filled button has a white icon. A small bordered button has a colored icon only |
| Corners | Small buttons use `flatButtonStyles()`. Tall buttons, and the buttons of the group top card, stay round |
| Drawings | One meaning has one drawing, from `components/ui/icons.tsx`. No typed marks, except the rating stars and the pin mark of pinned posts and chats |
| Three dot menus | `MENU_BOX`, `MENU_ITEM`, and `MENU_DANGER` from `components/ui/row-menu.tsx` |
| Popup cross | `components/ui/close-button.tsx`: gray, no border, brighter on hover |
| Long popups | The middle scrolls. The cross and the bottom buttons stay in place (report and join questions popups) |
| Name chip in the header | `.chip-ring` in `globals.css`: a violet line runs round at one steady speed on hover, focus, and on the profile page. Still when animations are turned off |
| Colored cards | Student pages use the stat colors of `components/dashboard/hub-look.tsx`. Avoid many colors side by side: a list of the same kind of thing uses one color |
| Names | Never underlined. A person has the same avatar color everywhere |

---

## Part 35. The Top Progress Bar and the Tab Icon

| Part | Rule |
|---|---|
| Progress bar | 3px, `bg-primary` (violet), across the top of every page while the next page loads. Above the header and popups. It never blocks a click |
| Only the bar | No skeleton cards and no busy buttons are added for page moves |
| Tab icon | `src/app/icon.svg`: the mark of the header logo on a navy rounded square, with a cyan member at the top |

---

## Change Log

| Version | Date | Change |
|---|---|---|
| v1 | 18 December 2026 | First version. The Midnight Neon theme, the Sora and Inter fonts, the shared button helper with hover and press states, the card, chip, and icon styles, layout and spacing, the scroll reveal and motion rules, the shared states, logos and photos, and the accessibility and content rules. |
| v1 (edit) | 19 December 2026 | Added Part 12 (form fields: the text box with one focus look and the autofill look, the custom `Select` dropdown, the password eye, the strength meter colors, and form messages) and Part 13 (the auth screen frame, slim header, card, and photo panel). Added the auth photos to Part 9, the slide and fade motions and the "relative with overflow-hidden" rule to Part 7, and three accessibility rules to Part 10. No earlier rule changed. |
| v1 (edit) | 23 December 2026 | Two letter name circles from one helper, the shared menu and chat icons, no footer on pages that need a login, Part 14 (the group page card), and Part 15 (the chat window). The old one letter avatar rule was replaced. |
| v1 (edit) | 24 December 2026 | The custom date field `DatePicker` (Part 12) and the search page with its group card (Part 16). |
| v1 (edit) | 24 December 2026 | The create group form: the form card (Part 4), `TextAreaField`, the new date field settings, the custom checkbox, and the form button (Part 12). |
| v1 (edit) | 24 December 2026 | Part 17 (join requests): the full group button, confirm in place, status chips, the tab count, the request card, and the notice boxes. The requests icon. |
| v1 (edit) | 24 December 2026 | Part 18 (member actions and the edit page): the shared confirm box, the three dots icon, and the "Edit group" button on the group card. |
| v1 (edit) | 25 December 2026 | Part 19 (the study hub: stat boxes, filter buttons, clear filters), Part 20 (the shared pagination, also used on the search page and the join requests page), the `secondaryAction` of the empty state, and the plus icon. |
| v1 (edit) | 25 December 2026 | Part 21 (group files): the file type icons and their colors, the upload box, the file row, delete multiple, and the checkbox with a half ticked look. |
| v1 (edit) | 25 December 2026 | Part 22 (the profile pages): the top card, the photo tools and cover placement, the completeness ring, the account card, and the comparison on another student's page. |
| v1 (edit) | 26 December 2026 | The shared `TickBox`, the `tone="danger"` confirm box, Part 23 (sessions), Part 24 (posts), and the rule for names and member lists. |
| (none) | 26 December 2026 | Renamed the file to `studycircle_design_system.md` and stopped using version numbers. No design rule changed. New rows show only the date. |
| (none) | 29 December 2026 | The `danger` button, the new chat design (Part 15), Part 25 (message cards and the report form), Part 26 (admin moderation, impact, and activity), Part 27 (session reviews), and the rule for people on admin pages. |
| (none) | 29 December 2026 | Part 28 (the contact section). |
| (none) | 29 December 2026 | Parts 29 to 33, the chat window menu, and the attendee names. |
| (none) | 30 December 2026 | One message popup for every question, menu and action icons, the reports sort list, and the report notice. |
| (none) | 1 January 2027 | Part 34 (buttons, icons, menus, and labels), the new group top card, search card, and profile looks, and the gray popup cross. |
| (none) | 1 January 2027 | Removed the member circles from the group top card (Parts 5, 14, and 29). |
| (none) | 1 January 2027 | Part 35 (the top progress bar and the tab icon), and the viewer's own time zone (Parts 12, 15, and 23). |
