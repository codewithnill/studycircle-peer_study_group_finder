// "use client" must be the very first line. this part runs in the browser, because it depends on who is logged in.
"use client";

// borrows the next.js link.
import Link from "next/link";
// borrows the hook that reads "who is logged in".
import { useAuth } from "@/hooks/use-auth";
// borrows the envelope drawing.
import { MailIcon } from "@/components/ui/icons";
// borrows the shared look of a footer link.
import { FOOTER_LINK_CLASSES } from "@/components/footer-link-styles";
// borrows the email address of the team, written in one place.
import { TEAM_EMAIL } from "@/lib/contact";

// true for the admin. the admin receives the messages, so there is nothing to contact.
function useIsAdmin() {
  // reads the shared login state.
  const { status, user } = useAuth();
  return status === "logged-in" && user?.role === "admin";
}

/**
 * the "Contact" line of the footer. the admin has no contact section, so the admin gets no link.
 */
export function FooterContactLink() {
  if (useIsAdmin()) return null;

  return (
    <li>
      <Link href="/#contact" className={FOOTER_LINK_CLASSES}>
        <MailIcon />
        Contact
      </Link>
    </li>
  );
}

/**
 * the box with the team email, under the logo. a click opens the email app. the admin does not see it.
 */
export function FooterContactEmail() {
  if (useIsAdmin()) return null;

  return (
    // "mailto:" tells the browser to start a new email to this address.
    // max-w-full and break-all keep a long address inside a narrow phone.
    <a
      href={`mailto:${TEAM_EMAIL}`}
      className="flex w-fit max-w-full items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-2 text-[13px] text-foreground transition hover:border-primary"
    >
      <MailIcon className="h-4 w-4 shrink-0 text-accent" />
      <span className="min-w-0 break-all">{TEAM_EMAIL}</span>
    </a>
  );
}
