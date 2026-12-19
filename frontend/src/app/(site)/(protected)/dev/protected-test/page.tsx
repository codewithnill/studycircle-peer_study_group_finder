// notFound stops the page and shows the standard 404 page instead.
import { notFound } from "next/navigation";
// Metadata is the type for the page title and search engine settings. "import type" loads no running code.
import type { Metadata } from "next";
// the small panel that shows who is logged in. it lives in the same folder.
// only a file named page.tsx becomes an address, so that file is not a page by itself.
import { ProtectedTestPanel } from "./protected-test-panel";

// the browser tab title, plus a note that tells search engines not to list this page.
export const metadata: Metadata = {
  title: "Protected test (development only)",
  robots: { index: false, follow: false },
};

/**
 * the page at http://localhost:3001/dev/protected-test.
 * it sits inside the (protected) group, so the guard shows it only to a logged-in person.
 * it is the test page for the protected pages until /dashboard is built.
 * this is a server component (no "use client" line), so the check below runs on the server.
 */
export default function ProtectedTestPage() {
  // safety: this page is a development tool only, like the cookie test page.
  // next build and next start set NODE_ENV to "production", so a real deployment answers with 404.
  // the page must still be removed before going live, together with the other dev pages.
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  // in development, show the panel.
  return <ProtectedTestPanel />;
}
