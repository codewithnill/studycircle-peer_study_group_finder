// "use client" must be the very first line. this small part runs in the browser,
// because it reads "who is logged in" to choose which buttons to show.
"use client";

// borrows the Link component from next.js, for moving between pages without a full reload.
import Link from "next/link";
// borrows the hook that reads "who is logged in" from the shared AuthProvider.
import { useAuth } from "@/hooks/use-auth";
// borrows the shared button classes, so these buttons match every other button in the app.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the small drawings shown before the words of the buttons.
import { DashboardIcon, GroupsIcon, LoginIcon, PersonAddIcon, SearchIcon } from "@/components/ui/icons";

// the props this component accepts.
type LandingActionsProps = {
  // where the buttons sit: "hero" (two buttons at the top) or "final" (one button in the last band).
  placement: "hero" | "final";
};

/**
 * the landing page buttons. they change with the login state:
 * a visitor sees "Sign up" and "Log in", a student sees "Study hub" and "Find groups",
 * and an admin sees "Dashboard" and "Manage users".
 * only this small part runs in the browser. the rest of the landing page stays a fast server page.
 */
export function LandingActions({ placement }: LandingActionsProps) {
  // reads the shared login state.
  const { status, user } = useAuth();

  // the visitor buttons show while loading, when logged out, and when the server did not answer,
  // so most visitors see their buttons at once, and search engines see "Sign up" in the first html.
  const isLoggedIn = status === "logged-in";
  // an admin manages the platform and does not study in groups, so the buttons differ.
  // safety: this only chooses the words and links. the admin pages and the server check the role.
  const isAdmin = isLoggedIn && user?.role === "admin";

  // the last band at the bottom of the page: one big gradient button.
  if (placement === "final") {
    if (isAdmin) {
      return (
        <Link href="/admin" className={buttonStyles({ variant: "primary" })}>
          <DashboardIcon className="h-4 w-4" />
          Open dashboard
        </Link>
      );
    }
    return isLoggedIn ? (
      <Link href="/groups" className={buttonStyles({ variant: "primary" })}>
        <SearchIcon className="h-4 w-4" />
        Find groups
      </Link>
    ) : (
      <Link href="/register" className={buttonStyles({ variant: "primary" })}>
        <PersonAddIcon className="h-4 w-4" />
        Create your account
      </Link>
    );
  }

  // the hero at the top: the main button with the gradient, the second one with an outline.
  // flex-wrap lets them stack on a very narrow phone.
  // a logged-in person gets the main page of their role first, the same order as the header.
  if (isAdmin) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin" className={buttonStyles({ variant: "primary" })}>
          <DashboardIcon className="h-4 w-4" />
          Dashboard
        </Link>
        <Link href="/admin/users" className={buttonStyles({ variant: "outline" })}>
          <GroupsIcon className="h-4 w-4" />
          Manage users
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {isLoggedIn ? (
        <>
          <Link href="/dashboard" className={buttonStyles({ variant: "primary" })}>
            <GroupsIcon className="h-4 w-4" />
            Study hub
          </Link>
          <Link href="/groups" className={buttonStyles({ variant: "outline" })}>
            <SearchIcon className="h-4 w-4" />
            Find groups
          </Link>
        </>
      ) : (
        <>
          <Link href="/register" className={buttonStyles({ variant: "primary" })}>
            <PersonAddIcon className="h-4 w-4" />
            Sign up
          </Link>
          <Link href="/login" className={buttonStyles({ variant: "outline" })}>
            <LoginIcon className="h-4 w-4" />
            Log in
          </Link>
        </>
      )}
    </div>
  );
}
/**
 * the title and the line of the last band. an admin already has an account and does not join groups,
 * and a student already has an account, so each one gets words that fit.
 */
export function FinalBandText() {
  const { status, user } = useAuth();
  const isLoggedIn = status === "logged-in";
  const isAdmin = isLoggedIn && user?.role === "admin";

  // visitor words first. they also show while loading, so search engines read them.
  let title = "Ready to study with others?";
  let text = "Create a free account, find a group for your next exam, or start your own.";
  if (isLoggedIn) text = "Find a group for your next exam, or start your own.";
  if (isAdmin) {
    title = "Manage StudyCircle";
    text = "See how the platform is used, and manage users and groups.";
  }

  return (
    <>
      {/* the id is used by the section around it, to name the section for screen readers. */}
      <h2 id="final-title" className="font-display text-3xl font-bold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="max-w-md text-muted">{text}</p>
    </>
  );
}
