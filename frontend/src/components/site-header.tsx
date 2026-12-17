// borrows the Link component from next.js, for moving between pages without a full reload.
import Link from "next/link";
// borrows the Image component from next.js. it shrinks and compresses the logo automatically,
// so the browser downloads a small file instead of the 2400px original.
import Image from "next/image";
// borrows the interactive right side of the header and the HeaderUser type.
import { HeaderNav, type HeaderUser } from "@/components/header-nav";

// the props this component accepts from the root layout.
type SiteHeaderProps = {
  // the logged-in person, or null for a logged-out visitor.
  user: HeaderUser | null;
  // true while the app is still asking the server "who is logged in?".
  isLoading: boolean;
};

/**
 * the site header: the logo on the left, and the login state on the right.
 * a server component (no "use client"), so it sends no extra javascript to the browser.
 */
export function SiteHeader({ user, isLoading }: SiteHeaderProps) {
  return (
    // sticky top-0 keeps the header at the top while the page scrolls.
    // the see-through background with backdrop-blur gives a "frosted glass" look.
    // the sticky header also anchors the phone menu panel, which opens right below it.
    <header className="sticky top-0 z-40 border-b border-line/70 bg-background/75 backdrop-blur-md">
      {/* the inner row: 64px tall on phones (h-16) and 72px tall from 640px wide (sm:h-18),
          so the bigger logo has room. centered, and limited in width on wide screens. */}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-18 sm:px-6">
        {/* the logo links to the home page, which most websites do.
            aria-label gives the link a clear name for screen readers: "StudyCircle home". */}
        <Link
          href="/"
          aria-label="StudyCircle home"
          className="flex shrink-0 items-center rounded-xl"
        >
          {/* the dark-mode logo from public/logos/. files in public/ are served from the site root,
              so "public/logos/x.png" is written as "/logos/x.png".
              width and height give the largest size shown on screen (224 x 56), in the same 4:1 shape as the file (2400 x 600).
              next.js uses them to make small copies of the big file, and to keep the space reserved
              so the header does not "jump" while the logo loads.
              h-10 w-auto: 40px tall on phones, so the logo and both buttons fit in one row.
              sm:h-14: 56px tall from 640px wide and up, where there is more room.
              loading="eager" and fetchPriority="high" load the logo first, because it is at the top of every page. */}
          <Image
            src="/logos/studycircle-logo-dark.png"
            alt="StudyCircle"
            width={224}
            height={56}
            loading="eager"
            fetchPriority="high"
            className="h-10 w-auto sm:h-14"
          />
        </Link>

        {/* the right side of the header. it changes with the login state. */}
        <HeaderNav user={user} isLoading={isLoading} />
      </div>
    </header>
  );
}