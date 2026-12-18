// "use client" must be the very first line. this small part runs in the browser,
// because it reads "who is logged in" to choose which buttons to show.
"use client";

// borrows the Link component from next.js, for moving between pages without a full reload.
import Link from "next/link";
// borrows the hook that reads "who is logged in" from the shared AuthProvider.
import { useAuth } from "@/hooks/use-auth";
// borrows the shared button classes, so these buttons match every other button in the app.
import { buttonStyles } from "@/components/ui/button-styles";

// the props this component accepts.
type LandingActionsProps = {
  // where the buttons sit: "hero" (two buttons at the top) or "final" (one button in the last band).
  placement: "hero" | "final";
};

/**
 * the landing page buttons. they change with the login state:
 * a visitor sees "Sign up" and "Log in", and a logged-in person sees "Find groups" and "My groups".
 * only this small part runs in the browser. the rest of the landing page stays a fast server page.
 */
export function LandingActions({ placement }: LandingActionsProps) {
  // reads the shared login state.
  const { status } = useAuth();

  // the visitor buttons show while loading, when logged out, and when the server did not answer,
  // so most visitors see their buttons at once, and search engines see "Sign up" in the first html.
  const isLoggedIn = status === "logged-in";

  // the last band at the bottom of the page: one big gradient button.
  if (placement === "final") {
    return isLoggedIn ? (
      <Link href="/groups" className={buttonStyles({ variant: "primary" })}>
        Find groups
      </Link>
    ) : (
      <Link href="/register" className={buttonStyles({ variant: "primary" })}>
        Create your account
      </Link>
    );
  }

  // the hero at the top: the main button with the gradient, the second one with an outline.
  // flex-wrap lets them stack on a very narrow phone.
  // the pages behind these links are not built yet, so they show the 404 page for now.
  return (
    <div className="flex flex-wrap items-center gap-3">
      {isLoggedIn ? (
        <>
          <Link href="/groups" className={buttonStyles({ variant: "primary" })}>
            Find groups
          </Link>
          <Link href="/dashboard" className={buttonStyles({ variant: "outline" })}>
            My groups
          </Link>
        </>
      ) : (
        <>
          <Link href="/register" className={buttonStyles({ variant: "primary" })}>
            Sign up
          </Link>
          <Link href="/login" className={buttonStyles({ variant: "outline" })}>
            Log in
          </Link>
        </>
      )}
    </div>
  );
}