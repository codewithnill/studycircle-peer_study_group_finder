// borrows the Metadata type, for the browser tab title and settings.
import type { Metadata } from "next";
// borrows the top bar of the login and sign up pages.
import { AuthHeader } from "@/components/auth/auth-header";
// borrows the card with the new password form.
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

// "metadata" sets the title of the browser tab.
// safety: "no-referrer" stops the browser from telling other sites this address, because it holds the secret token.
export const metadata: Metadata = {
  title: "Set a new password",
  referrer: "no-referrer",
};

// the props of the page. next.js gives the part of the address after "?" as a promise (a value that arrives a bit later).
type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

/**
 * the page that the link in the reset email opens: the top bar, and one wide card.
 */
export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  // "await" waits for the value. a token given twice arrives as a list, which is treated as missing.
  const { token } = await searchParams;

  return (
    <>
      {/* the button on the right goes back to the login page. */}
      <AuthHeader backHref="/login" backLabel="Back to log in" backShort="Log in" />
      <main id="main-content">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
          <ResetPasswordForm token={typeof token === "string" ? token : ""} />
        </div>
      </main>
    </>
  );
}
