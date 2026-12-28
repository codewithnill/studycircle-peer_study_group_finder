// Suspense shows a stand-in while a part inside it is not ready. next.js asks for it around useSearchParams.
import { Suspense } from "react";
// borrows the Metadata type, for the browser tab title.
import type { Metadata } from "next";
// borrows the shared admin page title.
import { AdminPageTitle } from "@/components/admin/admin-page-title";
// borrows the reports queue.
import { ReportsTable } from "@/components/admin/reports-table";
// borrows the shared loading state for the stand-in.
import { LoadingState } from "@/components/ui/loading-state";

// the browser tab title.
export const metadata: Metadata = {
  title: "Reports",
};

/**
 * the page at /admin/reports.
 * safety: the folder "(admin)" has a layout that hides these pages from students,
 * and the server checks the role on every request.
 */
export default function AdminReportsPage() {
  return (
    <>
      <AdminPageTitle title="Reports" note="Read a report, then decide. Oldest first." />
      <Suspense fallback={<LoadingState />}>
        <ReportsTable />
      </Suspense>
    </>
  );
}
