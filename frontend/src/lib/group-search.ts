// small helpers that move the search filters between the page address and the api.
// no import is needed, because URLSearchParams (a tool that reads and writes the "?a=1&b=2" part) is built into the browser.

// how many groups one page shows. 12 fills rows of 2 and of 3 cards with no gap.
export const GROUPS_PER_PAGE = 12;

// the longest text of each search box. the server refuses longer text.
export const SEARCH_TEXT_MAX_LENGTH = 100;
export const LOCATION_MAX_LENGTH = 255;

// the names of the filters. they are the same words the api uses.
export const FILTER_KEYS = ["q", "subject_id", "level_id", "mode", "location", "exam_from", "exam_to"] as const;

// one filter name, made from the list above, so the two can never disagree.
export type FilterKey = (typeof FILTER_KEYS)[number];

// every filter as text. "" means "no filter".
export type GroupFilters = Record<FilterKey, string>;

// the two orders of the results.
export type GroupSort = "newest" | "exam_soonest";

// everything the page address can hold.
export type GroupSearch = {
  filters: GroupFilters;
  sort: GroupSort;
  page: number;
};

// all filters empty, used by "clear filters".
export const EMPTY_FILTERS: GroupFilters = {
  q: "",
  subject_id: "",
  level_id: "",
  mode: "",
  location: "",
  exam_from: "",
  exam_to: "",
};

/**
 * reads the search from the page address.
 * safety: anyone can type anything in the address. only the known names are read,
 * so an extra name (for example a tracking code added by another site) never reaches the api.
 * the api checks every value again.
 */
export function readSearch(params: { get(name: string): string | null }): GroupSearch {
  // starts with empty filters and fills in the ones the address holds.
  const filters: GroupFilters = { ...EMPTY_FILTERS };
  for (const key of FILTER_KEYS) {
    // a missing name gives null, which becomes "". trim() cuts spaces at both ends.
    filters[key] = (params.get(key) ?? "").trim();
  }

  // only the word "exam_soonest" changes the order. anything else means "newest".
  const sort: GroupSort = params.get("sort") === "exam_soonest" ? "exam_soonest" : "newest";

  // the page must be a whole number from 1 up. a bad value becomes 1.
  const pageNumber = Number(params.get("page"));
  const page = Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;

  return { filters, sort, page };
}

/**
 * writes a search as the "a=1&b=2" text of an address. empty and default values are left out,
 * so the address stays short.
 */
export function writeSearch({ filters, sort, page }: GroupSearch): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    // only a filled filter is written. set() also makes special signs safe for an address.
    const value = filters[key].trim();
    if (value !== "") params.set(key, value);
  }
  if (sort !== "newest") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  return params.toString();
}

/**
 * counts the filters that are on, apart from the main search box.
 * the number shows on the "filters" button of a phone, where the filters are hidden.
 */
export function countFilters(filters: GroupFilters): number {
  return FILTER_KEYS.filter((key) => key !== "q" && filters[key] !== "").length;
}
