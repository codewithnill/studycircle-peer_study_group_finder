// borrows notFound from next.js. calling it shows the 404 page instead of this page.
import { notFound } from "next/navigation";
// borrows the "Metadata" type, so typescript can check the tab title below.
import type { Metadata } from "next";
// borrows the interactive preview, which lives next to this page.
import { StatesPreview } from "./states-preview";

// the tab title. the root layout's template turns it into "States preview · StudyCircle".
export const metadata: Metadata = {
  title: "States preview",
};

/**
 * a development-only page at /dev/states that shows every shared state (loading, empty, error) at once,
 * so their look can be checked before real pages use them.
 * this page is a server component. it only decides whether to show the preview.
 */
export default function DevStatesPage() {
  // safety: a production build shows the 404 page here, so visitors never see this test page.
  // like /dev/cookie-test, this page must be deleted before going live.
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <StatesPreview />;
}