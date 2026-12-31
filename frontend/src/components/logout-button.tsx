// "use client" must be the very first line. this button runs in the browser,
// because it sends the logout request and updates the shared login state.
"use client";

// borrows useState from react, to remember whether the request is running or failed, and the ReactNode type.
import { useState, type ReactNode } from "react";
// borrows the one shared api client.
import { api } from "@/lib/api";
// borrows the shared button classes.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the one message box of the app, for the "log out?" question.
import { MessagePopup } from "@/components/ui/message-popup";
// borrows a shared drawn icon, so the same sign looks the same everywhere.
import { ChevronRightIcon } from "@/components/ui/icons";

// the props of the button.
type LogoutButtonProps = {
  // extra classes from the header, for example "w-full" in the phone menu.
  className?: string;
  // a drawing shown before the words. only the phone menu passes one.
  icon?: ReactNode;
  // a second, quiet line under the words. giving it turns the button into a wide list row.
  detail?: string;
  // runs after a good logout, for example to close the phone menu.
  onLoggedOut?: () => void;
};

/**
 * the "Log out" button of the header and of the account list.
 * it asks the server to cancel the refresh token and clear both cookies, then opens a fresh login page.
 * the logout route is public, so it works even after the 15 minute access cookie has expired.
 */
export function LogoutButton({ className = "", icon, detail, onLoggedOut }: LogoutButtonProps) {
  // useState is a react hook. it keeps a value between draws, and a new value draws the button again.
  const [isSending, setIsSending] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  // true while the "log out?" question is on screen.
  const [isAsking, setIsAsking] = useState(false);

  /**
   * sends the logout request. the app leaves the page only after the server cleared the cookies.
   */
  async function handleClick() {
    // a second click while a request is running does nothing.
    if (isSending) return;
    setIsSending(true);
    setHasFailed(false);

    try {
      await api.post("/auth/logout");
      // the cookies are gone. the phone menu closes, if this button is inside it.
      onLoggedOut?.();
      // loads the login page from the start, with no "next" in the address, so the next person
      // does not land on the page of this one. a full load also empties everything kept in memory.
      // moving inside the app instead would let the page guard add "next" before the move happens.
      // "replace" keeps the back button from returning to the private page.
      window.location.replace("/login");
    } catch {
      // safety: when the server did not answer, the cookies may still be there.
      // the app does not pretend the person is logged out, because on a shared computer
      // the next person could still use the account. the button asks for a new try instead.
      setHasFailed(true);
    } finally {
      setIsSending(false);
    }
  }

  // the words of the button.
  const label = "Log out";

  return (
    <>
      <button
        type="button"
        // the button only asks. the request is sent after the "yes".
        onClick={() => setIsAsking(true)}
        className={`${buttonStyles({ variant: "ghost", size: "sm" })} ${className}`}
      >
        {icon}
        {detail ? (
          <>
            <span className="min-w-0 flex-1">
              <span className="block">{label}</span>
              <span className="block font-sans font-normal text-muted">
                {detail}
              </span>
            </span>
            <ChevronRightIcon className="h-5 w-5 text-muted" />
          </>
        ) : (
          label
        )}
      </button>
      {isAsking && (
        <MessagePopup
          title="Log out?"
          detail="You will need to log in again."
          tone="primary"
          icon="logout"
          confirmLabel={hasFailed ? "Try again" : "Log out"}
          busyLabel="Logging out..."
          isBusy={isSending}
          onCancel={() => {
            setIsAsking(false);
            setHasFailed(false);
          }}
          onConfirm={() => void handleClick()}
        >
          {/* "role=alert" makes screen readers say the failure at once. */}
          {hasFailed ? (
            <p role="alert" className="text-center text-danger">
              Log out failed. The server did not answer. Please try again.
            </p>
          ) : null}
        </MessagePopup>
      )}
    </>
  );
}