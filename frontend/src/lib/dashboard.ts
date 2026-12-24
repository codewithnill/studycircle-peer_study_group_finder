// borrows the one shared api client, so the login cookies travel with every request.
import { api } from "@/lib/api";
// borrows the shapes of the two lists. "import type" loads no running code.
import type { MyGroup, UpcomingSession } from "@/types/dashboard";
// borrows the shape of the "meta" block, which holds the page numbers and the total.
import type { PageMeta } from "@/types/group";

// how many groups one "show more" step loads.
export const GROUPS_PER_PAGE = 12;

// how many sessions show before "show all" is pressed.
export const SESSIONS_PREVIEW = 3;

// the biggest page the server gives. "show all" can show this many sessions.
export const SESSIONS_MAX = 50;

/**
 * gives one page of the groups of the logged-in person, newest joined first.
 * safety: the server takes the person from the login cookie, so no user id is sent.
 */
export async function listMyGroups(page: number) {
  // "params" adds "?page=1&limit=12" to the address.
  const response = await api.get<{ data: MyGroup[]; meta: PageMeta }>("/users/me/groups", {
    params: { page, limit: GROUPS_PER_PAGE },
  });
  return response.data;
}

/**
 * gives the coming sessions of the logged-in person from every group, soonest first.
 * one request brings up to 50, so "show all" needs no second request.
 */
export async function listUpcomingSessions() {
  const response = await api.get<{ data: UpcomingSession[]; meta: PageMeta }>("/users/me/sessions/upcoming", {
    params: { limit: SESSIONS_MAX },
  });
  return response.data;
}
