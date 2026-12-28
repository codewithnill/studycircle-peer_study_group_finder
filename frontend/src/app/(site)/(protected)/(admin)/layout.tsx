// borrows the ReactNode type from react, for the "children" prop.
import type { ReactNode } from "react";
// borrows the guard that shows a page only to an admin.
import { RequireAdmin } from "@/components/admin/require-admin";

// the props of this layout: the admin page inside the group.
type AdminLayoutProps = {
  children: ReactNode;
};

/**
 * the frame of every admin page. "(admin)" is a route group: the brackets keep the word out of the address.
 * every page in this folder is guarded by itself, so no new page can forget the check.
 */
export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <RequireAdmin>
      {/* one column with the same width and spacing on every admin page. */}
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6">{children}</div>
    </RequireAdmin>
  );
}
