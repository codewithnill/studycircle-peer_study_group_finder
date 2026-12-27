// Suspense shows a stand-in while a part inside it is not ready. next.js asks for it around useSearchParams.
import { Suspense } from "react";
// borrows the Metadata type, for the browser tab title.
import type { Metadata } from "next";
// borrows the shared admin page title.
import { AdminPageTitle } from "@/components/admin/admin-page-title";
// borrows the users table.
import { UsersTable } from "@/components/admin/users-table";
// borrows the shared loading state for the stand-in.
import { LoadingState } from "@/components/ui/loading-state";

// the browser tab title.
export const metadata: Metadata = {
  title: "Users",
};

/**
 * the page at /admin/users.
 */
export default function AdminUsersPage() {
  return (
    <>
      <AdminPageTitle title="Users" note="Find an account. Newest first." />
      <Suspense fallback={<LoadingState />}>
        <UsersTable />
      </Suspense>
    </>
  );
}
