// Suspense shows a stand-in while a part inside it is not ready. next.js asks for it around useSearchParams.
import { Suspense } from "react";
// Metadata is the type for the browser tab title. "import type" loads no running code.
import type { Metadata } from "next";
// borrows the part that loads and draws the requests.
import { MyRequests } from "@/components/join-requests/my-requests";
// borrows the shared loading state for the stand-in.
import { LoadingState } from "@/components/ui/loading-state";

// the browser tab title.
export const metadata: Metadata = {
  title: "Join requests",
};

/**
 * the page at /requests. it sits inside the (protected) folder, so only a logged-in person sees it.
 */
export default function RequestsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <MyRequests />
    </Suspense>
  );
}
