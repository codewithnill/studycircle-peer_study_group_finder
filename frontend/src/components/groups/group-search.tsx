// "use client" must be the very first line. this part runs in the browser,
// because the api needs the login cookie that only the browser holds.
"use client";

// useEffect runs code after a draw. useRef keeps a link to an element. useState remembers a value between draws.
import { useEffect, useRef, useState } from "react";
// useRouter changes the address from code. useSearchParams reads the "?a=1" part of it.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the shared colors and icons of the study hub, for the heading of the results.
import { HubIcon, STAT_COLORS, tint } from "@/components/dashboard/hub-look";
// borrows the card of one group, and the search form.
import { GroupCard } from "@/components/groups/group-card";
import { GroupSearchFilters } from "@/components/groups/group-search-filters";
// borrows the shared button look, dropdown, and states.
import { buttonStyles } from "@/components/ui/button-styles";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the shared page buttons.
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
// borrows the one shared api client, and the error helpers.
import { api } from "@/lib/api";
import {
  getErrorMessage,
  getErrorStatus,
  getFieldErrors,
  type FieldErrors,
} from "@/lib/api-error";
// borrows the helpers that move the filters between the address and the api.
import {
  EMPTY_FILTERS,
  GROUPS_PER_PAGE,
  readSearch,
  writeSearch,
  type GroupFilters,
  type GroupSearch as Search,
  type GroupSort,
} from "@/lib/group-search";
// borrows the helper that carries the search choices to the create form.
import { newGroupHref } from "@/lib/group-form";
// borrows the shapes of the api replies. "import type" loads no running code.
import type { GroupSearchReply, LookupOption } from "@/types/group";

// the two sort choices.
const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "exam_soonest", label: "Exam soonest" },
];

// the answer of the last search, with the request it belongs to.
type Result =
  | { key: string; status: "ready"; reply: GroupSearchReply }
  | {
      key: string;
      status: "error";
      code: number | null;
      message: string;
      fields: FieldErrors;
    };

// the two dropdown lists.
type Lookups = {
  subjects: LookupOption[];
  levels: LookupOption[];
  failed: boolean;
};

/**
 * the whole search page. the page address is the one place that holds the search,
 * so reload, the back button, and a shared link all show the same results.
 */
