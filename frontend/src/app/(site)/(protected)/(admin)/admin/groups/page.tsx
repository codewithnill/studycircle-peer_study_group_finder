// Suspense shows a stand-in while a part inside it is not ready. next.js asks for it around useSearchParams.
import { Suspense } from "react";
// borrows the Metadata type, for the browser tab title.
import type { Metadata } from "next";
// borrows the shared admin page title.
import { AdminPageTitle } from "@/components/admin/admin-page-title";
// borrows the groups table.
import { GroupsTable } from "@/components/admin/groups-table";
// borrows the shared loading state for the stand-in.
import { LoadingState } from "@/components/ui/loading-state";

// the browser tab title.
export const metadata: Metadata = {
  title: "Groups",
};

/**
 * the page at /admin/groups.
 */
export default function AdminGroupsPage() {
  return (
    <>
      <AdminPageTitle title="Groups" note="Every group on the platform. Newest first." />
      <Suspense fallback={<LoadingState />}>
        <GroupsTable />
      </Suspense>
    </>
  );
}
