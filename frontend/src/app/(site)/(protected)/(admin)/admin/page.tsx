// borrows the Metadata type, for the browser tab title.
import type { Metadata } from "next";
// borrows the shared admin page title.
import { AdminPageTitle } from "@/components/admin/admin-page-title";
// borrows the four number cards.
import { DashboardStats } from "@/components/admin/dashboard-stats";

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
    <>
      <AdminPageTitle title="Dashboard" note="How the platform is being used." />
      <DashboardStats />
    </>
  );
}
