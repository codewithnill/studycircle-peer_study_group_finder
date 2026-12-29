// borrows the ReactNode type from react, for the "children" prop.
import type { ReactNode } from "react";
// borrows the full site header and footer.
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
// borrows the wrapper that hides its content on the pages that need a login.
import { HideOnProtected } from "@/components/hide-on-protected";
// borrows the holder of the chat list and the chat window opened from it.
import { ChatDockProvider } from "@/components/messages/chat-dock-provider";

// the props of this layout: the current page inside the group.
type SiteLayoutProps = {
  children: ReactNode;
};

/**
 * the layout of the normal site pages (the landing page now, and later the groups and dashboard pages).
 * "(site)" is a route group: the brackets keep the word out of the address, so the landing page is still "/".
 * it puts the full header above the page. the full footer shows below public pages only.
 */
export default function SiteLayout({ children }: SiteLayoutProps) {
  return (
    <ChatDockProvider>
      <SiteHeader />

      {/* the main area: the current page shows here.
          tabIndex={-1} lets the skip link move the focus here. flex-1 pushes the footer to the bottom of short pages. */}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>

      {/* the pages inside (protected) get no footer. */}
      <HideOnProtected>
        <SiteFooter />
      </HideOnProtected>
    </ChatDockProvider>
  );
}