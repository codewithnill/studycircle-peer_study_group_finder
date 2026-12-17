/**
 * the site footer: the copyright line and a short tagline.
 * a server component (no "use client"), so it sends no javascript to the browser.
 * footer links (about, privacy, contact) come later, when those pages exist.
 */
export function SiteFooter() {
  // reads the current year, so the copyright line never needs a manual change.
  // on a page built ahead of time, the year is fixed at build time. a new build updates it.
  const currentYear = new Date().getFullYear();

  return (
    // a thin line on top separates the footer from the page content.
    <footer className="border-t border-line/70">
      {/* one centered row on wide screens. flex-wrap lets the texts stack on a narrow phone. */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-8 text-center text-sm text-muted sm:px-6">
        <p>© {currentYear} StudyCircle</p>
        {/* the dot is only decoration, so aria-hidden tells screen readers to skip it. */}
        <span aria-hidden="true" className="text-line">
          ·
        </span>
        <p>Find your study group.</p>

        {/* footer links spot: about, privacy, and contact links go here later. */}
        <div data-part="footer-links-spot" />
      </div>
    </footer>
  );
}