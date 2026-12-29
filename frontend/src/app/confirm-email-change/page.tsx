// borrows the Metadata type, for the browser tab title and settings.
import type { Metadata } from "next";
// borrows the top bar of the login and sign up pages.
import { AuthHeader } from "@/components/auth/auth-header";
// borrows the card with the confirm button.
import { ConfirmEmailCard } from "@/components/auth/confirm-email-card";

// "metadata" sets the title of the browser tab.
// safety: "no-referrer" stops the browser from telling other sites this address, because it holds the secret token.
export const metadata: Metadata = {
  title: "Confirm your new email",
  referrer: "no-referrer",
};

// the props of the page. next.js gives the part of the address after "?" as a promise (a value that arrives a bit later).
type ConfirmEmailPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

/**
 * the page that the link in the "new email" message opens: the top bar, and one wide card.
 */
export default async function ConfirmEmailChangePage({ searchParams }: ConfirmEmailPageProps) {
  // "await" waits for the value. a token given twice arrives as a list, which is treated as missing.
  const { token } = await searchParams;

  return (
    <>
      <AuthHeader />
      <main id="main-content">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
          <ConfirmEmailCard token={typeof token === "string" ? token : ""} />
        </div>
      </main>
    </>
  );
}
