// borrows the Link component for the button back to the home page.
import Link from "next/link";
// borrows the full site header and footer, so the 404 page still looks like part of the site.
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";

/**
 * the "page not found" page for every unknown address.
 * next.js shows it inside the root layout only, which no longer has a header and footer,
 * so this page adds them itself.
 * the links "Find groups" and "My groups" lead here until those pages are built.
 */
export default function NotFound() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">404</p>
          <h1 className="font-display text-3xl font-bold tracking-tight">Page not found</h1>
          <p className="text-muted">This page does not exist yet, or the address is wrong.</p>
          <Link href="/" className={buttonStyles({ variant: "primary" })}>
            Go to the home page
          </Link>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}