// axios is the library that sends http requests from the browser to the api and reads the replies.
// the default import gives the main axios object, which can build a ready-made client with fixed settings.
// "isAxiosError" checks whether an error came from an axios request, so its reply and settings can be read safely.
import axios, { isAxiosError } from 'axios';
// borrows the helper that reads the http status code from an error (for example 401 or 429).
// the refresh code below needs it to tell "the session ended" apart from "the server is busy".
import { getErrorStatus } from '@/lib/api-error';

// this block is only for typescript (the editor and the build). it adds no code to the browser.
// it adds one extra setting name to every axios request, so the code below can mark a repeated request
// without a type error. this is called "module augmentation": adding a field to a type that a library owns.
// axios ignores setting names it does not know, so this mark is never sent to the server.
declare module 'axios' {
  interface AxiosRequestConfig {
    // true only on the one repeat of a request after a refresh.
    // a second 401 on that repeat never starts another refresh, so one request can never loop.
    isAuthRetry?: boolean;
  }
}

// read the api address from the env files (.env.local on a laptop).
// next.js copies a NEXT_PUBLIC_ value into the browser code when the app is built or started,
// so the name must be written out in full like this. a dynamic lookup would find nothing in the browser.
// safety: this value is public. it is only an address, never a secret.
const rawApiUrl = process.env.NEXT_PUBLIC_API_URL;

// safety: stop at once when the address is missing.
// a silent fallback could send login requests to the wrong server, so there is none.
// the backend follows the same rule for FRONTEND_URL.
if (!rawApiUrl) {
  throw new Error(
    'NEXT_PUBLIC_API_URL is missing. add it to frontend/.env.local (see frontend/.env.example), then restart npm run dev.',
  );
}

// remove any slash at the end, so "/api/v1/" and "/api/v1" both work the same way.
// request paths below always start with a slash, for example "/auth/me".
const apiUrl = rawApiUrl.replace(/\/+$/, '');

// the one shared api client for the whole frontend.
// every page and hook imports this object, so the address and the cookie setting live in one place only.
export const api = axios.create({
  // every request path is added to this address.
  // for example, api.get('/auth/me') calls http://localhost:3000/api/v1/auth/me.
  baseURL: apiUrl,

  // the login cookies are httponly, so page code can never read or send them by hand.
  // this setting tells the browser to attach them to every request to the api, and to save new ones from the replies.
  // without it, the browser drops the cookies, because the api runs on a different port (another "origin").
  // safety: this works only because the api allows exactly one origin (FRONTEND_URL) with credentials, never "*".
  withCredentials: true,

  // ask the api for json replies. "accept" is one of the two headers that the api's cors setup allows.
  // safety: no other request header may be added here or in the refresh code below.
  // the api allows only Content-Type and Accept, so any new header would make the browser refuse every request.
  headers: {
    Accept: 'application/json',
  },

  // give up after 10 seconds, so a page never waits forever when the api is not running.
  timeout: 10_000,
});

// ---------------------------------------------------------------------------
// the automatic refresh after a 401
// ---------------------------------------------------------------------------
// the access cookie lives only 15 minutes, but the refresh cookie lives 7 days.
// so a 401 often means "the short cookie ran out", not "the person is logged out".
// the code below asks POST /auth/refresh for two new cookies, then repeats the first request once.

// the routes that must never start a refresh.
// login and register: a 401 there means a wrong password, not an old cookie.
// logout: it is public and must finish even when every cookie is gone.
// refresh: a 401 from the refresh itself would start another refresh, which is an endless loop.
const NO_REFRESH_PATHS: ReadonlySet<string> = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/logout',
  '/auth/refresh',
]);

/**
 * tells whether a request path is on the "never refresh" list.
 * the query part (after "?") is ignored, and a missing first slash is added, so "auth/login" matches too.
 */
function isNoRefreshPath(url: string | undefined): boolean {
  // a request with no path cannot be one of the auth routes.
  if (!url) return false;
  // keeps only the part before "?", then makes sure it starts with exactly one slash.
  const path = `/${url.split('?')[0].replace(/^\/+/, '')}`;
  return NO_REFRESH_PATHS.has(path);
}

// the one function to call when the session has really ended (the refresh itself answered 401).
// the AuthProvider fills this slot when the app starts. it then forgets the person and may move to /login.
// it lives here as a plain value, so this file needs no react code. the AuthProvider depends on this file,
// never the other way round.
let sessionEndedListener: (() => void) | null = null;

