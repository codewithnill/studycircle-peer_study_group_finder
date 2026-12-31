// borrows the shared card for "nothing here", so this screen matches the other missing-page screens.
import { EmptyState } from "@/components/ui/empty-state";
// borrows the small drawings of the buttons.
import { HomeIcon } from "@/components/ui/icons";

/**
 * the "page not found" screen for pages inside the "(site)" folder.
 * the "(site)" layout already draws the header, so this file must not add one.
 * the other not-found file, one folder up, still serves addresses that match no page.
 */
export default function SiteNotFound() {
  return (
    // the same width and spacing as the other missing-page screens.
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <EmptyState
        isPageTitle
        title="Page not found"
        message="Error 404. This page does not exist, or the address is wrong."
        action={{ icon: <HomeIcon className="h-4 w-4" />, label: "Go to the home page", href: "/" }}
      />
    </div>
  );
}
