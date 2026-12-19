// borrows the ReactNode type from react, for the "children" prop.
import type { ReactNode } from "react";
// borrows the guard that shows a page only to a logged-in person.
import { RequireAuth } from "@/components/require-auth";

// the props of this layout: the protected page inside the group.
type ProtectedLayoutProps = {
  children: ReactNode;
};

/**
 * the layout of every protected page. "(protected)" is a route group inside "(site)":
 * the brackets keep the word out of the address, so a page at (protected)/dashboard/page.tsx is still /dashboard.
 * the (site) layout around it still draws the full header and footer.
 * every page placed in this folder is checked by the guard by itself, so no page can forget the check.
 * this layout stays a server component. only the guard inside it runs in the browser.
 */
export default function ProtectedLayout({ children }: ProtectedLayoutProps) {
  return <RequireAuth>{children}</RequireAuth>;
}
