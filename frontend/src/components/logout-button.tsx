// "use client" must be the very first line. this button runs in the browser,
// because it sends the logout request and updates the shared login state.
"use client";

// borrows useState from react, to remember whether the request is running or failed, and the ReactNode type.
import { useState, type ReactNode } from "react";
// borrows useRouter from next.js, to go to the home page after the logout.
import { useRouter } from "next/navigation";
// borrows the one shared api client.
import { api } from "@/lib/api";
// borrows the hook that reads the shared login state. clearUser() forgets the person at once.
import { useAuth } from "@/hooks/use-auth";
// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";

// the props of the button.
type LogoutButtonProps = {
  // extra classes from the header, for example "w-full" in the phone menu.
  className?: string;
  // a drawing shown before the words. only the phone menu passes one.
  icon?: ReactNode;
  // runs after a good logout, for example to close the phone menu.
  onLoggedOut?: () => void;
};

/**
 * the "Log out" button of the header.
 * it asks the server to cancel the refresh token and clear both cookies, then forgets the person in the app.
 * the logout route is public, so it works even after the 15 minute access cookie has expired.
 */
export function LogoutButton({ className = "", icon, onLoggedOut }: LogoutButtonProps) {
  const { clearUser } = useAuth();
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  /**
   * sends the logout request. the app forgets the person only after the server cleared the cookies.
   */
  async function handleClick() {
    // a second click while a request is running does nothing.
    if (isSending) return;
    setIsSending(true);
    setHasFailed(false);

    try {
      await api.post("/auth/logout");
      // the cookies are gone, so the app forgets the person and goes home.
      clearUser();
      onLoggedOut?.();
      router.push("/");
    } catch {
      // safety: when the server did not answer, the cookies may still be there.
      // the app does not pretend the person is logged out, because on a shared computer
      // the next person could still use the account. the button asks for a new try instead.
      setHasFailed(true);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={isSending}
        className={`${buttonStyles({ variant: "ghost", size: "sm" })} ${className}`}
      >
        {icon}
        {isSending ? "Logging out..." : hasFailed ? "Retry log out" : "Log out"}
      </button>
      {/* a hidden message for screen readers when the logout failed. role="alert" makes them say it at once. */}
      {hasFailed && (
        <span role="alert" className="sr-only">
          Log out failed. The server did not answer. Please try again.
        </span>
      )}
    </>
  );
}