// Metadata is the type for the browser tab title. "import type" loads no running code.
import type { Metadata } from "next";
// borrows the part that loads and draws the page.
import { StudyHub } from "@/components/dashboard/study-hub";

// the browser tab title.
export const metadata: Metadata = {
  title: "Study hub",
};

/**
 * the page at /dashboard. it sits inside the (protected) folder, so only a logged-in person sees it.
 */
export default function DashboardPage() {
  return <StudyHub />;
}
