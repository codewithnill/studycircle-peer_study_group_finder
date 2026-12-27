// Suspense shows a stand-in while a part inside it is not ready. next.js asks for it around useSearchParams.
import { Suspense } from "react";
// borrows the Metadata type, for the browser tab title.
import type { Metadata } from "next";
// borrows the shared admin page title.
import { AdminPageTitle } from "@/components/admin/admin-page-title";
// borrows the tabs with the two lists.
import { LookupsView } from "@/components/admin/lookups-view";
// borrows the shared loading state for the stand-in.
import { LoadingState } from "@/components/ui/loading-state";

// the browser tab title.
export const metadata: Metadata = {
  title: "Subjects and levels",
};

/**
 * the page at /admin/subjects. it holds both lists.
 */
export default function AdminSubjectsPage() {
  return (
    <>
      <AdminPageTitle title="Subjects and levels" note="The lists students pick from. Nothing is ever deleted." />
      <Suspense fallback={<LoadingState />}>
        <LookupsView />
      </Suspense>
    </>
  );
}
