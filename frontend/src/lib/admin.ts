// the shared helpers of the admin pages: loading data, saving changes, and writing dates.

// borrows two react hooks. useState remembers a value between draws. useEffect runs code after a draw.
import { useEffect, useState } from "react";
// borrows the one shared api client. it adds the login cookie to every request.
import { api } from "@/lib/api";
// borrows the helper that turns any error into a short message that is safe to show.
import { getErrorMessage } from "@/lib/api-error";
// borrows the shapes of a subject and of one page of a list.
import type { AdminSubject, Paged } from "@/types/admin";

// how many rows one page of an admin list shows.
export const ADMIN_PAGE_SIZE = 10;

// the largest page the backend gives. it is used to read the whole subject list in few requests.
const MAX_PAGE_SIZE = 50;

// the text limits. they are the same numbers the backend checks.
export const SUBJECT_NAME_MAX = 150;
export const SUBJECT_CATEGORY_MAX = 100;
export const SUBJECT_CODE_MAX = 20;
export const LEVEL_NAME_MAX = 50;
export const LEVEL_DESCRIPTION_MAX = 255;
export const LEVEL_SORT_MAX = 32767;
export const USER_SEARCH_MAX = 255;

// the shared shape of a small rounded label (design system, part 5).
export const CHIP = "inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold";
// the colors of the labels.
export const CHIP_PLAIN = "border-line bg-surface-raised text-foreground";
export const CHIP_CYAN = "border-accent/40 bg-accent/10 text-accent";
export const CHIP_VIOLET = "border-primary/40 bg-primary/10 text-foreground";
export const CHIP_RED = "border-danger/40 bg-danger/10 text-danger";

// what one finished request left behind. "key" says which request it answers.
type Loaded<T> = {
  key: string;
  url: string;
  data: T | null;
  error: string | null;
};

/**
 * a hook (a reusable piece of react logic) that loads one address and keeps the answer.
 * it loads again when the address changes, or when reload() is called.
 */
export function useAdminData<T>(url: string) {
  // grows by one on every reload(), which makes the effect below run again.
  const [attempt, setAttempt] = useState(0);
  // the last answer, or null before the first one.
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
  // names the request that is wanted now.
  const key = `${attempt}:${url}`;

  // sends the request each time the wanted request changes.
  useEffect(() => {
    // the controller can cancel a request that is no longer wanted.
    const controller = new AbortController();

    api
      .get<T>(url, { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setLoaded({ key, url, data: response.data, error: null });
      })
      .catch((error: unknown) => {
        // a cancelled request is not a failure.
        if (!controller.signal.aborted) setLoaded({ key, url, data: null, error: getErrorMessage(error) });
      });

    // runs before the next request, and when the page is left.
    return () => controller.abort();
  }, [url, key]);

  // true while the answer for the wanted request is still on the way.
  const isLoading = loaded?.key !== key;

  return {
    // the earlier rows stay on screen while newer ones load, so the page does not jump.
    data: loaded?.data ?? null,
    // an old error is hidden while a new try is running.
    error: isLoading ? null : (loaded?.error ?? null),
    isLoading,
    reload: () => setAttempt((value) => value + 1),
  };
}

/**
 * reads every subject, hidden ones included, page by page. the groups filter needs the full list.
 */
export async function fetchAllSubjects(): Promise<AdminSubject[]> {
  const all: AdminSubject[] = [];
  // starts at page 1 and goes on until the last page is read.
  for (let page = 1, totalPages = 1; page <= totalPages; page += 1) {
    const response = await api.get<Paged<AdminSubject>>(`/admin/subjects?page=${page}&limit=${MAX_PAGE_SIZE}`);
    all.push(...response.data.data);
    totalPages = response.data.meta.total_pages;
  }
  return all;
}

/**
 * adds a new row. "path" is "subjects" or "levels".
 * safety: the server checks the admin role and every value again.
 */
export async function createLookup(path: "subjects" | "levels", body: Record<string, unknown>) {
  await api.post(`/admin/${path}`, body);
}

/**
 * changes one row. only the fields in "body" change. { is_active: false } hides the row.
 */
export async function updateLookup(path: "subjects" | "levels", id: number, body: Record<string, unknown>) {
  await api.patch(`/admin/${path}/${id}`, body);
}

/**
 * writes a moment like "26 Dec 2026", in bangladesh time.
 */
export function formatDay(utcText: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(new Date(utcText));
}

/**
 * writes a plain day like "2027-01-12" as "12 Jan 2027".
 * a plain day is read as utc and written as utc, so it can never slide to the day before.
 */
export function formatPlainDay(day: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

/**
 * reads a page number from text. anything that is not a whole number from 1 up becomes 1.
 */
export function readPage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}
