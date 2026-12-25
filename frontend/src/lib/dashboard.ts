// borrows the one shared api client, so the login cookies travel with every request.
import { api } from "@/lib/api";
// borrows the shapes of the two lists. "import type" loads no running code.
import type { MyGroup, UpcomingSession } from "@/types/dashboard";
// borrows the shape of the "meta" block, which holds the page numbers and the total.
import type { PageMeta } from "@/types/group";

// how many group cards one "show more" step adds.
export const GROUPS_PER_PAGE = 12;

// the biggest page the server gives, used while reading every group.
const GROUPS_REQUEST_SIZE = 50;

// how many sessions show before "show all" is pressed.
export const SESSIONS_PREVIEW = 3;

// the biggest page the server gives. "show all" can show this many sessions.
export const SESSIONS_MAX = 50;

/**
 * gives every group of the logged-in person, newest joined first.
 * the counts and the exam countdown need the full list, so it is read page by page until the last one.
 * most students have few groups, so this is one request almost every time.
 * safety: the server takes the person from the login cookie, so no user id is sent.
 */
export async function listAllMyGroups(): Promise<MyGroup[]> {
  // a map keeps one entry per id, in case a new join moves a group onto the next page while reading.
  const byId = new Map<number, MyGroup>();
  let page = 1;
  let totalPages = 1;

  do {
    // "params" adds "?page=1&limit=50" to the address.
    const response = await api.get<{ data: MyGroup[]; meta: PageMeta }>("/users/me/groups", {
      params: { page, limit: GROUPS_REQUEST_SIZE },
    });
    response.data.data.forEach((group) => byId.set(group.id, group));
    totalPages = response.data.meta.total_pages;
    page += 1;
  } while (page <= totalPages);

  return [...byId.values()];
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
