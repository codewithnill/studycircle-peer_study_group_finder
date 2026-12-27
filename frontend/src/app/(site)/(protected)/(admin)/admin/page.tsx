// borrows the Metadata type, for the browser tab title.
import type { Metadata } from "next";
// borrows Suspense: it shows a stand-in while the part inside is not ready.
import { Suspense } from "react";
// borrows the dashboard: title, filter buttons, cards, and graphs.
import { DashboardView } from "@/components/admin/dashboard-view";
// borrows the shared loading state.
import { LoadingState } from "@/components/ui/loading-state";

// the browser tab title.
// safety: the word "admin" is left out, because a student who opens this address can still see the tab.
export const metadata: Metadata = {
  title: "Dashboard",
};

/**
 * the page at /admin.
 */
export default function AdminDashboardPage() {
  return (
    // the view reads the address, and next.js asks for "Suspense" around any part that does.
    <Suspense fallback={<LoadingState />}>
      <DashboardView />
    </Suspense>
  );
}
