// Suspense shows a stand-in while a part inside it is not ready. next.js asks for it around useSearchParams.
import { Suspense } from "react";
// Metadata is the type for the browser tab title. "import type" loads no running code.
import type { Metadata } from "next";
// borrows the part that loads and draws the group.
import { GroupView } from "@/components/groups/group-view";
// borrows the shared loading state for the stand-in.
import { LoadingState } from "@/components/ui/loading-state";

// the browser tab title.
export const metadata: Metadata = {
  title: "Study group",
};

// next.js gives the "[id]" part of the address as a "promise" (a value that arrives a moment later).
type GroupPageProps = {
  params: Promise<{ id: string }>;
};

/**
 * the page at /groups/[id]. the square brackets mean that any text can stand in that place.
 * it sits inside the (protected) folder, so only a logged-in person sees it.
 */
export default async function GroupPage({ params }: GroupPageProps) {
  // waits for the id from the address.
  const { id } = await params;

  // "key" makes react start fresh when the address moves to another group,
  // so the old group never shows under the new address.
  return (
    <Suspense fallback={<LoadingState />}>
      <GroupView key={id} groupId={id} />
    </Suspense>
  );
}
