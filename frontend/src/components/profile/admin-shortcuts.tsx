// "use client" must be the very first line. the numbers are asked for from the browser,
// because only the browser holds the login cookie.
"use client";

// borrows the Link component from next.js, for moving between pages without a full reload.
import Link from "next/link";
// borrows the card colors of the dashboard, so both places match.
import { STAT_COLORS } from "@/components/admin/stat-card";
// borrows the hook that loads one admin address.
import { useAdminData } from "@/lib/admin";
// borrows the shape of the four numbers.
import type { DashboardNumbers } from "@/types/admin";
// borrows a shared drawn icon, so the same sign looks the same everywhere.
import { ChevronRightIcon } from "@/components/ui/icons";

// the four admin pages. "note" writes the small colored line from the numbers, once they arrive.
const SHORTCUTS = [
  {
    href: "/admin",
    title: "Dashboard",
    text: "Numbers and graphs",
    color: STAT_COLORS.violet,
    icon: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
    note: (numbers?: DashboardNumbers) => (numbers ? `${numbers.open_reports} open reports` : "Open"),
  },
  {
    href: "/admin/users",
    title: "Users",
    text: "Find and view students",
    color: STAT_COLORS.cyan,
    icon: "M5.5 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3.5 5.5",
    note: (numbers?: DashboardNumbers) => (numbers ? `${numbers.total_users} students` : "Open"),
  },
  {
    href: "/admin/groups",
    title: "Groups",
    text: "See every study group",
    color: STAT_COLORS.green,
    icon: "M3 5h18v14H3zM12 9v6M9 12h6",
    note: (numbers?: DashboardNumbers) => (numbers ? `${numbers.active_groups} active` : "Open"),
  },
  {
    href: "/admin/subjects",
    title: "Subjects and levels",
    text: "Add, edit, or hide",
    color: STAT_COLORS.amber,
    icon: "M5 4h14v16H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12",
    note: () => "Manage the lists",
  },
];

/**
 * the four shortcut cards on the admin's own profile.
 * if the numbers cannot be loaded, the links still work and only the counts are left out.
 */
export function AdminShortcuts() {
  // asks GET /admin/dashboard. safety: the server gives it to an admin only.
  const { data } = useAdminData<{ data: DashboardNumbers }>("/admin/dashboard");

  return (
    <section aria-labelledby="shortcuts-title">
      <h2 id="shortcuts-title" className="mb-3 font-display text-lg font-semibold">
        Admin shortcuts
      </h2>
      {/* one column on phones, two from 640px, four from 1024px. */}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SHORTCUTS.map((item) => (
          <li key={item.href}>
            {/* the whole card is one link. it rises a little under the mouse. */}
            <Link
              href={item.href}
              className="flex h-full flex-col gap-3 rounded-2xl border bg-surface p-5 transition duration-200 hover:-translate-y-1.5 hover:brightness-125 motion-reduce:hover:translate-y-0"
              style={{
                borderColor: `rgba(${item.color}, 0.4)`,
                backgroundImage: `radial-gradient(120% 90% at 100% 0%, rgba(${item.color}, 0.2), transparent 60%)`,
              }}
            >
              <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-xl border" style={{ color: `rgb(${item.color})`, background: `rgba(${item.color}, 0.16)`, borderColor: `rgba(${item.color}, 0.35)` }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                  <path d={item.icon} />
                </svg>
              </span>
              <span className="flex-1">
                <span className="block font-display font-bold">{item.title}</span>
                <span className="block text-sm text-muted">{item.text}</span>
              </span>
              <span className="text-xs font-semibold" style={{ color: `rgb(${item.color})` }}>
                {item.note(data?.data)} <ChevronRightIcon className="inline h-3.5 w-3.5 align-[-2px]" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
