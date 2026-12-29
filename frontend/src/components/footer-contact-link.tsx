// "use client" must be the very first line. this part runs in the browser, because it depends on who is logged in.
"use client";

// borrows the next.js link.
import Link from "next/link";
// borrows the hook that reads "who is logged in".
import { useAuth } from "@/hooks/use-auth";

/**
 * the "Contact" line of the footer. the admin has no contact section, so the admin gets no link.
 */
export function FooterContactLink() {
  const { status, user } = useAuth();
  if (status === "logged-in" && user?.role === "admin") return null;

  return (
    <li>
      <Link href="/#contact" className="text-sm text-muted transition hover:text-foreground">
        Contact
      </Link>
    </li>
  );
}
