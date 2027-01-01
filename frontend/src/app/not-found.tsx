// borrows the shared card for "nothing here", so this screen matches the other missing-page screens.
import { EmptyState } from "@/components/ui/empty-state";
// borrows the full site header and footer, so the 404 page still looks like part of the site.
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
// borrows the small drawings of the buttons.
import { HomeIcon } from "@/components/ui/icons";

/**
 * the "page not found" page for every unknown address.
 * next.js shows it inside the root layout only, which no longer has a header and footer,
 * so this page adds them itself.
 */
export default function NotFound() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
          <EmptyState
            isPageTitle
            title="Page not found"
            message="Error 404. This page does not exist, or the address is wrong."
            action={{ icon: <HomeIcon className="h-4 w-4" />, label: "Go to the home page", href: "/" }}
          />
        </div>
      </main>

      <SiteFooter />
    </>
  );
}