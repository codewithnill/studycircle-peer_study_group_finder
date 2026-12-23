// Metadata is the type for the browser tab title. "import type" loads no running code.
import type { Metadata } from "next";
// borrows the shared empty state, which has a title, a short message, and one button.
import { EmptyState } from "@/components/ui/empty-state";

// the browser tab title.
export const metadata: Metadata = {
  title: "Create a group",
};

/**
 * the page at /groups/new. it is a short stand-in until the create group form is built.
 * without it, the address would be read by /groups/[id] and say that the group does not exist.
 */
export default function NewGroupPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Create your own group</h1>
      <EmptyState
        title="Coming soon"
        message="Creating a group is not ready yet. Until then, look for a group to join."
        action={{ label: "Back to Find groups", href: "/groups" }}
      />
    </div>
  );
}
