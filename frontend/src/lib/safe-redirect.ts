// this file has no imports. it uses only the URL and URLSearchParams tools that every browser and node.js already have,
// so it works the same in the browser and during the build.

// the address a person goes to after a login or a sign up when there is no safe "come back to" page,
// and when a logged-in person opens /login or /register.
// /dashboard is the "study hub": the groups and coming sessions of the person.
export const AFTER_AUTH_PATH = "/dashboard";

// the same kind of address for an admin: the admin dashboard.
export const ADMIN_AFTER_AUTH_PATH = "/admin";

// the name of the "come back to" value in the address, for example /login?next=%2Fgroups.
export const NEXT_PARAM = "next";

// the pages that must never be a "come back to" page.
// a login that comes back to the login page would only show the same screen again (a loop).
const BLOCKED_PATHS: readonly string[] = ["/login", "/register"];

// the longest "come back to" value that is accepted. a real page address is much shorter,
// so anything longer is treated as a mistake or an attack and ignored.
const MAX_LENGTH = 2048;

// a made-up base address, used only to read a path with the browser's URL tool.
// ".invalid" is a name that can never exist on the internet (it is reserved for this use).
// a safe path keeps this base. a path that sneaks in another site changes the base, and is refused below.
const CHECK_BASE = "https://studycircle.invalid";

/**
 * tells whether a text holds a control character: an invisible character like a tab or a line break
 * (codes 0 to 31, and 127). the URL tool quietly removes some of them, which an attacker can use
 * to hide "//" inside a value. each character is checked by its code, one by one.
 */
function hasControlCharacter(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    // charCodeAt gives the number code of the character at this place.
    const code = text.charCodeAt(index);
    if (code <= 31 || code === 127) {
      return true;
    }
  }
  return false;
}

/**
 * checks a "come back to" value and gives it back as a clean path of this site, or null when it is not safe.
 * example: "/groups?q=graph" gives "/groups?q=graph". "//evil.com" and "https://evil.com" give null.
 * safety: this is the open redirect guard. an "open redirect" is a page that sends people to any address
 * written in a link. a crafted link like /login?next=https://fake-site.com could then send a student
 * to a fake login page right after a real login. so only paths of this site pass.
 */
export function readSafeNext(value: string | null | undefined): string | null {
  // nothing given, or not text: nothing to come back to.
  if (typeof value !== "string" || value === "" || value.length > MAX_LENGTH) {
    return null;
  }

  // safety: the value must start with exactly one slash.
  // "https://evil.com" has no slash at the start, and "//evil.com" means "another site" to a browser.
  if (!value.startsWith("/") || value.startsWith("//")) {
    return null;
  }

  // safety: browsers treat a backslash like a slash, so "/\evil.com" would also mean another site.
  // invisible control characters are refused for the reason written above hasControlCharacter().
  if (value.includes("\\") || hasControlCharacter(value)) {
    return null;
  }

  // reads the value with the URL tool, the same way the browser will read it later.
  let url: URL;
  try {
    url = new URL(value, CHECK_BASE);
  } catch {
    // a value the URL tool cannot read is not a real address.
    return null;
  }

  // safety: the last check. if anything in the value pointed to another site, the base address changed.
  if (url.origin !== CHECK_BASE) {
    return null;
  }

  // safety: the URL tool cleans "." and ".." parts, so "/..//evil.com" becomes "//evil.com",
  // which a browser reads as another site. the cleaned path must start with exactly one slash too.
  if (url.pathname.startsWith("//")) {
    return null;
  }

  // the login and sign up pages are never a "come back to" page (with or without a slash at the end).
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (BLOCKED_PATHS.includes(path)) {
    return null;
  }

  // gives back the cleaned path and its "?" part, rebuilt by the URL tool, never the raw text.
  // the "#" part is left out on purpose: it is only a jump inside a page.
  return `${url.pathname}${url.search}`;
}

/**
 * gives the address of the page to open after a login or a sign up:
 * the safe "come back to" page, or the home page of the role when there is none.
 * safety: the role only picks the first page. the server still checks every admin request.
 */
export function getAfterAuthPath(next: string | null | undefined, role?: "student" | "admin"): string {
  const home = role === "admin" ? ADMIN_AFTER_AUTH_PATH : AFTER_AUTH_PATH;
  const safeNext = readSafeNext(next);
  if (!safeNext) return home;

  // the saved page can belong to another account, for example after a login ends on a shared computer.
  // a student comes back only to student pages, and an admin only to admin pages.
  // anything else opens the home page of the role.
  // the part before "?" is the path. "/admin" and everything under "/admin/" is an admin page.
  const path = safeNext.split("?")[0];
  const isAdminPage = path === ADMIN_AFTER_AUTH_PATH || path.startsWith(`${ADMIN_AFTER_AUTH_PATH}/`);
  return isAdminPage === (role === "admin") ? safeNext : home;
}

/**
 * adds "?next=..." to an address, so the "come back to" page travels along.
 * example: addNextParam("/login?registered=1", "/groups") gives "/login?registered=1&next=%2Fgroups".
 * an unsafe or empty "next" is simply left out, so the address stays as it was.
 */
export function addNextParam(href: string, next: string | null | undefined): string {
  const safeNext = readSafeNext(next);
  if (!safeNext) {
    return href;
  }

  // splits the address into its path and its "?" part, so an existing "?" part is kept.
  const questionMark = href.indexOf("?");
  const path = questionMark === -1 ? href : href.slice(0, questionMark);
  const query = questionMark === -1 ? "" : href.slice(questionMark + 1);

  // URLSearchParams writes the value safely: "/" becomes "%2F", "?" becomes "%3F", and so on.
  const params = new URLSearchParams(query);
  params.set(NEXT_PARAM, safeNext);
  return `${path}?${params.toString()}`;
}

/**
 * gives the address of the page that is open right now (its path and its "?" part), for use as "next".
 * it reads the browser's own address, so it works in any client code without a react hook.
 * outside a browser (during the build) there is no open page, so it gives null.
 */
export function currentPathForNext(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return `${window.location.pathname}${window.location.search}`;
}
