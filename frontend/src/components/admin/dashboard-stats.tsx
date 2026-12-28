// "use client" must be the very first line. the numbers are asked for from the browser,
// because only the browser holds the login cookie.
"use client";

// borrows the shared loading and error states.
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the colored number card.
import { StatCard } from "@/components/admin/stat-card";
// borrows the hook that loads one address.
import { useAdminData } from "@/lib/admin";
// borrows the shape of the four numbers.
import type { DashboardNumbers, DashboardTrends } from "@/types/admin";

// the props: the group counts by status, once they have arrived.
type DashboardStatsProps = {
  groupStatus?: DashboardTrends["group_status"];
};

/**
 * the four "right now" numbers of the dashboard, with a loading state and an error state.
 */
export function DashboardStats({ groupStatus }: DashboardStatsProps) {
  // asks GET /admin/dashboard. every successful reply wraps its content in "data".
  const { data, error, reload } = useAdminData<{ data: DashboardNumbers }>("/admin/dashboard");

  // a failed request shows the message and a "try again" button.
  if (error) return <ErrorState title="Could not load the numbers" message={error} onRetry={reload} />;
  // nothing has arrived yet.
  if (!data) return <LoadingState />;

  const numbers = data.data;
  // every group of every status, added up. 0 while the counts are on the way.
  const allGroups = groupStatus ? Object.values(groupStatus).reduce((sum, count) => sum + count, 0) : 0;
  // the share of active groups. it is left out until there is something to compare with.
  const activeShare = allGroups > 0 ? Math.min(100, (numbers.active_groups / allGroups) * 100) : undefined;

  return (
    // one column on phones, two from 640px, four from 1024px.
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard color="violet" icon="users" label="Total users" value={numbers.total_users} note="Students only" />
      <StatCard
        color="cyan"
        icon="grid"
        label="Active groups"
        value={numbers.active_groups}
        note={allGroups > 0 ? `${numbers.active_groups} of ${allGroups} groups` : "Open right now"}
        percent={activeShare}
      />
      <StatCard color="green" icon="calendar" label="Sessions this week" value={numbers.sessions_this_week} note="Sunday to Saturday" />
      {/* amber and a label, only when a report really waits. */}
      <StatCard
        color={numbers.open_reports > 0 ? "amber" : "green"}
        icon="flag"
        label="Open reports"
        value={numbers.open_reports}
        note={numbers.open_reports > 0 ? "Waiting for review" : "All clear"}
        chip
      />
    </dl>
  );
}
