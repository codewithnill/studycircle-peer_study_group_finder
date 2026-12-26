// borrows the Metadata type, which describes the tab title.
import type { Metadata } from "next";
// borrows the page content.
import { PublicProfileView } from "@/components/profile/public-profile-view";

// the words in the browser tab.
export const metadata: Metadata = {
  title: "Profile",
};

type UserPageProps = {
  // the parts of the address. Next.js gives them as a promise, a value that arrives a moment later.
  params: Promise<{ id: string }>;
};

// the address /users/[id]. the (protected) folder asks for a login first.
export default async function UserPage({ params }: UserPageProps) {
  // waits for the id from the address.
  const { id } = await params;
  // "key" starts a fresh view for every id, so one person's data never stays for another.
  return <PublicProfileView key={id} userId={id} />;
}
