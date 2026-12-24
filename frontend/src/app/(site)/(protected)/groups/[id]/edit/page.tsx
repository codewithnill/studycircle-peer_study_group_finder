// Metadata is the type for the browser tab title. "import type" loads no running code.
import type { Metadata } from "next";
// borrows the part that loads the group and shows the edit form.
import { GroupEdit } from "@/components/groups/group-edit";

// the browser tab title.
export const metadata: Metadata = {
  title: "Edit group",
};

// next.js gives the "[id]" part of the address as a "promise" (a value that arrives a moment later).
type EditGroupPageProps = {
  params: Promise<{ id: string }>;
};

/**
 * the page at /groups/[id]/edit. it sits inside the (protected) folder,
 * so only a logged-in person sees it.
 */
export default async function EditGroupPage({ params }: EditGroupPageProps) {
  // waits for the id from the address.
  const { id } = await params;

  // "key" makes react start fresh when the address moves to another group.
  return <GroupEdit key={id} groupId={id} />;
}
