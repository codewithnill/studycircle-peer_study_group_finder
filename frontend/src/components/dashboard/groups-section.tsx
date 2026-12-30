// useRef keeps a link to an element on the page. useState remembers a value between draws.
import { useRef, useState } from "react";
// borrows the row of filter buttons.
import { ClearFiltersButton, FilterChips } from "@/components/dashboard/filter-chips";
// borrows the drawings of the study hub, for the search icon.
import { HubIcon } from "@/components/dashboard/hub-look";
// borrows the card of one group.
import { MyGroupCard } from "@/components/dashboard/my-group-card";
// borrows the shared "nothing here" card.
import { EmptyState } from "@/components/ui/empty-state";
// borrows the shared page buttons.
import { Pagination } from "@/components/ui/pagination";
// borrows how many cards one page shows.
import { GROUPS_PER_PAGE } from "@/lib/dashboard";
// borrows the shapes of a group, a role, and the two ways to meet. "import type" loads no running code.
import type { MyGroup } from "@/types/dashboard";
import type { GroupMode, GroupRole } from "@/types/group";

// the choices of the two filters.
const ROLE_OPTIONS = [
  { value: "all", label: "All" },
  { value: "leader", label: "Leader" },
  { value: "member", label: "Member" },
] as const;

const MODE_OPTIONS = [
  { value: "all", label: "All" },
  { value: "online", label: "Online" },
  { value: "in_person", label: "In person" },
] as const;

// the props: every group of the person, and the moment the list was loaded.
type GroupsSectionProps = {
  groups: MyGroup[];
  now: Date;
};

/**
 * the search box, the filters, and the cards of the groups. the filtering happens in the browser.
 */
export function GroupsSection({ groups, now }: GroupsSectionProps) {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<"all" | GroupRole>("all");
  const [mode, setMode] = useState<"all" | GroupMode>("all");
  // the page on screen. the first page is 1.
  const [page, setPage] = useState(1);
  // a link to the top of this part, so a new page starts from the top.
  const topRef = useRef<HTMLDivElement>(null);

  // small letters on both sides, so "DATA" also finds "data".
  const words = search.trim().toLowerCase();
  const matches = groups.filter(
    (group) =>
      group.title.toLowerCase().includes(words) &&
      (role === "all" || group.my_role === role) &&
      (mode === "all" || group.mode === mode),
  );
  const isFiltered = role !== "all" || mode !== "all";

  // turns both filters off. the search box has its own cross.
  function clearFilters() {
    setRole("all");
    setMode("all");
    setPage(1);
  }

  // at least 1, so the numbers below stay correct when nothing matches.
  const totalPages = Math.max(1, Math.ceil(matches.length / GROUPS_PER_PAGE));
  // a refresh can make the list shorter, so the page never goes past the last one.
  const currentPage = Math.min(page, totalPages);
  // the place in the list where this page begins.
  const firstIndex = (currentPage - 1) * GROUPS_PER_PAGE;

  // shows another page, and scrolls up to its first card.
  function goToPage(next: number) {
    setPage(next);
    topRef.current?.scrollIntoView();
  }

  return (
    // "scroll-mt-40" leaves room for the sticky header and the heading above.
    <div ref={topRef} className="flex scroll-mt-40 flex-col gap-4">
      <div className="flex flex-col gap-3">
        {/* "sr-only" hides the label from the eye, and screen readers still read it. */}
        <label htmlFor="group-search" className="sr-only">
          Search your groups by name
        </label>
        {/* "relative" lets the search icon sit inside the left end of the box. */}
        <div className="relative w-full sm:max-w-sm">
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">
            <HubIcon name="search" className="h-4 w-4" />
          </span>
          <input
            id="group-search"
            type="search"
            value={search}
            placeholder="Search your groups by name"
            onChange={(event) => {
              setSearch(event.target.value);
              // a new filter starts again from page 1.
              setPage(1);
            }}
            className="h-11 w-full rounded-xl border border-line bg-background/60 pr-3.5 pl-10 text-sm hover:border-primary/60 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-hidden!"
          />
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-6">
          <FilterChips
            label="Role"
            options={ROLE_OPTIONS}
            value={role}
            onChange={(value) => {
              setRole(value);
              setPage(1);
            }}
          />
          <FilterChips
            label="Mode"
            options={MODE_OPTIONS}
            value={mode}
            onChange={(value) => {
              setMode(value);
              setPage(1);
            }}
          />
          {isFiltered && <ClearFiltersButton onClick={clearFilters} />}
        </div>
      </div>

      {/* "aria-live" makes a screen reader say the new count after a filter changes. */}
      <p aria-live="polite" className="sr-only">
        {matches.length} groups shown
      </p>

      {matches.length === 0 ? (
        <EmptyState
          title="No matching groups"
          message="Try another name or filter."
          action={isFiltered ? { label: "Clear filters", onClick: clearFilters } : undefined}
        />
      ) : (
        // one column on phones, two from 640px, three from 1024px.
        <ul id="group-list" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {matches.slice(firstIndex, firstIndex + GROUPS_PER_PAGE).map((group) => (
            <li key={group.id} className="min-w-0">
              <MyGroupCard group={group} now={now} />
            </li>
          ))}
        </ul>
      )}

      {/* it draws nothing when everything fits on one page. */}
      <Pagination page={currentPage} totalPages={totalPages} onChange={goToPage} label="Your groups pages" />
    </div>
  );
}