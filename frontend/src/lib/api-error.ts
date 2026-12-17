// borrows the isAxiosError check from axios. it tells whether an error came from an axios request,
// so the code can safely read the server's reply from it.
import { isAxiosError } from "axios";

// the text shown when the server does not answer at all (it is stopped, offline, or blocked by cors).
const NO_REPLY_MESSAGE = "Cannot reach the server. Please try again.";

// the text shown when the error has no readable message.
const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

/**
 * turns any error into one short message that is safe to show to a person.
 * the backend sends every error in one shape: { status_code, message, errors }.
 * this helper reads "message" from that shape, so pages show the backend's own clear text,
 * for example "This group is full".
 */
export function getErrorMessage(error: unknown): string {
  // "unknown" means the error could be anything, so each step checks before reading.

  // only axios errors can hold a server reply.
  if (isAxiosError(error)) {
    // no "response" means the request never got an answer: the server is down, offline, or cors blocked it.
    if (!error.response) {
      return NO_REPLY_MESSAGE;
    }

    // the body of the server's reply. it should be the three-key error shape.
    const data: unknown = error.response.data;

    // reads "message" only when the body is an object that holds a non-empty text "message".
    if (
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string" &&
      data.message.trim() !== ""
    ) {
      return data.message;
    }
  }

  // safety: any other error (a code bug, an unknown shape) gets the plain backup text.
  // a raw error can hold technical details, so it is never shown to the person.
  return FALLBACK_MESSAGE;
}

/**
 * gives the http status code of an axios error (for example 401 or 404), or null when there is none.
 * the "who is logged in" piece uses this later: a 401 from GET /auth/me means "logged out", not an error.
 */
export function getErrorStatus(error: unknown): number | null {
  // the "?." stops at "response" when there is no reply, and "??" turns a missing value into null.
  if (isAxiosError(error)) {
    return error.response?.status ?? null;
  }
  return null;
}