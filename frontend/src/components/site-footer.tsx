// borrows the Link component from next.js, for moving between pages without a full reload.
import Link from "next/link";
// borrows the Image component from next.js, for the logo.
import Image from "next/image";
// borrows the "Account" links, which change with the login state.
import { FooterAccountLinks } from "@/components/footer-account-links";
// borrows the "Contact" link, which is hidden for the admin.
import { FooterContactEmail, FooterContactLink } from "@/components/footer-contact-link";
// borrows the small drawings shown before the links.
import { GridIcon, HelpIcon, InfoIcon, PlayIcon, StarIcon } from "@/components/ui/icons";
// borrows the shared look of a footer link.
import { FOOTER_LINK_CLASSES } from "@/components/footer-link-styles";

// the footer link columns. each link points somewhere real:
// a landing page section (it works now, from every page), or a page that comes in chat 2.
// the "Contact" link is added separately below, because the admin must not see it.
const FOOTER_COLUMNS = [
  {
    title: "Explore",
        links: [
      { href: "/#features", label: "Features", Icon: GridIcon },
      { href: "/#how-it-works", label: "How it works", Icon: PlayIcon },
      { href: "/#leaders", label: "For group leaders", Icon: StarIcon },
      { href: "/#faq", label: "FAQ", Icon: HelpIcon },
      { href: "/#about", label: "About", Icon: InfoIcon },
    ],
  },
];

/**
 * the site footer: the logo with a short line, the link columns, and the copyright line.
 * a server component (no "use client"), so it sends no javascript to the browser.
 */
export function SiteFooter() {
  // reads the current year, so the copyright line never needs a manual change.
  // on a page built ahead of time, the year is fixed at build time. a new build updates it.
  const currentYear = new Date().getFullYear();

  return (
    // a thin line on top separates the footer from the page.
    // the slightly darker see-through background sets the footer apart from the content above.
    <footer className="border-t border-line/70 bg-background/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-12 sm:px-6">
        {/* the top part: one column below 1024px, and three columns from there.
            the first two columns are wider, because they hold the email box and two rows of links. */}
        <div className="grid gap-8 lg:grid-cols-[1.3fr_1.5fr_0.8fr]">
          {/* the brand column: the logo, the short line about the app, and the team email. */}
          <div className="flex min-w-0 flex-col gap-4">
            <Link href="/" aria-label="StudyCircle home" className="w-fit rounded-xl">
              {/* the same dark logo as the header, a little smaller (40px tall, 160px wide).
                  it loads lazily, because the footer is at the bottom of the page. */}
              <Image
                src="/logos/studycircle-logo-dark.png"
                alt="StudyCircle"
                width={160}
                height={40}
                className="h-10 w-auto"
              />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-muted">
              Find and manage study groups at your university.
            </p>
            <FooterContactEmail />
          </div>

          {/* the link columns. each one is a small labelled group of links. */}
          {FOOTER_COLUMNS.map((column) => (
            // <nav> with aria-label tells screen readers what this group of links is for.
            <nav key={column.title} aria-label={column.title} className="flex flex-col gap-4">
              {/* the column title in small capitals, like the section labels on the landing page. */}
              <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                {column.title}
              </h2>
              {/* two columns of links, to keep the footer short. */}
              <ul className="grid grid-cols-2 gap-x-5 gap-y-3">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={FOOTER_LINK_CLASSES}>
                      <link.Icon />
                      {link.label}
                    </Link>
                  </li>
                ))}
                {column.title === "Explore" && <FooterContactLink />}
              </ul>
            </nav>
          ))}

          {/* the "Account" column. it is a small browser part, because it must know who is logged in. */}
          <FooterAccountLinks />
        </div>

        {/* the bottom line: a thin divider, then the copyright on the left and the tagline on the right.
            on phones the two texts stack and center. */}
        <div className="flex flex-col items-center justify-between gap-2 border-t border-line/70 pt-6 text-center text-xs text-muted sm:flex-row sm:text-left">
          <p>© {currentYear} StudyCircle</p>
          <p>Find your study group.</p>
        </div>
      </div>
    </footer>
  );
}