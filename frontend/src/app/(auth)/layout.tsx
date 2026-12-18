// borrows Suspense from react. it shows a backup view while a part of the page waits for something.
// here it is needed because the screen reads the address's "?" part (useSearchParams),
// and next.js asks for a Suspense around that when it builds the page in advance.
import { Suspense, type ReactNode } from "react";
// borrows the slim header and the shared login and sign up screen.
import { AuthHeader } from "@/components/auth/auth-header";
import { AuthScreen } from "@/components/auth/auth-screen";
// borrows the shared loading state, for the short moment before the screen appears.
import { LoadingState } from "@/components/ui/loading-state";

// the props of this layout: the current page (login or sign up).
type AuthLayoutProps = {
  children: ReactNode;
};

/**
 * the shared layout of /login and /register. the "(auth)" folder name is a route group:
 * the brackets keep the word out of the address, so the pages are still /login and /register.
 * next.js keeps a layout on screen when moving between its pages, so the screen inside it can slide
 * between the two forms instead of loading a new page.
 * it uses the slim header and no footer, so nothing pulls the student away from the form.
 */
export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <>
      <AuthHeader />

      {/* the main area. tabIndex={-1} lets the skip link move the focus here. */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 focus:outline-none"
      >
        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
              <LoadingState />
            </div>
          }
        >
          <AuthScreen />
        </Suspense>
        {/* the two pages draw nothing (they only set the tab title), but the layout still places them, as next.js expects. */}
        {children}
      </main>
    </>
  );
}