export function GroupSearch() {
  const router = useRouter();
  // reads the search from the address.
  const search = readSearch(useSearchParams());
  // the same search, written in a fixed order.
  const query = writeSearch(search);

  // numbers that grow on "try again", so the effects below run once more.
  const [attempt, setAttempt] = useState(0);
  const [lookupAttempt, setLookupAttempt] = useState(0);
  // the last answer of the search, or null before the first one.
  const [result, setResult] = useState<Result | null>(null);
  // the dropdown lists.
  const [lookups, setLookups] = useState<Lookups>({
    subjects: [],
    levels: [],
    failed: false,
  });
  // a link to the line with the result count, so the focus can move there after a page change.
  const countRef = useRef<HTMLParagraphElement>(null);

  // names the request that is wanted now. an answer with another name is old.
  const requestKey = `${attempt}:${query}`;
  // the answer for the wanted request, or null while it is still on the way.
  const current = result?.key === requestKey ? result : null;

  // loads the subject and level lists.
  useEffect(() => {
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;

    // both lists are asked for at the same time.
    Promise.all([
      api.get<{ data: LookupOption[] }>("/subjects"),
      api.get<{ data: LookupOption[] }>("/levels"),
    ])
      .then(([subjects, levels]) => {
        if (!ignore)
          setLookups({
            subjects: subjects.data.data,
            levels: levels.data.data,
            failed: false,
          });
      })
      .catch(() => {
        // the search still works without the lists, so only a small note is shown.
        if (!ignore) setLookups((old) => ({ ...old, failed: true }));
      });

    return () => {
      ignore = true;
    };
  }, [lookupAttempt]);

  // asks the api for one page of groups, each time the wanted search changes.
  useEffect(() => {
    // the "controller" can cancel the request, so an old search does not keep running.
    const controller = new AbortController();
    // the api gets the same names as the address, plus the page size.
    const params = new URLSearchParams(query);
    params.set("limit", String(GROUPS_PER_PAGE));

    api
      .get<GroupSearchReply>(`/groups?${params.toString()}`, {
        signal: controller.signal,
      })
      .then((response) => {
        if (!controller.signal.aborted)
          setResult({ key: requestKey, status: "ready", reply: response.data });
      })
      .catch((error: unknown) => {
        // a cancelled request is not an error.
        if (controller.signal.aborted) return;
        setResult({
          key: requestKey,
          status: "error",
          code: getErrorStatus(error),
          message: getErrorMessage(error),
          fields: getFieldErrors(error),
        });
      });

    // runs before the next search, and when the page is left.
    return () => controller.abort();
  }, [query, requestKey]);

  // puts a search into the address. the effect above then loads it.
  function go(next: Search, scroll = false) {
    const nextQuery = writeSearch(next);
    // the same search again: the address would not change, so the request is repeated by hand.
    if (nextQuery === query) {
      setAttempt((value) => value + 1);
      return;
    }
    // push() adds a step, so the back button returns to the earlier search.
    router.push(nextQuery ? `/groups?${nextQuery}` : "/groups", { scroll });
  }

  // runs on every filter change. new filters always start at page 1.
  function handleSearch(filters: GroupFilters, isTyping: boolean) {
    const nextQuery = writeSearch({ filters, sort: search.sort, page: 1 });
    // nothing changed (for example only a space was typed).
    if (nextQuery === query) return;
    const address = nextQuery ? `/groups?${nextQuery}` : "/groups";
    // typing replaces the current step, so the back button does not walk through every letter.
    if (isTyping) router.replace(address, { scroll: false });
    else router.push(address, { scroll: false });
  }

  // empties every filter. the sort order stays.
  function clearFilters() {
    go({ filters: EMPTY_FILTERS, sort: search.sort, page: 1 });
  }

  // moves to another page, and puts the keyboard focus at the top of the results.
  function goToPage(page: number) {
    go({ ...search, page }, true);
    countRef.current?.focus({ preventScroll: true });
  }

  // a 400 means a filter value was refused.
  const isBadFilter = current?.status === "error" && current.code === 400;
  // true when the first exam day comes after the last one.
  const isBadRange =
    search.filters.exam_from !== "" &&
    search.filters.exam_to !== "" &&
    search.filters.exam_from > search.filters.exam_to;
  // true when at least one filter is on.
  const hasFilters = Object.values(search.filters).some(
    (value) => value !== "",
  );
  // true while a newer search is still on the way.
  const isUpdating = !current;
  // the earlier results stay on screen during that time, so the page does not jump on every letter.
  const shown = current ?? (result?.status === "ready" ? result : null);
  const reply = shown?.status === "ready" ? shown.reply : null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {/* the second word gets the violet to cyan color. */}
          Find <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">groups</span>
        </h1>
        <p className="text-muted">
          Search study groups by subject, level, mode, place, and exam date.
        </p>
      </header>

      <GroupSearchFilters
        applied={search.filters}
        subjects={lookups.subjects}
        levels={lookups.levels}
        errors={current?.status === "error" ? current.fields : {}}
        rangeError={isBadFilter && isBadRange ? current.message : null}
        onSearch={handleSearch}
        onClear={clearFilters}
      />

      {lookups.failed && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm"
        >
          <p className="text-danger">
            The subject and level lists did not load.
          </p>
          <button
            type="button"
            onClick={() => setLookupAttempt((value) => value + 1)}
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            Load the lists again
          </button>
        </div>
      )}

      {/* the count on the left and the sort on the right. stacked on a phone. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div style={tint(STAT_COLORS.violet)} className="flex items-center gap-3">
          {/* the icon square is decoration only. it shows only beside words, so a failed load leaves no lonely icon. */}
          {reply && (
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[rgba(var(--c),0.4)] bg-[rgba(var(--c),0.16)] text-[rgb(var(--c))]">
              <HubIcon name="users" className="h-5 w-5" />
            </span>
          )}
          {/* role="status" makes a screen reader read the new count. tabIndex={-1} lets code move the focus here. */}
          <p
            ref={countRef}
            role="status"
            tabIndex={-1}
            className="scroll-mt-28 font-display text-xl font-bold"
          >
            {/* a count shows only after a search or filter. without one, the list is simply every open group. */}
            {!reply
              ? ""
              : !hasFilters
                ? "All open groups"
                : `${reply.meta.total} ${reply.meta.total === 1 ? "group" : "groups"} found`}
          </p>
        </div>
        <div className="sm:w-52">
          <Select
            id="sort"
            label="Sort by"
            options={SORT_OPTIONS}
            value={search.sort}
            // the sort runs at once and goes back to page 1.
            onChange={(value) => {
              if (value !== search.sort)
                go({ ...search, sort: value as GroupSort, page: 1 });
            }}
          />
        </div>
      </div>

      {/* state 1: waiting for the first results. */}
      {!shown && <LoadingState label="Searching for groups..." />}

      {/* state 2: the search failed. */}
      {current?.status === "error" && (
        <div className="flex flex-col gap-3">
          <ErrorState
            title={
              isBadFilter ? "Check your filters" : "Could not load the groups"
            }
            message={current.message}
            // trying again cannot fix a bad filter, so the button is left out then.
            onRetry={
              isBadFilter ? undefined : () => setAttempt((value) => value + 1)
            }
          />
          {isBadFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className={`${buttonStyles({ variant: "outline" })} self-center`}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* state 3: nothing matches. */}
      {reply && reply.meta.total === 0 && (
        <div className="flex flex-col gap-3">
          <EmptyState
            title="No groups found"
            message={
              hasFilters
                ? "Try fewer filters, or start the group you are looking for."
                : "There are no open groups yet. Start the first one."
            }
            action={{
              label: "Create your own group",
              href: newGroupHref(search.filters),
            }}
          />
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className={`${buttonStyles({ variant: "outline" })} self-center`}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* a page number that is too big, for example from an old shared link. */}
      {reply && reply.meta.total > 0 && reply.data.length === 0 && (
        <EmptyState
          title="This page has no groups"
          message="The list became shorter, or the page number is too big."
          action={{ label: "Go to page 1", onClick: () => goToPage(1) }}
        />
      )}

      {/* state 4: the results. one column on a phone, two from 640px, three from 1024px. */}
      {reply && reply.data.length > 0 && (
        <>
          {/* the earlier cards fade a little while newer ones load. */}
          <ul
            aria-busy={isUpdating}
            className={`grid gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${isUpdating ? "opacity-60" : ""}`}
          >
            {reply.data.map((group) => (
              // "key" helps react tell the cards apart.
              <li key={group.id} className="min-w-0">
                <GroupCard group={group} />
              </li>
            ))}
          </ul>

          {/* the page buttons. they draw nothing when there is only one page. */}
          <Pagination
            page={search.page}
            totalPages={reply.meta.total_pages}
            onChange={goToPage}
            label="Search result pages"
          />
        </>
      )}
    </div>
  );
}
