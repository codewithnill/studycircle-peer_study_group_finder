// borrows the Metadata type, which describes the tab title.
import type { Metadata } from "next";
// borrows the page content.
import { MyProfile } from "@/components/profile/my-profile";

// the words in the browser tab.
export const metadata: Metadata = {
  title: "My profile",
};

// the address /profile. the (protected) folder asks for a login first.
export default function ProfilePage() {
  return <MyProfile />;
}
