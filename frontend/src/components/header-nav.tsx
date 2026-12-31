// "use client" must be the very first line. this file runs in the browser,
// because it reads the login state, remembers whether the phone menu is open, and reads the current address.
"use client";

// borrows the small label of the project.
import { Tooltip } from "@/components/ui/tooltip";
// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows the Link component for moving between pages without a full reload.
import Link from "next/link";
// borrows usePathname from next.js. it gives the current address, so the matching link can be highlighted.
import { usePathname } from "next/navigation";
// borrows the hook that reads "who is logged in" from the shared AuthProvider.
import { useAuth } from "@/hooks/use-auth";
// borrows the hook that tells if a text is cut with "...".
import { useIsCut } from "@/hooks/use-is-cut";
// borrows the hook that downloads a private photo, and the round picture that shows it.
import { usePhoto } from "@/hooks/use-photo";
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the name of the "profile photo changed" event.
import { PHOTO_CHANGED_EVENT } from "@/lib/profile";
// borrows the shared button classes.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the bell, and the hook that counts the unread notifications.
import { BellLink } from "@/components/notifications/bell-link";
import { useUnreadNotifications } from "@/hooks/use-unread-notifications";
// borrows the message button, which opens the chat list.
import { MessagesButton } from "@/components/messages/messages-button";
// borrows the logout button, used on wide screens and in the phone menu.
import { LogoutButton } from "@/components/logout-button";
// borrows the small drawings shown in the phone menu.
import { ClockIcon, FlagIcon, GroupsIcon, LoginIcon, LogoutIcon, PersonAddIcon, PlusIcon, RequestsIcon, SearchIcon, CloseIcon, MenuLinesIcon } from "@/components/ui/icons";

// how long each faint line of the name chip's ring is, out of 100.
const RING_LINES = [40, 32, 24, 16, 8];

// the main links for a logged-in person, written once and used twice (wide screen and phone menu).
// "/dashboard" is the "study hub" page.
const NAV_LINKS = [
  // "Icon" is the drawing shown before the words in the phone menu.
  { href: "/dashboard", label: "Study hub", Icon: GroupsIcon },
  { href: "/groups", label: "Find groups", Icon: SearchIcon },
  { href: "/groups/new", label: "Create group", Icon: PlusIcon },
  { href: "/requests", label: "Join requests", Icon: RequestsIcon },
];

// the only links an admin gets. the admin manages the platform and does not study in groups.
// safety: hiding a link protects nothing by itself. the admin pages and the server check the role.
const ADMIN_LINKS = [
  { href: "/admin", label: "Dashboard", Icon: GroupsIcon },
  { href: "/admin/users", label: "Users", Icon: SearchIcon },
  { href: "/admin/groups", label: "Groups", Icon: RequestsIcon },
  { href: "/admin/subjects", label: "Subjects and levels", Icon: PlusIcon },
  { href: "/admin/reports", label: "Reports", Icon: FlagIcon },
  { href: "/admin/activity", label: "Activity", Icon: ClockIcon },
];

// the main links for a logged-out visitor, shown in the header from 768px wide.
// each one means "the home page, at the section with that id", so the links work from every page.
const GUEST_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#about", label: "About" },
  { href: "/#faq", label: "FAQ" },
  // the section with the message form. a visitor can write to the team without an account.
  { href: "/#contact", label: "Contact us" },
];

/**
 * the right side of the header. it shows one of three things:
 * 1. an empty spot while the login state is still loading,
 * 2. "Log in" and "Sign up" for a logged-out visitor (also when the server did not answer),
 * 3. the links, the name chip, the logout button, and the phone menu for a logged-in person.
 */
