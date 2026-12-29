// borrows the Metadata type, for the browser tab title.
import type { Metadata } from "next";
// borrows the card with the change password form.
import { ChangePasswordForm } from "@/components/profile/change-password-form";

// "metadata" sets the title of the browser tab.
export const metadata: Metadata = {
  title: "Change password",
};

/**
 * the "change password" page. the folder "(protected)" already asks for a login,
 * and the folder "(site)" already draws the top bar, for students and admins alike.
 */
export default function ChangePasswordPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <ChangePasswordForm />
    </div>
  );
}
