// "use client" must be the very first line. this small part runs in the browser,
// because it reads "who is logged in" to choose the links.
"use client";

// borrows the Link component from next.js, for moving between pages without a full reload.
import Link from "next/link";
// borrows the hook that reads "who is logged in" from the shared AuthProvider.
import { useAuth } from "@/hooks/use-auth";
// borrows the small drawings shown before the words.
import { LoginIcon, PersonAddIcon, PersonIcon } from "@/components/ui/icons";
// borrows the shared look of a footer link.
import { FOOTER_LINK_CLASSES } from "@/components/footer-link-styles";

// the links for a visitor, and the one link for a logged-in person.
const GUEST_LINKS = [
  { href: "/login", label: "Log in", Icon: LoginIcon },
  { href: "/register", label: "Sign up", Icon: PersonAddIcon },
];
const MEMBER_LINKS = [{ href: "/profile", label: "My profile", Icon: PersonIcon }];

/**
 * the "Account" column of the footer. a logged-in person does not need "Log in" or "Sign up".
 */
export function FooterAccountLinks() {
  const { status } = useAuth();
  const links = status === "logged-in" ? MEMBER_LINKS : GUEST_LINKS;

  return (
    // <nav> with aria-label tells screen readers what this group of links is for.
    <nav aria-label="Account" className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">Account</h2>
      <ul className="flex flex-col gap-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={FOOTER_LINK_CLASSES}>
              <link.Icon />
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