/**
 * fills (or empties, with null) the "session ended" slot.
 * only the AuthProvider calls this. there is exactly one listener at a time.
 */
export function setSessionEndedListener(listener: (() => void) | null): void {
  sessionEndedListener = listener;
}

// the refresh that is running right now in this tab, or null when none is running.
// it lives outside any function on purpose, so every request that gets a 401 can see it.
// safety: two requests that fail at the same moment must share one refresh.
// a second refresh with the same old cookie looks like a stolen token to the backend,
// and the backend then cancels every session of the person.
let refreshPromise: Promise<void> | null = null;

// the name of the browser lock that keeps refreshes of different tabs one after the other.
const REFRESH_LOCK_NAME = 'studycircle-auth-refresh';

/**
 * runs the refresh inside a web lock, when the browser has one.
 * a web lock is a "one at a time" rule shared by every tab of this site in the same browser.
 * while one tab holds the lock, a second tab waits. when the second tab's turn comes,
 * the browser already has the new refresh cookie from the first tab, so the second refresh is valid too.
 * safety: without the lock, two tabs could send the same old refresh cookie at the same moment,
 * and the backend would cancel every session of the person.
 * note: web locks need a secure page (https or localhost). on any other page, the refresh runs without the lock.
 */
async function withRefreshLock(task: () => Promise<void>): Promise<void> {
  // "typeof navigator" guards against code that runs outside a browser (for example during the build).
  if (typeof navigator !== 'undefined' && 'locks' in navigator) {
    // waits for the lock, runs the task, and lets the lock go when the task ends (or fails).
    await navigator.locks.request(REFRESH_LOCK_NAME, task);
    return;
  }
  // an old browser or a page that is not secure: no lock, the refresh runs at once.
  await task();
}

/**
 * asks POST /auth/refresh for two new cookies.
 * when a refresh is already running in this tab, it gives that same refresh instead of starting a new one.
 * it ends without a value when the refresh worked, and fails with the refresh error otherwise.
 */
function refreshSession(): Promise<void> {
  // reuses the running refresh, so many failed requests cause only one refresh.
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = withRefreshLock(async () => {
    // the browser sends the refresh cookie by itself (its path is /api/v1/auth) and saves the two new cookies.
    // safety: the reply body is { data: null }. no token is ever read or kept here.
    await api.post('/auth/refresh');
  })
    .catch((refreshError: unknown) => {
      // only a 401 from the refresh means the session has really ended
      // (no refresh cookie, an old or cancelled one, or a suspended account).
      // a 429 (too many refreshes), a server error, or no reply at all may pass, so the person is not logged out for it.
      if (getErrorStatus(refreshError) === 401) {
        // the listener runs once here, not once per waiting request.
        sessionEndedListener?.();
      }
      // passes the error on, so every waiting request learns that the refresh failed.
      throw refreshError;
    })
    .finally(() => {
      // the refresh is finished, so a later 401 (for example 15 minutes from now) starts a fresh one.
      refreshPromise = null;
    });

  return refreshPromise;
}

// the "response interceptor": a function that axios runs on every reply before the caller sees it.
// the first function handles good replies (they pass through unchanged).
// the second function handles errors, and it is where the automatic refresh lives.
api.interceptors.response.use(
  // a good reply goes straight to the caller.
  (response) => response,

  // runs for every failed request.
  async (error: unknown) => {
    // only an axios error that answered 401 and still has its request settings can be repeated.
    // every other error (400, 404, 429, no reply) goes straight back to the caller.
    if (!isAxiosError(error) || !error.config || error.response?.status !== 401) {
      throw error;
    }

    // the settings of the request that failed, so it can be sent again unchanged.
    const config = error.config;

    // no refresh for the auth routes, and no second refresh for a request that was already repeated once.
    if (config.isAuthRetry || isNoRefreshPath(config.url)) {
      throw error;
    }

    try {
      // waits for the shared refresh (started here, or already running for another request).
      await refreshSession();
    } catch (refreshError) {
      // the refresh answered 401: the caller gets the first 401, so code that already treats 401 as
      // "logged out" (like the GET /auth/me check) keeps working.
      // any other refresh failure (429, no reply): the caller gets that error, so the page shows its error state.
      throw getErrorStatus(refreshError) === 401 ? error : refreshError;
    }

    // marks the repeat, so a second 401 never starts another refresh.
    config.isAuthRetry = true;
    // repeats the first request once. the browser now sends the new access cookie by itself.
    return api.request(config);
  },
);
