// Metadata is the type for the browser tab title. "import type" loads no running code.
import type { Metadata } from "next";
// Suspense shows a stand-in while a part is not ready. next.js needs it around code that reads the address.
import { Suspense } from "react";
// borrows the create page body.
import { GroupCreate } from "@/components/groups/group-create";
// borrows the shared loading state.
import { LoadingState } from "@/components/ui/loading-state";

// the browser tab title.
export const metadata: Metadata = {
  title: "Create a group",
};

/**
 * the page at /groups/new. it sits inside the (protected) folder, so only a logged-in person sees it.
 */
export default function NewGroupPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <GroupCreate />
    </Suspense>
  );
}
