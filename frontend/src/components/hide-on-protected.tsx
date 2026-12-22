// "use client" must be the very first line. this file runs in the browser too,
// because it asks next.js which page is open right now.
"use client";

// borrows the ReactNode type from react, for the "children" prop.
import type { ReactNode } from "react";
// borrows useSelectedLayoutSegments from next.js. it gives the folder names between
// the layout that uses it and the open page, including group folders like "(protected)".
import { useSelectedLayoutSegments } from "next/navigation";

// the props: the part to hide.
type HideOnProtectedProps = {
  children: ReactNode;
};

/**
 * draws its children on public pages only, and nothing on the pages inside "(protected)".
 * the site layout uses it for the footer: the big footer is made for visitors,
 * and only gets in the way of a logged-in person who is working inside the app.
 * note: this only changes the look. it protects nothing.
 */
export function HideOnProtected({ children }: HideOnProtectedProps) {
  // for /groups/1 the list is ["(protected)", "groups", "1"]. for the home page it has no "(protected)".
  const segments = useSelectedLayoutSegments();

  // any new page placed in the (protected) folder gets no footer by itself.
  if (segments.includes("(protected)")) return null;

  return <>{children}</>;
}
