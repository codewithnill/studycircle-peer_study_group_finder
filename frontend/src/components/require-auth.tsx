// "use client" must be the very first line. this guard runs in the browser,
// because it reads the shared login state and moves the person to another address.
"use client";

// borrows useEffect from react (it runs code after a draw), and the ReactNode type for the "children" prop.
import { useEffect, type ReactNode } from "react";
// borrows useRouter from next.js. it moves to another address from code.
import { useRouter } from "next/navigation";
// borrows the hook that reads "who is logged in", and reload() for the "Try again" button.
import { useAuth } from "@/hooks/use-auth";
// borrows the shared loading and error states, so waiting and errors look the same as on every other page.
import { LoadingState } from "@/components/ui/loading-state";
import { ErrorState } from "@/components/ui/error-state";
// borrows the helpers that add the "come back to" page to the login address.
import { addNextParam, currentPathForNext } from "@/lib/safe-redirect";

// the props of the guard: the protected page itself.
type RequireAuthProps = {
  children: ReactNode;
};

/**
 * the guard of the protected pages. it shows the page only to a logged-in person.
 * while the login state is still loading, it shows the shared loading state, so neither the page
 * nor the login screen "flashes" for a moment.
 * a logged-out person is moved to /login, with the current page as "next", so the login can come back here.
 * safety: this guard only decides what the browser shows. the real protection is on the server:
 * every private api route checks the login cookie itself, so a person who skips this guard still gets no data.
 */
export function RequireAuth({ children }: RequireAuthProps) {
  // the shared login state, and reload() to ask the server again.
  const { status, reload } = useAuth();
  // the router moves a logged-out person to the login page.
  const router = useRouter();

  // runs after a draw whenever the status changes.
  // only "logged-out" moves the person. "loading" waits, and "error" shows the error card below.
  useEffect(() => {
    if (status !== "logged-out") return;
    // replace() (not push()) swaps the current address, so the Back button does not return
    // to this protected page, which would only send the person to /login again.
    router.replace(addNextParam("/login", currentPathForNext()));
  }, [status, router]);

  // logged in: the protected page shows.
  if (status === "logged-in") {
    return <>{children}</>;
  }

  // the server did not answer, so it is not known whether the person is logged in.
  // the person is not sent to /login, because they may still be logged in. "Try again" asks the server again.
  if (status === "error") {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <ErrorState
          title="Could not check your login"
          message="Cannot reach the server. Please try again."
          onRetry={() => {
            // reload() returns a promise. "void" says on purpose that nothing waits for it here,
            // because reload() updates the shared status by itself.
            void reload();
          }}
        />
      </div>
    );
  }

  // "loading" (still asking the server) and "logged-out" (being moved to /login right now)
  // both show the shared loading state, never the protected page.
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <LoadingState />
    </div>
  );
}
