// "use client" must be the very first line. this file runs in the browser,
// because the phone menu needs to remember "open or closed" and the links need to know the current address.
"use client";

// borrows the useState hook from react. it lets the component remember a value and redraw when it changes.
import { useState } from "react";
// borrows the Link component for moving between pages without a full reload.
import Link from "next/link";
// borrows usePathname from next.js. it gives the current address (for example "/groups"),
// so the matching link can be highlighted as "the page the person is on".
import { usePathname } from "next/navigation";
// borrows the shared button classes, so these buttons match every other button in the app.
import { buttonStyles } from "@/components/ui/button-styles";

// the person data the header needs: only the name. the full user type comes with F3.
export type HeaderUser = {
  name: string;
};

// the props this component accepts from SiteHeader.
type HeaderNavProps = {
  user: HeaderUser | null;
  isLoading: boolean;
};

// the main links for a logged-in person, written once and used twice (wide screen and phone menu).
// both pages are planned but not built yet, so these links show the 404 page for now.
const NAV_LINKS = [
  { href: "/groups", label: "Find groups" },
  { href: "/dashboard", label: "My groups" },
];

/**
 * the right side of the header. it shows one of three things:
 * 1. an empty spot while the login state is still loading,
 * 2. "Log in" and "Sign up" for a logged-out visitor,
 * 3. the links, the name chip, the logout spot, and the phone menu for a logged-in person.
 */
export function HeaderNav({ user, isLoading }: HeaderNavProps) {
  // remembers whether the phone menu is open. it starts closed (false).
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // the current address, for example "/dashboard".
  const pathname = usePathname();
  // both hooks are called before any "return" on purpose: react needs hooks to run in the same order on every draw.

  // state 1: still loading. an empty box with the size of the buttons,
  // so the header does not "flash" from "Log in" to the person's name.
  if (isLoading) {
    return <div aria-hidden="true" className="h-9 w-40" />;
  }

  // state 2: logged out. both buttons stay visible on phones too, because they are the main actions of the site.
  // the /login and /register pages come in chat 2, so these links show the 404 page for now.
  if (user === null) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className={buttonStyles({ variant: "outline", size: "sm" })}>
          Log in
        </Link>
        <Link href="/register" className={buttonStyles({ variant: "primary", size: "sm" })}>
          Sign up
        </Link>
      </div>
    );
  }

  // the first letter of the name for the small round avatar. trim() removes spaces at the ends.
  // "?" is a backup, in case a name is ever empty.
  const initial = user.name.trim().charAt(0).toUpperCase() || "?";

  // a small helper: true when a link points to the current page.
  const isCurrent = (href: string) => pathname === href;

  // state 3: logged in.
  // safety: the name is shown as plain text inside {}, so react escapes it.
  // a name like "<script>" shows as text and never runs as code.
  return (
    <>
      {/* the wide-screen version. "hidden md:flex" hides it on phones and shows it from 768px wide and up. */}
      <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
        <ul className="flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              {/* aria-current="page" tells screen readers that this link is the page being shown.
                  the current link also gets a brighter look, so the person always knows where they are. */}
              <Link
                href={link.href}
                aria-current={isCurrent(link.href) ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isCurrent(link.href)
                    ? "bg-surface text-foreground"
                    : "text-muted hover:bg-surface hover:text-foreground"
                }`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* the name chip: a round initial with the brand gradient, and the name next to it.
            max-w and truncate cut a very long name with "..." so the header never breaks. */}
        <div className="ml-3 flex items-center gap-2 rounded-full border border-line bg-surface/70 py-1 pl-1 pr-3">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-linear-to-br from-primary-strong to-electric font-display text-xs font-bold text-white"
          >
            {initial}
          </span>
          <span className="max-w-40 truncate text-sm font-medium text-foreground">{user.name}</span>
        </div>

        {/* TODO(F8): the real logout button goes here, with the login page in chat 2. */}
        <div data-part="logout-spot" />
      </nav>

      {/* the phone version. "md:hidden" shows it only on screens narrower than 768px. */}
      <div className="md:hidden">
        {/* the ☰ button. it shows ✕ while the menu is open.
            aria-expanded tells screen readers whether the menu is open, and aria-label gives the icon a readable name. */}
        <button
          type="button"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          // flips the value. the arrow form (open) => !open always uses the newest value.
          onClick={() => setIsMenuOpen((open) => !open)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-lg text-foreground transition hover:border-primary"
        >
          <span aria-hidden="true">{isMenuOpen ? "✕" : "☰"}</span>
        </button>

        {/* the menu panel, drawn only while it is open.
            absolute with inset-x-0 and top-full places it right below the sticky header, across its full width. */}
        {isMenuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Main"
            className="absolute inset-x-0 top-full px-4 pt-2"
          >
            {/* the panel card: clearly rounded corners, a border, and the violet glow. */}
            <div className="rounded-2xl border border-line bg-surface/95 p-3 shadow-glow backdrop-blur-md">
              {/* the name chip on top, so the person sees who is logged in. */}
              <div className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-primary-strong to-electric font-display text-sm font-bold text-white"
                >
                  {initial}
                </span>
                <span className="truncate text-sm font-medium text-foreground">{user.name}</span>
              </div>

              <ul className="flex flex-col gap-1 border-t border-line pt-2">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    {/* clicking a link also closes the menu, so the next page does not open with the menu covering it. */}
                    <Link
                      href={link.href}
                      aria-current={isCurrent(link.href) ? "page" : undefined}
                      onClick={() => setIsMenuOpen(false)}
                      className={`block rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        isCurrent(link.href)
                          ? "bg-surface-raised text-foreground"
                          : "text-muted hover:bg-surface-raised hover:text-foreground"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>

              {/* TODO(F8): the real logout button goes here too, for phones. */}
              <div data-part="logout-spot-mobile" />
            </div>
          </nav>
        )}
      </div>
    </>
  );
}