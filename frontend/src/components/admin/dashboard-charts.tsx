// "use client" must be the very first line. the graphs measure the screen, so they run in the browser.
"use client";

// borrows the ReactNode type ("anything react can draw").
import type { ReactNode } from "react";
// borrows the graph parts from the "recharts" library:
// the line, bar, and ring graphs, their axes and grid, the legend, the hover box,
// and "ResponsiveContainer", which makes a graph as wide as its card.
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
// borrows the shape of the reply.
import type { DashboardTrends, GroupStatus } from "@/types/admin";

// one line or one set of bars: the field it reads, its name in the legend, and its color.
type Series = { key: string; name: string; color: string };

// the colors come from the theme where the theme has them. amber is not in the theme.
const VIOLET = "var(--color-primary)";
const CYAN = "var(--color-accent)";
const RED = "var(--color-danger)";
const GRAY = "var(--color-muted)";
const AMBER = "#fbbf24";

const GROWTH: Series[] = [
  { key: "new_users", name: "New users", color: VIOLET },
  { key: "new_groups", name: "New groups", color: CYAN },
];
const REQUESTS: Series[] = [
  { key: "approved", name: "Approved", color: CYAN },
  { key: "rejected", name: "Rejected", color: RED },
  { key: "pending", name: "Pending", color: AMBER },
  { key: "cancelled", name: "Cancelled", color: GRAY },
];
const SESSIONS: Series[] = [
  { key: "completed", name: "Completed", color: VIOLET },
  { key: "cancelled", name: "Cancelled", color: RED },
];
const STATUSES: { key: GroupStatus; name: string; color: string }[] = [
  { key: "active", name: "Active", color: CYAN },
  { key: "closed", name: "Closed", color: VIOLET },
  { key: "archived", name: "Archived", color: GRAY },
  { key: "removed", name: "Removed", color: RED },
];

// the look of the axis words, the grid lines, and the hover box.
const TICK = { fill: GRAY, fontSize: 12 };
const GRID = "var(--color-line)";
const TOOLTIP = {
  contentStyle: { background: "var(--color-surface-raised)", border: "1px solid var(--color-line)", borderRadius: 12, fontSize: 13 },
  labelStyle: { color: "var(--color-foreground)", fontWeight: 600 },
  // keeps the rows in the same order as the legend, in place of a to z.
  itemSorter: () => 0,
};

// writes a day like "5 Dec", or a month like "Dec". "UTC" stops the browser moving the day.
const DAY_LABEL = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const MONTH_LABEL = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

// what one point of a graph is, in words.
const BUCKET_NOTE = { day: "One point per day", week: "One point per week", month: "One point per month" };

// one row of numbers for a graph: the words under the axis, and one number per series.
type Row = Record<string, string | number>;

/**
 * the card around one graph: a title, a short note, and the graph.
 */
