// "use client" must be the very first line. this file runs in the browser,
// because it asks the server who is logged in and remembers the answer while the app is open.
"use client";

// borrows these react tools:
// createContext makes a shared "box" of data that any component inside the provider can read,
// useState remembers values, useEffect runs code after the first draw,
// useCallback and useMemo keep the same function and object between draws, so readers do not redraw for no reason.
// ReactNode is the type for "anything react can draw", used for the children prop.
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
// borrows two next.js tools: useRouter moves to another address from code,
// and usePathname gives the address of the page that is open now (for example "/login").
// both are needed when a session ends, to send a logged-in person to the login page.
import { usePathname, useRouter } from "next/navigation";
// borrows the one shared api client, and the function that fills its "session ended" slot.
// every api call goes through the client, never through a hand-written address.
import { api, setSessionEndedListener } from "@/lib/api";
// borrows the helper that reads the http status code from an error (for example 401).
import { getErrorStatus } from "@/lib/api-error";
// borrows the helpers that add the current page as the "come back to" page of the login address.
import { addNextParam, currentPathForNext } from "@/lib/safe-redirect";
// borrows the type that describes the logged-in person.
import type { CurrentUser } from "@/types/user";

// the four states of "who is logged in":
// "loading" = still asking the server, "logged-in" = the server knows the person,
// "logged-out" = the server answered 401, "error" = the server did not answer or answered with another error.
export type AuthStatus = "loading" | "logged-in" | "logged-out" | "error";

// everything the shared box holds, for any component that reads it with useAuth().
export type AuthContextValue = {
  // one status word, so the states can never contradict each other.
  status: AuthStatus;
  // the person from GET /auth/me, or null when nobody is logged in.
  user: CurrentUser | null;
  // asks the server again. the login page calls it right after a login.
  reload: () => Promise<void>;
  // forgets the person at once. the logout button calls it.
  clearUser: () => void;
  // changes some fields of the person on screen. the profile page calls it after a save.
  updateUser: (changes: Partial<CurrentUser>) => void;
};

// the shared box itself. it starts as null, which means "used outside the provider".
// the useAuth() hook checks for that null and gives a clear error.
export const AuthContext = createContext<AuthContextValue | null>(null);

// the pages where a person who just lost the session is never moved again,
// because these pages already are the place to log in.
const LOGIN_PAGES: readonly string[] = ["/login", "/register"];

// the name of the note that tells the other tabs which account this browser is using.
const ACCOUNT_NOTE_KEY = "studycircle-account";

// the GET /auth/me request that is running right now, or null when none is running.
// it lives outside the component on purpose, so every caller can see it.
// safety: react's StrictMode runs effects twice in development. without this shared request,
// the check would be sent twice. a 401 on it starts a token refresh (src/lib/api.ts), and two refreshes in a row
// with the same cookie cancel every session, because each refresh token works only once (setup doc, part 5).
let pendingRequest: Promise<CurrentUser | null> | null = null;

/**
 * asks the server who is logged in. it gives the person, or null for "logged out".
 * when a request is already running, it gives that same request instead of sending a new one.
 * an expired access cookie is renewed by the shared api client before this code sees the reply,
 * so a 401 here means the refresh failed too: the person is really logged out.
 * any error other than 401 is passed on, so the caller can set the "error" status.
 */
function fetchCurrentUser(): Promise<CurrentUser | null> {
  // reuses the running request, so two callers at the same moment cause only one request.
  if (pendingRequest) {
    return pendingRequest;
  }

  pendingRequest = api
    // the <{ data: CurrentUser }> part tells typescript the shape of the reply body.
    // every successful reply from the backend wraps its content in "data".
    .get<{ data: CurrentUser }>("/auth/me")
    // a 200 reply: the person is inside "data".
    .then((response) => response.data.data)
    .catch((error: unknown) => {
      // a 401 means "logged out" (no cookie, an expired session, or a suspended account). this is not an error.
      if (getErrorStatus(error) === 401) {
        return null;
      }
      // safety: the error is passed on without printing it, because console output must never risk showing private data.
      throw error;
    })
    .finally(() => {
      // the request is finished, so the next call (for example reload()) sends a fresh one.
      pendingRequest = null;
    });

  return pendingRequest;
}

// the props this component accepts: the part of the app that can read the shared box.
type AuthProviderProps = {
  children: ReactNode;
};

