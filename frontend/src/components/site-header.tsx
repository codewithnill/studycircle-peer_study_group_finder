// borrows the Link component from next.js, for moving between pages without a full reload.
import Link from "next/link";
// borrows the Image component from next.js. it shrinks and compresses the logo automatically.
import Image from "next/image";
// borrows the interactive right side of the header. it reads "who is logged in" by itself.
import { HeaderNav } from "@/components/header-nav";

/**
 * the site header: the logo on the left, and the login state on the right.
 * a server component (no "use client"), so it sends no extra javascript to the browser.
 * it needs no props now: HeaderNav reads the login state with useAuth().
 */
export function SiteHeader() {
  return (
    // sticky top-0 keeps the header at the top while the page scrolls.
    // the see-through background with backdrop-blur gives a "frosted glass" look.
    <header className="sticky top-0 z-40 border-b border-line/70 bg-background/75 backdrop-blur-md">
            {/* the inner row: the full width of the screen, so the logo sits near the left edge and the right side near the right edge.
          only small padding stays at the edges: 16px on phones (px-4), 24px from 640px (sm:px-6), and 32px from 1024px (lg:px-8).
          64px tall on phones (h-16) and 72px from 640px wide (sm:h-18). */}
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:h-18 sm:px-6 lg:px-8">
        {/* the logo links to the home page. aria-label names the link for screen readers. */}
        <Link
          href="/"
          aria-label="StudyCircle home"
          className="flex shrink-0 items-center rounded-xl"
        >
          {/* width and height give the largest size shown on screen (224 x 56), in the 4:1 shape of the file.
              h-10 on phones and sm:h-14 from 640px wide. loading="eager" and fetchPriority="high" load it first. */}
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

        <HeaderNav />
      </div>
    </header>
  );
}