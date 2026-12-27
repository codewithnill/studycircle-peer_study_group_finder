// "use client" must be the very first line. the numbers are asked for from the browser,
// because only the browser holds the login cookie.
"use client";

// borrows the ReactNode type, for the drawing inside an icon.
import type { ReactNode } from "react";
// borrows the shared loading and error states.
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the hook that loads one address.
import { useAdminData } from "@/lib/admin";
// borrows the shape of the four numbers.
import type { DashboardNumbers } from "@/types/admin";

// the four cards, in order. "key" picks the number out of the reply. "icon" is a small drawing.
const CARDS: { key: keyof DashboardNumbers; label: string; note: string; icon: ReactNode }[] = [
  {
    key: "total_users",
    label: "Total users",
    note: "Students only",
    icon: <path d="M5.5 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3.5 5.5" />,
  },
  {
    key: "active_groups",
    label: "Active groups",
    note: "Open right now",
    icon: <path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z" />,
  },
  {
    key: "sessions_this_week",
    label: "Sessions this week",
    note: "Sunday to Saturday",
    icon: <path d="M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 10h18M8 3v4M16 3v4" />,
  },
  {
    key: "open_reports",
    label: "Open reports",
    note: "Waiting for review",
    icon: <path d="M5 21V4h12l-2 4 2 4H5" />,
  },
];

/**
 * the four numbers of the dashboard, with a loading state and an error state.
 */
export function DashboardStats() {
  // asks GET /admin/dashboard. every successful reply wraps its content in "data".
  const { data, error, reload } = useAdminData<{ data: DashboardNumbers }>("/admin/dashboard");

  // a failed request shows the message and a "try again" button.
  if (error) return <ErrorState title="Could not load the numbers" message={error} onRetry={reload} />;
  // nothing has arrived yet.
  if (!data) return <LoadingState />;

  return (
    // a "dl" is a list of names and values. one column on phones, two from 640px, four from 1024px.
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {CARDS.map((card) => (
        <div
          key={card.key}
          className="flex flex-col gap-1 rounded-2xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 p-5 shadow-glow"
        >
          {/* the icon is decoration only, so screen readers skip it. */}
          <span aria-hidden="true" className="mb-2 flex h-14 w-14 items-center justify-center rounded-xl bg-linear-to-br from-primary-strong to-electric text-white">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
              {card.icon}
            </svg>
          </span>
          <dt className="text-muted">{card.label}</dt>
          <dd className="font-display text-3xl font-bold">{data.data[card.key]}</dd>
          <dd className="text-xs text-muted">{card.note}</dd>
        </div>
      ))}
    </dl>
  );
}
