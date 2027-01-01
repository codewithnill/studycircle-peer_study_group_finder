// "use client" must be the very first line. this page loads data in the browser.
"use client";

// borrows useState, to remember which page of groups is on screen.
import { useState } from "react";
// borrows Link, to move between pages without a full reload.
import Link from "next/link";
// borrows the graph parts from the "recharts" library.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
// borrows the top card of a profile.
import { ProfileHero } from "@/components/profile/profile-hero";
// borrows the colored number card and the colored labels.
import { StatCard } from "@/components/admin/stat-card";
import { Pill, type Tone } from "@/components/admin/table-parts";
// borrows the shared pieces.
import { flatButtonStyles } from "@/components/ui/button-styles";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { Pagination } from "@/components/ui/pagination";
// borrows the card colors of a person.
import { cardLook } from "@/lib/avatar";
// borrows the loader and the day writer of the admin pages.
import { formatDay, useAdminData } from "@/lib/admin";
// borrows the shapes of the replies.
import type { AdminStudent, AdminStudentGroup, GroupStatus, Paged } from "@/types/admin";
// borrows the small drawings of the buttons.
import { BackIcon } from "@/components/ui/icons";

// how many groups one page shows.
const GROUPS_PER_PAGE = 5;

const COLUMN = "mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6";
const CARD = "rounded-2xl border border-line bg-surface/70 p-5";
const TITLE = "mb-3 font-display text-lg font-semibold";

// the word and color of each group status.
const STATUS_LOOK: Record<GroupStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "green" },
  closed: { label: "Closed", tone: "amber" },
  archived: { label: "Archived", tone: "gray" },
  removed: { label: "Removed", tone: "red" },
};

// turns "2026-12-01" into "Dec".
function monthName(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
}

// the list of groups the person is in, five per page.
function Groups({ userId }: { userId: string }) {
  const [page, setPage] = useState(1);
  const { data, error, isLoading, reload } = useAdminData<Paged<AdminStudentGroup>>(
    `/admin/users/${userId}/groups?page=${page}&limit=${GROUPS_PER_PAGE}`,
  );

  return (
    <section aria-labelledby="groups-title" className={CARD}>
      <h2 id="groups-title" className={TITLE}>
        Groups
      </h2>
      {error && <ErrorState title="Could not load the groups" message={error} onRetry={reload} />}
      {!error && !data && <LoadingState />}
      {!error && data && data.meta.total === 0 && <p className="text-sm text-muted">Not in any group yet.</p>}
      {!error && data && data.data.length > 0 && (
        <>
          {/* the older rows fade a little while newer ones load. */}
          <ul aria-busy={isLoading} className={isLoading ? "opacity-60" : ""}>
            {data.data.map((group) => (
              <li key={group.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-semibold wrap-break-word">{group.title}</p>
                  <p className="text-xs text-muted">{group.subject.name}</p>
                </div>
                <Pill tone={group.role === "leader" ? "violet" : "blue"}>{group.role === "leader" ? "Leader" : "Member"}</Pill>
                <Pill tone={STATUS_LOOK[group.status].tone} dot>
                  {STATUS_LOOK[group.status].label}
                </Pill>
                <p className="text-xs text-muted">Joined {formatDay(group.joined_at)}</p>
              </li>
            ))}
          </ul>
          {data.meta.total_pages > 1 && <Pagination page={page} totalPages={data.meta.total_pages} onChange={setPage} label="Student group pages" />}
        </>
      )}
    </section>
  );
}

// the bar graph of attended sessions.
function Attendance({ months }: { months: AdminStudent["attendance_by_month"] }) {
  const rows = months.map((month) => ({ name: monthName(month.start), attended: month.attended }));

  return (
    <section aria-labelledby="attendance-title" className={CARD}>
      <h2 id="attendance-title" className={TITLE}>
        Sessions attended by month
      </h2>
      {/* the same facts in words, for screen readers, which cannot read a drawing. */}
      <p className="sr-only">{rows.map((row) => `${row.name}: ${row.attended}`).join(", ")}</p>
      <div aria-hidden="true" className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
            <CartesianGrid stroke="var(--color-line)" strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: "var(--color-muted)", fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={{ fill: "var(--color-muted)", fontSize: 12 }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "rgb(139 92 246 / 0.12)" }} contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 12 }} />
            <Bar dataKey="attended" name="Attended" fill="var(--color-accent)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

/**
 * what the admin sees about one person: the profile, four numbers, the groups, a graph, and the subjects.
 * safety: there is no email and no text of any chat or post here, because the server sends none.
 */
export function AdminStudentView({ userId }: { userId: string }) {
  const { data, error, reload } = useAdminData<{ data: AdminStudent }>(`/admin/users/${encodeURIComponent(userId)}`);
  const student = data?.data;

  const back = (
    <Link href="/admin/users" className={`${flatButtonStyles({ variant: "outline", size: "sm" })} self-start`}>
      <BackIcon className="h-4 w-4 text-accent" />
      Back to users
    </Link>
  );

  if (error || !student) {
    return (
      <div className={COLUMN}>
        {back}
        {error ? <ErrorState title="Could not load the profile" message={error} onRetry={reload} /> : <LoadingState label="Loading the profile..." />}
      </div>
    );
  }

  const { stats } = student;
  // the share of marked sessions that the person came to, from 0 to 100.
  const rate = stats.sessions_marked > 0 ? Math.round((stats.sessions_attended / stats.sessions_marked) * 100) : 0;

  return (
    <div className={COLUMN}>
      {back}
      <ProfileHero
        profile={student}
        tag={student.role === "admin" ? "Administrator" : undefined}
        coverColors={cardLook(student.id).cover}
        action={
          <>
            <Pill tone={student.status === "suspended" ? "red" : "green"} dot>
              {student.status === "suspended" ? "Suspended" : "Active"}
            </Pill>
            <span className="rounded-full border border-line px-3 py-1 text-xs font-semibold whitespace-nowrap text-muted">Joined {formatDay(student.created_at)}</span>
          </>
        }
      />

      {/* one column on phones, two from 640px, four from 1024px. */}
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard color="violet" icon="grid" label="Groups now" value={stats.groups_now} note={`${stats.groups_led} as leader`} />
        <StatCard
          color="green"
          icon="calendar"
          label="Sessions attended"
          value={stats.sessions_attended}
          note={stats.sessions_marked > 0 ? `out of ${stats.sessions_marked} marked` : "No sessions marked yet"}
        />
        <StatCard
          color="cyan"
          icon="check"
          label="Attendance rate"
          value={rate}
          suffix="%"
          percent={rate}
          note={stats.sessions_marked > 0 ? "Marked sessions only" : "Nothing to count yet"}
        />
        <StatCard
          color="pink"
          icon="send"
          label="Shared in groups"
          value={stats.posts_shared + stats.files_shared}
          note={`Posts: ${stats.posts_shared} · Files: ${stats.files_shared}`}
        />
      </dl>

      {/* one column on small screens, the groups beside the graph from 1024px. */}
      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Groups userId={userId} />
        <div className="flex min-w-0 flex-col gap-4">
          <Attendance months={student.attendance_by_month} />
          <section aria-labelledby="subjects-title" className={CARD}>
            <h2 id="subjects-title" className={TITLE}>
              Subjects of interest
            </h2>
            {student.subjects.length === 0 ? (
              <p className="text-sm text-muted">No subjects yet.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {student.subjects.map((subject) => (
                  <li key={subject.id} className="max-w-full rounded-full border border-line bg-surface-raised px-3 py-1.5 text-sm font-medium wrap-break-word">
                    {subject.name}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
