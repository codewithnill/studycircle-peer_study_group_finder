// borrows the Link component for moving to the home page without a full reload.
import Link from "next/link";
// borrows the next.js image component for the logo.
import Image from "next/image";
// borrows the shared button classes, so the back link looks like the other quiet buttons.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { BackIcon } from "@/components/ui/icons";

/**
 * the slim header of the login and sign up screen: the logo on the left and one way back on the right.
 * it has no site links and no "Log in" or "Sign up" buttons on purpose,
 * because the screen has one job, and the form already offers both choices.
 * it is a server component: it has no state and needs no javascript in the browser.
 */
// the three settings of the button on the right. a page that gives none gets "Back to home".
type AuthHeaderProps = {
  backHref?: string;
  backLabel?: string;
  // the short words for phones.
  backShort?: string;
};

export function AuthHeader({ backHref = "/", backLabel = "Back to home", backShort = "Home" }: AuthHeaderProps) {
  return (
    <header className="border-b border-line/60">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:h-18 sm:px-6 lg:px-8">
        {/* the logo also goes home. aria-label names the link, because the picture has its own alt text. */}
        <Link
          href="/"
          aria-label="StudyCircle home"
          className="flex items-center"
        >
          {/* width and height are the size shown on screen (56px tall from 640px), not the file size (design system, part 9).
              eager and high priority, because the logo is the first thing on the screen. */}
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

        {/* the way back. the page decides where it goes and what it says. */}
        <Link href={backHref} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
          {/* the arrow is only a picture, so screen readers skip it. */}
          <BackIcon className="h-4 w-4 text-accent" />
          {/* the full words from 640px wide, a short word on phones, so the bar never crowds. */}
          <span className="hidden sm:inline">{backLabel}</span>
          <span className="sm:hidden">{backShort}</span>
        </Link>
      </div>
    </header>
  );
}
