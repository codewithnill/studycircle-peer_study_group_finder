// useRef keeps a link to an element on the page. useState remembers a value between draws.
import { useRef, useState } from "react";
// borrows the row of filter buttons.
import { ClearFiltersButton, FilterChips } from "@/components/dashboard/filter-chips";
// borrows the card of one group.
import { MyGroupCard } from "@/components/dashboard/my-group-card";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the shared "nothing here" card.
import { EmptyState } from "@/components/ui/empty-state";
// borrows how many cards one step shows.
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
  // how many cards are on screen.
  const [visible, setVisible] = useState(GROUPS_PER_PAGE);
  // a link to the top of this part, so "show less" can scroll back to it.
  const topRef = useRef<HTMLDivElement>(null);

  // small letters on both sides, so "DATA" also finds "data".
  const words = search.trim().toLowerCase();
  const matches = groups.filter(
    (group) =>
      group.title.toLowerCase().includes(words) &&
      (role === "all" || group.my_role === role) &&
      (mode === "all" || group.mode === mode),
  );
  const isFiltered = search !== "" || role !== "all" || mode !== "all";

  // empties the search box and turns both filters off.
  function clearFilters() {
    setSearch("");
    setRole("all");
    setMode("all");
    setVisible(GROUPS_PER_PAGE);
  }

  // goes back to the first 12 cards, and scrolls up, so the person does not lose the place.
  function showLess() {
    setVisible(GROUPS_PER_PAGE);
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
        <input
          id="group-search"
          type="search"
          value={search}
          placeholder="Search your groups by name"
          onChange={(event) => {
            setSearch(event.target.value);
            // a new filter starts again from the first cards.
            setVisible(GROUPS_PER_PAGE);
          }}
          className="h-11 w-full rounded-xl border border-line bg-background/60 px-3.5 text-sm hover:border-primary/60 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-hidden! sm:max-w-sm"
        />
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-6">
          <FilterChips
            label="Role"
            options={ROLE_OPTIONS}
            value={role}
            onChange={(value) => {
              setRole(value);
              setVisible(GROUPS_PER_PAGE);
            }}
          />
          <FilterChips
            label="Mode"
            options={MODE_OPTIONS}
            value={mode}
            onChange={(value) => {
              setMode(value);
              setVisible(GROUPS_PER_PAGE);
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
          action={{ label: "Clear filters", onClick: clearFilters }}
        />
      ) : (
        // one column on phones, two from 640px, three from 1024px.
        <ul id="group-list" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {matches.slice(0, visible).map((group) => (
            <li key={group.id} className="min-w-0">
              <MyGroupCard group={group} now={now} />
            </li>
          ))}
        </ul>
      )}

      {/* each button shows only when it has something to do. */}
      {matches.length > GROUPS_PER_PAGE && (
        <div className="flex flex-wrap justify-center gap-3">
          {visible < matches.length && (
            <button
              type="button"
              aria-controls="group-list"
              onClick={() => setVisible((count) => count + GROUPS_PER_PAGE)}
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              Show more
            </button>
          )}
          {visible > GROUPS_PER_PAGE && (
            <button type="button" aria-controls="group-list" onClick={showLess} className={buttonStyles({ variant: "outline", size: "sm" })}>
              Show less
            </button>
          )}
        </div>
      )}
    </div>
  );
}
