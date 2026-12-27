// "use client" must be the very first line. this guard runs in the browser,
// because it reads the shared login state.
"use client";

// borrows the ReactNode type ("anything react can draw"), for the children prop.
import type { ReactNode } from "react";
// borrows notFound from next.js. calling it shows the "page not found" screen.
import { notFound } from "next/navigation";
// borrows the hook that reads "who is logged in".
import { useAuth } from "@/hooks/use-auth";

// the props of the guard: the admin page itself.
type RequireAdminProps = {
  children: ReactNode;
};

/**
 * shows its page only to an admin. a student sees "page not found",
 * so the screen does not say that an admin area exists.
 * the protected layout above this guard already waits for the login check
 * and sends a logged-out person to /login.
 * safety: this only decides what the browser shows. the real lock is on the server,
 * which answers every admin route with 403 for a student.
 */
export function RequireAdmin({ children }: RequireAdminProps) {
  // the logged-in person, or null.
  const { user } = useAuth();

  // anyone who is not an admin gets the 404 screen. notFound() stops the drawing right here.
  if (user?.role !== "admin") notFound();

  return <>{children}</>;
}
