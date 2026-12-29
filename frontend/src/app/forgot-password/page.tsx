// borrows the Metadata type from next.js, so typescript can check the tab title object.
import type { Metadata } from "next";
// borrows the slim header with the logo, the same one the login page uses.
import { AuthHeader } from "@/components/auth/auth-header";
// borrows the form that asks for the reset link.
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

// the title of the browser tab: "Forgot password · StudyCircle".
export const metadata: Metadata = {
  title: "Forgot password",
};

/**
 * the /forgot-password page: the top bar, and one wide card with the steps and the form.
 * it sits outside the "(auth)" folder on purpose, because that layout always draws the login screen.
 */
export default function ForgotPasswordPage() {
  return (
    <>
      {/* the button on the right goes back to the login page. the logo still goes home. */}
      <AuthHeader backHref="/login" backLabel="Back to log in" backShort="Log in" />

      {/* "main-content" is where the skip link jumps to. */}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {/* the column keeps the card in the middle. on a phone it takes the full width. */}
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
          <ForgotPasswordForm />
        </div>
      </main>
    </>
  );
}
