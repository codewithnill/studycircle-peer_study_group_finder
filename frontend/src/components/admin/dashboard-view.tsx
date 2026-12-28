// "use client" must be the very first line. the buttons and graphs run in the browser.
"use client";

// borrows the ComponentProps type: the props that a component takes.
import type { ComponentProps } from "react";
// borrows two next.js hooks: useRouter changes the address, and useSearchParams reads its "?a=1" part.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the shared page title.
import { AdminPageTitle } from "@/components/admin/admin-page-title";
// borrows the graphs.
import { DashboardCharts } from "@/components/admin/dashboard-charts";
// borrows the four all-time impact cards.
import { DashboardImpact } from "@/components/admin/dashboard-impact";
// borrows the four "right now" cards.
import { DashboardStats } from "@/components/admin/dashboard-stats";
// borrows the colored number card.
import { StatCard } from "@/components/admin/stat-card";
// borrows the shared button look and the error and loading states.
import { buttonStyles } from "@/components/ui/button-styles";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the hook that loads one address.
import { useAdminData } from "@/lib/admin";
// borrows the shapes of the reply.
import type { DashboardRange, DashboardTrends, TrendPoint } from "@/types/admin";

// the filter buttons, in order.
const RANGES: { value: DashboardRange; label: string }[] = [
  { value: "1m", label: "Last month" },
  { value: "3m", label: "Last 3 months" },
  { value: "12m", label: "Last 12 months" },
];

// the cards of the chosen time. "key" picks the number out of the reply,
// and "pick" reads the same number from one point, for the small graph.
const PERIOD_CARDS: (Pick<ComponentProps<typeof StatCard>, "color" | "icon" | "label" | "note"> & {
  key: keyof DashboardTrends["totals"];
  pick: (point: TrendPoint) => number;
})[] = [
  { key: "new_users", color: "violet", icon: "newUser", label: "New users", note: "Student accounts created", pick: (point) => point.new_users },
  { key: "new_groups", color: "cyan", icon: "newGroup", label: "New groups", note: "Groups started", pick: (point) => point.new_groups },
  {
    key: "join_requests",
    color: "pink",
    icon: "send",
    label: "Join requests",
    note: "Sent by students",
    // the four statuses of one point, added up.
    pick: ({ join_requests: r }) => r.pending + r.approved + r.rejected + r.cancelled,
  },
  { key: "completed_sessions", color: "blue", icon: "check", label: "Sessions completed", note: "Marked by leaders", pick: (point) => point.sessions.completed },
];

// the small title above a set of cards.
const SECTION_TITLE = "text-xs font-semibold uppercase tracking-wider text-muted";

/**
 * the whole dashboard. the chosen time is kept in the address, so a refresh keeps it.
 */
export function DashboardView() {
  const router = useRouter();
  const params = useSearchParams();

  // safety: anyone can type anything in an address, so only a known word is kept.
  const range = RANGES.find((item) => item.value === params.get("range"))?.value ?? "12m";
  // the words of the chosen button, in small letters for the section title.
  const rangeLabel = RANGES.find((item) => item.value === range)?.label.toLowerCase();

  // asks GET /admin/dashboard/trends. it loads again when the range changes.
  const { data, error, isLoading, reload } = useAdminData<{ data: DashboardTrends }>(`/admin/dashboard/trends?range=${range}`);
  // the numbers on screen. they may still belong to the old range while the new ones load.
  const trends = data?.data;

  // puts the chosen range into the address. twelve months is the normal one, so it needs no "?range".
  function choose(value: DashboardRange) {
    router.push(value === "12m" ? "/admin" : `/admin?range=${value}`, { scroll: false });
  }

  return (
    <>
      {/* the title on the left and the buttons on the right. stacked on a phone. */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <AdminPageTitle title="Dashboard" note="How the platform is being used." />
        <div role="group" aria-label="Time range" className="flex flex-wrap gap-2">
          {RANGES.map((item) => (
            <button
              key={item.value}
              type="button"
              // "aria-pressed" tells a screen reader which button is on.
              aria-pressed={item.value === range}
              onClick={() => choose(item.value)}
              className={`${buttonStyles({ variant: "outline", size: "sm" })} whitespace-nowrap aria-pressed:border-accent aria-pressed:bg-accent/15 aria-pressed:text-accent`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <section aria-labelledby="now-title" className="flex flex-col gap-3">
        <h2 id="now-title" className={SECTION_TITLE}>
          Right now
        </h2>
        {/* the group counts give the "active of all groups" bar. */}
        <DashboardStats groupStatus={trends?.group_status} />
      </section>

      {error && <ErrorState title="Could not load the graphs" message={error} onRetry={reload} />}
      {!error && !trends && <LoadingState />}

      {!error && trends && (
        <div aria-busy={isLoading} className="flex flex-col gap-6">
          {/* the old numbers fade a little while the new ones load. */}
          <section aria-labelledby="period-title" className={`flex flex-col gap-3 ${isLoading ? "opacity-60" : ""}`}>
            <h2 id="period-title" className={SECTION_TITLE}>
              In the {rangeLabel}
            </h2>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PERIOD_CARDS.map((card) => (
                <StatCard
                  key={card.key}
                  color={card.color}
                  icon={card.icon}
                  label={card.label}
                  note={card.note}
                  value={trends.totals[card.key]}
                  trend={trends.points.map(card.pick)}
                />
              ))}
            </dl>
          </section>
          {/* above the graphs. it loads by itself and never fades, because the time buttons do not change it. */}
          <DashboardImpact />
          {/* the graphs keep their own spacing inside this box. */}
          <div className={`flex flex-col gap-6 ${isLoading ? "opacity-60" : ""}`}>
            <DashboardCharts trends={trends} />
          </div>
        </div>
      )}
    </>
  );
}
