// Suspense shows a stand-in while a part inside it is not ready. next.js asks for it around useSearchParams.
import { Suspense } from "react";
// borrows the Metadata type, for the browser tab title.
import type { Metadata } from "next";
// borrows the timeline of admin actions.
import { ActivityLog } from "@/components/admin/activity-log";
// borrows the shared admin page title.
import { AdminPageTitle } from "@/components/admin/admin-page-title";
// borrows the shared loading state for the stand-in.
import { LoadingState } from "@/components/ui/loading-state";

// the browser tab title.
export const metadata: Metadata = {
  title: "Activity",
};

/**
 * the page at /admin/activity.
 * safety: the folder "(admin)" has a layout that hides these pages from students,
 * and the server checks the role on every request.
 */
export default function AdminActivityPage() {
  return (
    <>
      <AdminPageTitle title="Activity" note="What admins have done. Newest first." />
      <Suspense fallback={<LoadingState />}>
        <ActivityLog />
      </Suspense>
    </>
  );
}
