// "use client" must be the very first line. the buttons and graphs run in the browser.
"use client";

// borrows two next.js hooks: useRouter changes the address, and useSearchParams reads its "?a=1" part.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the shared page title.
import { AdminPageTitle } from "@/components/admin/admin-page-title";
// borrows the graphs.
import { DashboardCharts } from "@/components/admin/dashboard-charts";
// borrows the four "right now" cards.
import { DashboardStats } from "@/components/admin/dashboard-stats";
// borrows the shared button look and the error and loading states.
import { buttonStyles } from "@/components/ui/button-styles";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the hook that loads one address.
import { useAdminData } from "@/lib/admin";
// borrows the shapes of the reply.
import type { DashboardRange, DashboardTrends } from "@/types/admin";

// the filter buttons, in order.
const RANGES: { value: DashboardRange; label: string }[] = [
  { value: "1m", label: "Last month" },
  { value: "3m", label: "Last 3 months" },
  { value: "12m", label: "Last 12 months" },
];

// the cards of the chosen time. "key" picks the number out of the reply.
const PERIOD_CARDS: { key: keyof DashboardTrends["totals"]; label: string; note: string }[] = [
  { key: "new_users", label: "New users", note: "Student accounts created" },
  { key: "new_groups", label: "New groups", note: "Groups started" },
  { key: "join_requests", label: "Join requests", note: "Sent by students" },
  { key: "completed_sessions", label: "Sessions completed", note: "Marked by leaders" },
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
        <DashboardStats />
      </section>

      {error && <ErrorState title="Could not load the graphs" message={error} onRetry={reload} />}
      {!error && !trends && <LoadingState />}

      {!error && trends && (
        // the old numbers fade a little while the new ones load.
        <div aria-busy={isLoading} className={`flex flex-col gap-6 ${isLoading ? "opacity-60" : ""}`}>
          <section aria-labelledby="period-title" className="flex flex-col gap-3">
            <h2 id="period-title" className={SECTION_TITLE}>
              In the {rangeLabel}
            </h2>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PERIOD_CARDS.map((card) => (
                <div key={card.key} className="flex flex-col gap-1 rounded-2xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 p-5 shadow-glow">
                  <dt className="text-muted">{card.label}</dt>
                  <dd className="font-display text-3xl font-bold">{trends.totals[card.key]}</dd>
                  <dd className="text-xs text-muted">{card.note}</dd>
                </div>
              ))}
            </dl>
          </section>
          <DashboardCharts trends={trends} />
        </div>
      )}
    </>
  );
}