/**
 * the "who is logged in" provider. it wraps the whole app in the root layout,
 * asks GET /auth/me once when the app opens, and shares the answer with every component through useAuth().
 * it also listens for "the session ended" from the api client, and then forgets the person.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  // the status starts as "loading", so the header shows its empty spot instead of a wrong "Log in".
  const [status, setStatus] = useState<AuthStatus>("loading");
  // the person, or null. kept in react memory only, never in localStorage.
  const [user, setUser] = useState<CurrentUser | null>(null);
  // the router moves to /login after a session ends. the pathname says which page is open now.
  const router = useRouter();
  const pathname = usePathname();

  // runs the first check once, after the app first appears in the browser.
  // the empty list [] at the end means "run only when the provider first appears".
  useEffect(() => {
    // remembers whether this run of the effect is still current.
    // in StrictMode, react runs the effect, cleans it up, and runs it again at once.
    // the first run then stops listening, so only the second run saves the answer.
    let isCurrent = true;

    fetchCurrentUser()
      .then((currentUser) => {
        if (!isCurrent) return;
        setUser(currentUser);
        setStatus(currentUser ? "logged-in" : "logged-out");
      })
      .catch(() => {
        if (!isCurrent) return;
        // the server did not answer, or answered with an error other than 401.
        setUser(null);
        setStatus("error");
      });

    // the cleanup: runs when react removes this effect (for example in StrictMode's double-run).
    return () => {
      isCurrent = false;
    };
  }, []);

  // fills the api client's "session ended" slot, so a failed refresh reaches this provider.
  // the list [status, pathname, router] means "fill the slot again when one of these changes",
  // so the function in the slot always sees the newest status and page.
  useEffect(() => {
    /**
     * runs when the refresh itself answered 401: the session has really ended.
     * it forgets the person, and moves a person who was logged in to the login page.
     */
    function handleSessionEnded() {
      // true only when the app showed a logged-in person. a visitor (status "loading" at the first check,
      // or "logged-out") is never moved, so the landing page stays open for people with no account.
      const wasLoggedIn = status === "logged-in";

      // forgets the person at once, the same way clearUser() does.
      setUser(null);
      setStatus("logged-out");

      // moves only a person whose session died while using the site, and never from a login page.
      // the current page goes along as "next", so the next login comes back to it.
      // replace() (not push()) swaps the current address, so the Back button does not return to a page
      // that would only fail again.
      if (wasLoggedIn && !LOGIN_PAGES.includes(pathname)) {
        router.replace(addNextParam("/login", currentPathForNext()));
      }
    }

    setSessionEndedListener(handleSessionEnded);

    // the cleanup empties the slot before it is filled again, or when the provider goes away.
    return () => {
      setSessionEndedListener(null);
    };
  }, [status, pathname, router]);

  // keeps every tab of this browser on the same account.
  // all normal tabs share one set of login cookies. when another tab logs in or out,
  // this tab would still show the old name while its requests are sent as the new account.
  useEffect(() => {
    // the answer is not known yet, or the server did not reply, so there is nothing to compare.
    if (status !== "logged-in" && status !== "logged-out") return;

    // the number of the account shown in this tab, or the word "out".
    // safety: only the id number is written, never a name, an email, or a token.
    const account = user ? String(user.id) : "out";

    try {
      // the browser tells every other tab of this site when this value changes.
      window.localStorage.setItem(ACCOUNT_NOTE_KEY, account);
    } catch {
      // some browser settings block storage. the app still works, without this check.
    }

    // runs when another tab writes a different value.
    function handleStorage(event: StorageEvent) {
      if (event.key !== ACCOUNT_NOTE_KEY || event.newValue === null) return;
      // another account, or a logout: a full reload throws away everything of the old account,
      // such as lists, typed text, and the open chat connection.
      if (event.newValue !== account) window.location.reload();
    }

    window.addEventListener("storage", handleStorage);
    // the cleanup stops listening before the effect runs again.
    return () => window.removeEventListener("storage", handleStorage);
  }, [status, user]);

  // asks the server again and updates the box. useCallback keeps the same function between draws.
  const reload = useCallback(async () => {
    setStatus("loading");
    try {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
      setStatus(currentUser ? "logged-in" : "logged-out");
    } catch {
      setUser(null);
      setStatus("error");
    }
  }, []);

  // forgets the person at once, without asking the server.
  const clearUser = useCallback(() => {
    setUser(null);
    setStatus("logged-out");
  }, []);

  // puts new values over the old ones, without asking the server again.
  // reload() is not used for this, because its loading state would close the open page.
  const updateUser = useCallback((changes: Partial<CurrentUser>) => {
    setUser((current) => (current ? { ...current, ...changes } : current));
  }, []);

  // builds the box's content. useMemo makes a new object only when one of the values changes,
  // so components that read the box do not redraw on every draw of the provider.
  const value = useMemo<AuthContextValue>(
    () => ({ status, user, reload, clearUser, updateUser }),
    [status, user, reload, clearUser, updateUser],
  );

  // every component inside "children" can now read the box with useAuth().
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
