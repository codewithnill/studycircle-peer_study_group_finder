# StudyCircle — Design System (v1)

**Written:** 18 December 2026 (v1)
**Scope:** The look and feel of the StudyCircle frontend: colors, fonts, buttons, cards, chips, glows, motion, images, and the rules that keep every page the same. Read this before building or styling any page.
**Related files:** `nextjs_setup_v2.md` (frontend setup and code structure).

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
| **Sora** | `font-display` | Headings, buttons, numbers, the name chip initial |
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
| `ghost` | No border, muted text | Small, quiet actions |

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
<span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent">✓</span>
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

They sit in a soft violet square: `flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-accent`. No emoji as icons, because emoji look different on every device.

### The name chip (user chip)

A letter avatar (the first letter of the name in a gradient circle) next to the name, in a fully rounded box. The name is cut with "..." when it is too long (`max-w-40 truncate`). When profile photos exist, the photo replaces the letter.

---

## Part 6. Layout and Spacing

| Part | Rule |
|---|---|
| Page column | `mx-auto max-w-6xl px-4 sm:px-6` (1152px wide at most) |
| Reading column | `max-w-3xl` for long text (the FAQ), `max-w-xl` or `max-w-md` for a paragraph |
| Space between sections | `gap-24` on the page column |
| Space inside a section | `gap-10` between the title block and the content, `gap-5` between cards |
| Header | Full width, sticky, `h-16` on phones and `sm:h-18` (72px) from 640px, frosted glass (`bg-background/75 backdrop-blur-md`) |
| Footer | Four columns from 768px (brand takes two), two from 640px, one on phones |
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

**Rules:**
1. **Never animate the first view** (the hero). It must be there at once.
2. **Respect "reduce motion".** Every movement has a `motion-reduce:` class that removes it. Colors may still change.
3. **Keep it subtle:** short distances (24 to 32px) and short times. Nothing repeats when scrolling back up.
4. **Never hide content for good.** The `<noscript>` rule in `layout.tsx` shows every reveal section when JavaScript is off.
5. A page with a side reveal needs `overflow-x-clip` on its column, so the slide never adds a sideways scrollbar. Use `clip`, not `hidden`, because `hidden` breaks the sticky header.

---

## Part 8. Shared States

Every page that loads data uses the three shared states from `src/components/ui/`, never its own version:

| State | Component | Rule |
|---|---|---|
| Loading | `<LoadingState />` | A spinning ring and "Loading..." |
| Empty | `<EmptyState title message action />` | Always say what to do next. The button is a link (`href`) or an action (`onClick`). |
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

---

## Part 11. Content Rules

1. **Describe only real features.** If a feature is not built yet, the page must say so, or the feature must be built before going live.
2. **No made-up numbers** ("1,000 students") and **no made-up quotes** presented as real.
3. Sample cards show made-up names and data only with a caption that says they are examples.
4. Simple words and short sentences, the same as the rest of the project.

---

## Change Log

| Version | Date | Change |
|---|---|---|
| v1 | 18 December 2026 | First version. The Midnight Neon theme, the Sora and Inter fonts, the shared button helper with hover and press states, the card, chip, and icon styles, layout and spacing, the scroll reveal and motion rules, the shared states, logos and photos, and the accessibility and content rules. |
