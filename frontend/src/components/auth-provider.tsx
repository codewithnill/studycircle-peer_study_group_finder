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
// borrows the one shared api client. every api call goes through it, never through a hand-written address.
import { api } from "@/lib/api";
// borrows the helper that reads the http status code from an error (for example 401).
import { getErrorStatus } from "@/lib/api-error";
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
};

// the shared box itself. it starts as null, which means "used outside the provider".
// the useAuth() hook checks for that null and gives a clear error.
export const AuthContext = createContext<AuthContextValue | null>(null);

// the GET /auth/me request that is running right now, or null when none is running.
// it lives outside the component on purpose, so every caller can see it.
// safety: react's StrictMode runs effects twice in development. without this shared request,
// the check would be sent twice. later, a 401 will start a token refresh, and two refreshes in a row
// cancel every session, because each refresh token works only once (setup doc, part 5).
let pendingRequest: Promise<CurrentUser | null> | null = null;

/**
 * asks the server who is logged in. it gives the person, or null for "logged out".
 * when a request is already running, it gives that same request instead of sending a new one.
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
      // a 401 means "logged out" (no cookie, an expired cookie, or a suspended account). this is not an error.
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
 */
export function AuthProvider({ children }: AuthProviderProps) {
  // the status starts as "loading", so the header shows its empty spot instead of a wrong "Log in".
  const [status, setStatus] = useState<AuthStatus>("loading");
  // the person, or null. kept in react memory only, never in localStorage.
  const [user, setUser] = useState<CurrentUser | null>(null);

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

  // builds the box's content. useMemo makes a new object only when one of the values changes,
  // so components that read the box do not redraw on every draw of the provider.
  const value = useMemo<AuthContextValue>(
    () => ({ status, user, reload, clearUser }),
    [status, user, reload, clearUser],
  );

  // every component inside "children" can now read the box with useAuth().
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}