export function HeaderNav() {
  // reads the shared login state. "user" is the person from GET /auth/me, or null.
  const { status, user } = useAuth();
  // remembers whether the phone menu is open. it starts closed (false).
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // the current address, for example "/dashboard".
  const pathname = usePathname();
  // tells if the name in the header is cut, so the full name can be shown in the label.
  const [chipNameRef, isChipNameCut] = useIsCut(user?.name ?? "");
  // all hooks are called before any "return" on purpose: react needs hooks to run in the same order on every draw.

  // raised after a photo upload or removal, so the circle is loaded again.
  const [photoVersion, setPhotoVersion] = useState(0);
  // listens for the photo event while the header is on screen.
  useEffect(() => {
    const reloadPhoto = () => setPhotoVersion((value) => value + 1);
    window.addEventListener(PHOTO_CHANGED_EVENT, reloadPhoto);
    return () => window.removeEventListener(PHOTO_CHANGED_EVENT, reloadPhoto);
  }, []);
  // the own profile photo. a person without one gets a 404, and the letters stay.
  const photo = usePhoto(user ? `/api/v1/users/${user.id}/avatar` : null, photoVersion);

  // only a student gets notifications, so nothing is asked for anyone else.
  const isStudent = status === "logged-in" && user !== null && user.role !== "admin";
  const unread = useUnreadNotifications(isStudent ? user.id : null, pathname);

  // state 1: still loading. an empty box with the size of the buttons,
  // so the header does not "flash" from "Log in" to the person's name.
  if (status === "loading") {
    return <div aria-hidden="true" className="h-9 w-40" />;
  }

  // state 2: logged out, or the server did not answer ("error").
  // showing "Log in" and "Sign up" keeps the site usable when the server is down.
  if (status !== "logged-in" || user === null) {
    return (
      <div className="flex items-center gap-2">
        {/* the main links for visitors, only from 768px wide (hidden md:flex).
            on phones they are left out, because four more links would crowd the header. */}
        <nav aria-label="Main" className="mr-2 hidden items-center gap-1 md:flex">
          {GUEST_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* less space inside on phones, and "whitespace-nowrap" keeps each button on one line. */}
        <Link href="/login" className={`${flatButtonStyles({ variant: "outline", size: "sm" })} whitespace-nowrap max-sm:gap-1! max-sm:px-2!`}>
          <LoginIcon className="h-4 w-4 shrink-0 text-accent" />
          Log in
        </Link>
        <Link href="/register" className={`${flatButtonStyles({ variant: "primary", size: "sm" })} whitespace-nowrap max-sm:gap-1! max-sm:px-2!`}>
          <PersonAddIcon className="h-4 w-4 shrink-0" />
          Sign up
        </Link>
      </div>
    );
  }

  // a small helper: true when a link points to the current page.
  const isCurrent = (href: string) => pathname === href;
  // picks the menu of this person's role.
  const links = user.role === "admin" ? ADMIN_LINKS : NAV_LINKS;

  // state 3: logged in.
  // safety: the name is shown as plain text inside {}, so react escapes it.
  // a name like "<script>" shows as text and never runs as code.
  return (
    <>
      {/* the wide-screen version. a student sees it from 1280px wide (xl), because the links and the bell need the room.
          an admin sees it from 1024px wide (lg), as before. */}
      <nav aria-label="Main" className={`hidden items-center gap-1 ${isStudent ? "xl:flex" : "lg:flex"}`}>
        <ul className="flex items-center gap-1">
          {links.map((link) => (
            <li key={link.href}>
              {/* aria-current="page" tells screen readers that this link is the page being shown. */}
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

        {/* the message button and the bell, before the name chip. admins have neither. */}
        {isStudent && (
          <span className="ml-2 flex gap-3">
            <MessagesButton />
            <BellLink count={unread} isCurrent={isCurrent("/notifications")} />
          </span>
        )}

        {/* the name chip: the photo or two letters, and the name. it opens the own profile.
            max-w and truncate cut a very long name with "..." so the header never breaks. */}
        <Tooltip label={isChipNameCut ? `${user.name}\nMy profile` : "My profile"} className="ml-3 flex">
          <Link
            href="/profile"
            aria-current={isCurrent("/profile") ? "page" : undefined}
            // "chip-ring" shows the violet line that runs round the chip. its rules are in globals.css.
            className="chip-ring flex items-center gap-2 rounded-full border border-line bg-surface/70 py-1 pr-3 pl-1 transition"
          >
            {/* the drawing of the running line. "aria-hidden" hides it from screen readers, as it is only decoration. */}
            <svg aria-hidden="true" className="chip-ring-line">
              {RING_LINES.map((length) => (
                // "strokeDasharray" means: an empty part first, then a drawn part of this length.
                <rect key={length} pathLength={100} strokeDasharray={`0 ${100 - length} ${length} 0`} />
              ))}
            </svg>
            <UserAvatar userId={user.id} name={user.name} src={photo} className="h-7 w-7 text-xs" />
            <span ref={chipNameRef} className="max-w-40 truncate text-sm font-medium text-foreground">{user.name}</span>
            <span className="sr-only">, my profile</span>
          </Link>
        </Tooltip>

        {/* the logout button, a quiet ghost button after the name chip. */}
        <LogoutButton className="ml-1 rounded-md! border border-line bg-surface/60 whitespace-nowrap text-foreground! hover:border-primary" icon={<LogoutIcon className="h-4 w-4 text-danger" />} />
      </nav>

      {/* the menu version, shown only while the wide version is hidden. */}
      <div className={`flex items-center gap-3 ${isStudent ? "xl:hidden" : "lg:hidden"}`}>
        {/* on small screens the two buttons stay outside the menu, so news is seen at once. */}
        {isStudent && <MessagesButton onClick={() => setIsMenuOpen(false)} />}
        {isStudent && <BellLink count={unread} isCurrent={isCurrent("/notifications")} onClick={() => setIsMenuOpen(false)} />}
        {/* the menu button: three lines, and a red cross while the menu is open. */}
        <button
          type="button"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          // flips the value. the arrow form (open) => !open always uses the newest value.
          onClick={() => setIsMenuOpen((open) => !open)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-lg text-foreground transition hover:border-primary"
        >
          {isMenuOpen ? <CloseIcon className="h-5 w-5 text-danger" /> : <MenuLinesIcon className="h-5 w-5" />}
        </button>

        {/* the menu panel, drawn only while it is open, right below the sticky header. */}
        {isMenuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Main"
            className="absolute inset-x-0 top-full px-4 pt-2"
          >
            <div className="rounded-2xl border border-line bg-surface p-3 shadow-glow">
              {/* the name chip on top. it opens the own profile and closes the menu. */}
              <Link
                href="/profile"
                aria-current={isCurrent("/profile") ? "page" : undefined}
                onClick={() => setIsMenuOpen(false)}
                className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2 transition hover:bg-surface-raised"
              >
                <UserAvatar userId={user.id} name={user.name} src={photo} className="h-8 w-8 text-sm" />
                <span className="min-w-0 truncate text-sm font-medium text-foreground">{user.name}</span>
                <span className="ml-auto shrink-0 text-xs text-muted">My profile</span>
              </Link>

              <ul className="flex flex-col gap-1 border-t border-line pt-2">
                {links.map((link) => (
                  <li key={link.href}>
                    {/* clicking a link also closes the menu. */}
                    <Link
                      href={link.href}
                      aria-current={isCurrent(link.href) ? "page" : undefined}
                      onClick={() => setIsMenuOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                        isCurrent(link.href)
                          ? "bg-surface-raised text-foreground"
                          : "text-muted hover:bg-surface-raised hover:text-foreground"
                      }`}
                    >
                      {/* the drawing in a soft violet square (design system, part 5). */}
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-accent">
                        <link.Icon />
                      </span>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>

              {/* the logout button for phones, full width under a thin line.
                  after a good logout the menu closes, so it is not open again after the next login. */}
              <div className="mt-2 border-t border-line pt-2">
                {/* the "!" at the end of a class makes it win over the shared button classes,
                    so this button lines up with the links above and is tall enough to tap. */}
                <LogoutButton
                  className="h-auto! w-full justify-start! gap-3! px-3! py-2!"
                  icon={
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-raised">
                      <LogoutIcon />
                    </span>
                  }
                  onLoggedOut={() => setIsMenuOpen(false)}
                />
              </div>
            </div>
          </nav>
        )}
      </div>
    </>
  );
}