function ChartCard({ title, note, wide = false, children }: { title: string; note?: string; wide?: boolean; children: ReactNode }) {
  return (
    // "min-w-0" lets a graph shrink with its card. a wide card takes both columns.
    <section aria-label={title} className={`min-w-0 rounded-2xl border border-line bg-surface/70 p-4 sm:p-5 ${wide ? "lg:col-span-2" : ""}`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display font-bold">{title}</h2>
        {note && <p className="text-xs text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/**
 * the same numbers as a table that only screen readers hear, because a picture cannot be read aloud.
 */
function HiddenTable({ caption, rows, series }: { caption: string; rows: Row[]; series: Series[] }) {
  return (
    // the outer box does the hiding, because a table does not shrink to nothing by itself.
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Time</th>
            {series.map((item) => (
              <th key={item.key} scope="col">
                {item.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.label}</th>
              {series.map((item) => (
                <td key={item.key}>{row[item.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// a graph of bars that stand next to each other, one color per series.
function GroupedBars({ rows, series }: { rows: Row[]; series: Series[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: -20 }} barGap={1}>
        <CartesianGrid stroke={GRID} vertical={false} />
        {/* "minTickGap" leaves out some words when they would touch each other. */}
        <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={false} minTickGap={12} />
        {/* "allowDecimals={false}" because there is no half request. */}
        <YAxis allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} />
        <Tooltip {...TOOLTIP} cursor={{ fill: GRID, opacity: 0.35 }} />
        {/* "itemSorter={null}" keeps the order of the list above. */}
        <Legend itemSorter={null} iconType="square" wrapperStyle={{ fontSize: 13 }} />
        {series.map((item) => (
          <Bar key={item.key} dataKey={item.key} name={item.name} fill={item.color} radius={[3, 3, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/**
 * the five graphs of the dashboard.
 */
export function DashboardCharts({ trends }: { trends: DashboardTrends }) {
  // turns each point into one flat row, which is what the graphs can read.
  const format = trends.bucket === "month" ? MONTH_LABEL : DAY_LABEL;
  const points = trends.points.map((point) => ({ point, id: point.start, label: format.format(new Date(`${point.start}T00:00:00Z`)) }));
  const growth: Row[] = points.map(({ point, id, label }) => ({ id, label, new_users: point.new_users, new_groups: point.new_groups }));
  const requests: Row[] = points.map(({ point, id, label }) => ({ id, label, ...point.join_requests }));
  const sessions: Row[] = points.map(({ point, id, label }) => ({ id, label, ...point.sessions }));

  // the ring: one slice per status. "fill" is the color of the slice.
  const slices = STATUSES.map((status) => ({ name: status.name, value: trends.group_status[status.key], fill: status.color }));
  const groupTotal = slices.reduce((sum, slice) => sum + slice.value, 0);
  const note = BUCKET_NOTE[trends.bucket];

  return (
    // one column on phones, two from 1024px.
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="Growth" note={note} wide>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={growth} margin={{ top: 4, right: 12, bottom: 0, left: -20 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={false} minTickGap={12} />
            <YAxis allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} />
            <Tooltip {...TOOLTIP} />
            <Legend itemSorter={null} iconType="square" wrapperStyle={{ fontSize: 13 }} />
            {GROWTH.map((item) => (
              <Line key={item.key} type="linear" dataKey={item.key} name={item.name} stroke={item.color} strokeWidth={2.5} dot={{ r: 3, fill: item.color }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
        <HiddenTable caption="New users and new groups" rows={growth} series={GROWTH} />
      </ChartCard>

      <ChartCard title="Join requests" note={note}>
        <GroupedBars rows={requests} series={REQUESTS} />
        <HiddenTable caption="Join requests by status" rows={requests} series={REQUESTS} />
      </ChartCard>

      <ChartCard title="Sessions" note={note}>
        <GroupedBars rows={sessions} series={SESSIONS} />
        <HiddenTable caption="Completed and cancelled sessions" rows={sessions} series={SESSIONS} />
      </ChartCard>

      <ChartCard title="Groups by status" note="All time">
        {groupTotal === 0 ? (
          <p className="text-sm text-muted">No groups yet.</p>
        ) : (
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            {/* the total sits in the hole of the ring. */}
            <div aria-hidden="true" className="relative h-52 w-52 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={slices} dataKey="value" nameKey="name" innerRadius="65%" outerRadius="100%" stroke="none" />
                  <Tooltip {...TOOLTIP} itemStyle={{ color: "var(--color-foreground)" }} />
                </PieChart>
              </ResponsiveContainer>
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-display text-3xl font-bold">{groupTotal}</span>
            </div>
            {/* the legend, with the number of each status. it is real text, so it can be read aloud. */}
            <ul className="flex flex-col gap-2 text-sm">
              {slices.map((slice) => (
                <li key={slice.name} className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-3 w-3 rounded-sm" style={{ background: slice.fill }} />
                  {slice.name} <span className="font-semibold">{slice.value}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </ChartCard>

      <ChartCard title="Most popular subjects" note="Number of groups, all time">
        {trends.top_subjects.length === 0 ? (
          <p className="text-sm text-muted">No groups yet.</p>
        ) : (
          // the bars lie flat, so long subject names stay readable on a phone.
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={trends.top_subjects} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={GRID} horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" width={130} tick={TICK} tickLine={false} axisLine={false} />
              <Tooltip {...TOOLTIP} cursor={{ fill: GRID, opacity: 0.35 }} />
              <Bar dataKey="groups" name="Groups" fill={VIOLET} radius={[0, 4, 4, 0]} barSize={22} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>
    </div>
  );
}
