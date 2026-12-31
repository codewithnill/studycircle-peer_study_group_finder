// useState remembers a value between draws.
import { useState } from "react";
// borrows the row of filter buttons.
import { ClearFiltersButton, FilterChips } from "@/components/dashboard/filter-chips";
// borrows the row of one session.
import { SessionItem } from "@/components/dashboard/session-item";
// borrows the shared button look.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { ChevronDownIcon } from "@/components/ui/icons";
// borrows the shared "nothing here" card.
import { EmptyState } from "@/components/ui/empty-state";
// borrows how many sessions show before "show all".
import { SESSIONS_PREVIEW } from "@/lib/dashboard";
// borrows the helper that gives a day in bangladesh time.
import { todayInBangladesh } from "@/lib/exam-date";
// borrows the shapes of a session and of the two ways to meet. "import type" loads no running code.
import type { UpcomingSession } from "@/types/dashboard";
import type { GroupMode } from "@/types/group";

// the number of milliseconds in seven days.
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

// the choices of the two filters.
const WHEN_OPTIONS = [
  { value: "all", label: "All" },
  { value: "today", label: "Today" },
  { value: "week", label: "Next 7 days" },
] as const;

const MODE_OPTIONS = [
  { value: "all", label: "All" },
  { value: "online", label: "Online" },
  { value: "in_person", label: "In person" },
] as const;

// the props: the sessions that were loaded, and the moment they were loaded.
type SessionsSectionProps = {
  sessions: UpcomingSession[];
  now: Date;
};

/**
 * the filters and the list of coming sessions. the filtering happens in the browser, with no new request.
 */
export function SessionsSection({ sessions, now }: SessionsSectionProps) {
  const [when, setWhen] = useState<"all" | "today" | "week">("all");
  const [mode, setMode] = useState<"all" | GroupMode>("all");
  // true after "show all" was pressed.
  const [showAll, setShowAll] = useState(false);

  // keeps only the sessions that pass both filters.
  const matches = sessions.filter((session) => {
    if (mode !== "all" && session.mode !== mode) return false;
    const start = new Date(session.scheduled_at);
    // "today" also keeps a session that started before midnight and is still running.
    if (when === "today") return todayInBangladesh(start) <= todayInBangladesh(now);
    if (when === "week") return start.getTime() <= now.getTime() + SEVEN_DAYS;
    return true;
  });
  const isFiltered = when !== "all" || mode !== "all";

  // turns both filters off.
  function clearFilters() {
    setWhen("all");
    setMode("all");
    setShowAll(false);
  }

  // nothing is planned at all, so filters would be useless.
  if (sessions.length === 0) {
    return <EmptyState title="No upcoming sessions" message="A session shows here when a group leader plans one." />;
  }

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-6">
        <FilterChips
          label="When"
          options={WHEN_OPTIONS}
          value={when}
          onChange={(value) => {
            setWhen(value);
            // a new filter starts again from the short list.
            setShowAll(false);
          }}
        />
        <FilterChips
          label="Mode"
          options={MODE_OPTIONS}
          value={mode}
          onChange={(value) => {
            setMode(value);
            setShowAll(false);
          }}
        />
        {isFiltered && <ClearFiltersButton onClick={clearFilters} />}
      </div>

      {/* "aria-live" makes a screen reader say the new count after a filter changes. */}
      <p aria-live="polite" className="sr-only">
        {matches.length} sessions shown
      </p>

      {matches.length === 0 ? (
        <EmptyState
          title="No matching sessions"
          message="Try another filter."
        />
      ) : (
        <ul id="session-list" className="flex flex-col gap-3">
          {/* only the first 3, until "show all" is pressed. */}
          {matches.slice(0, showAll ? undefined : SESSIONS_PREVIEW).map((session) => (
            <li key={session.id}>
              <SessionItem session={session} now={now} />
            </li>
          ))}
        </ul>
      )}

      {matches.length > SESSIONS_PREVIEW && (
        <button
          type="button"
          aria-expanded={showAll}
          aria-controls="session-list"
          onClick={() => setShowAll((value) => !value)}
          className={`${flatButtonStyles({ variant: "outline", size: "sm" })} self-center`}
        >
          {/* the arrow points down to open, and up to close. */}
          <ChevronDownIcon className={`h-4 w-4 text-accent ${showAll ? "rotate-180" : ""}`} />
          {showAll ? "Show less" : "Show all"}
        </button>
      )}
    </>
  );
}
