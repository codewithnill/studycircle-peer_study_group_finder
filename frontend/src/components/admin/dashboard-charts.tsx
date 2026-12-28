// "use client" must be the very first line. the graphs measure the screen, so they run in the browser.
"use client";

// borrows the ReactNode type ("anything react can draw").
import type { ReactNode } from "react";
// borrows the graph parts from the "recharts" library:
// the area, bar, and ring graphs, their axes and grid, the hover box,
// and "ResponsiveContainer", which makes a graph as wide as its card.
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
// borrows the hook that tells when an element has scrolled into view.
import { useInView } from "@/hooks/use-in-view";
// borrows the shape of the reply.
import type { DashboardTrends, GroupStatus } from "@/types/admin";

// one line or one set of bars: the field it reads, its name in the legend, and its color.
type Series = { key: string; name: string; color: string };

// the colors of the graphs. they are bright enough for the dark background and easy to tell apart.
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";
const GREEN = "#34d399";
const BLUE = "#60a5fa";
const ROSE = "#fb7185";
const AMBER = "#fbbf24";
const SLATE = "#64748b";
const GRAY = "var(--color-muted)";

const GROWTH: Series[] = [
  { key: "new_users", name: "New users", color: VIOLET },
  { key: "new_groups", name: "New groups", color: CYAN },
];
const REQUESTS: Series[] = [
  { key: "approved", name: "Approved", color: GREEN },
  { key: "rejected", name: "Rejected", color: ROSE },
  { key: "pending", name: "Pending", color: AMBER },
  { key: "cancelled", name: "Cancelled", color: SLATE },
];
const SESSIONS: Series[] = [
  { key: "completed", name: "Completed", color: BLUE },
  { key: "cancelled", name: "Cancelled", color: ROSE },
];
const STATUSES: { key: GroupStatus; name: string; color: string }[] = [
  { key: "active", name: "Active", color: GREEN },
  { key: "closed", name: "Closed", color: BLUE },
  { key: "archived", name: "Archived", color: AMBER },
  { key: "removed", name: "Removed", color: ROSE },
];
// one color for each of the five most popular subjects.
const SUBJECT_COLORS = [VIOLET, CYAN, GREEN, AMBER, ROSE];

// the look of the axis words, the grid lines, and the hover box.
const TICK = { fill: GRAY, fontSize: 12 };
const GRID = "var(--color-line)";
const TOOLTIP = {
  contentStyle: { background: "var(--color-surface-raised)", border: "1px solid var(--color-line)", borderRadius: 12, fontSize: 13 },
  labelStyle: { color: "var(--color-foreground)", fontWeight: 600 },
  // the words of each row stay light. the graph colors are in the legend.
  itemStyle: { color: "var(--color-foreground)" },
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
    <section aria-label={title} className={`flex min-w-0 flex-col rounded-2xl border border-line bg-surface/70 p-4 sm:p-5 ${wide ? "lg:col-span-2" : ""}`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display font-bold">{title}</h2>
        {note && <p className="text-xs text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

// draws a graph only when its place is on the screen, so the person sees it move.
// the empty box keeps the same height before that, so the page does not jump.
function WhenSeen({ height, children }: { height: number; children: ReactNode }) {
  const { ref, isSeen } = useInView<HTMLDivElement>();
  return (
    <div ref={ref} style={{ minHeight: height }}>
      {isSeen && children}
    </div>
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

// the names of the colors, above a graph.
function ColorLegend({ series }: { series: Series[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {series.map((item) => (
        <li key={item.key} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ background: item.color }} />
          {item.name}
        </li>
      ))}
    </ul>
  );
}

// a top to bottom fade of one color. a graph shape uses it by its id.
function Fade({ id, color, from, to }: { id: string; color: string; from: number; to: number }) {
  return (
    <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stopColor={color} stopOpacity={from} />
      <stop offset="1" stopColor={color} stopOpacity={to} />
    </linearGradient>
  );
}

// a graph of bars that stand next to each other, one color per series.
// "name" makes the ids of the fades different in each graph.
function GroupedBars({ name, rows, series }: { name: string; rows: Row[]; series: Series[] }) {
  return (
    <>
      <ColorLegend series={series} />
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: -20 }} barGap={2}>
          <defs>
            {series.map((item) => (
              <Fade key={item.key} id={`${name}-${item.key}`} color={item.color} from={1} to={0.45} />
            ))}
          </defs>
          <CartesianGrid stroke={GRID} strokeDasharray="4 4" vertical={false} />
          {/* "minTickGap" leaves out some words when they would touch each other. */}
          <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={false} minTickGap={12} />
          {/* "allowDecimals={false}" because there is no half request. */}
          <YAxis allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} />
          <Tooltip {...TOOLTIP} cursor={{ fill: GRID, opacity: 0.35 }} />
          {series.map((item) => (
            <Bar key={item.key} dataKey={item.key} name={item.name} fill={`url(#${name}-${item.key})`} radius={[4, 4, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </>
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
        <WhenSeen height={308}>
          <ColorLegend series={GROWTH} />
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={growth} margin={{ top: 4, right: 12, bottom: 0, left: -20 }}>
              <defs>
                {GROWTH.map((item) => (
                  <Fade key={item.key} id={`growth-${item.key}`} color={item.color} from={0.4} to={0.02} />
                ))}
              </defs>
              <CartesianGrid stroke={GRID} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={false} minTickGap={12} />
              <YAxis allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} />
              <Tooltip {...TOOLTIP} />
              {GROWTH.map((item) => (
                <Area key={item.key} type="linear" dataKey={item.key} name={item.name} stroke={item.color} strokeWidth={2.5} fill={`url(#growth-${item.key})`} dot={{ r: 3, fill: item.color, strokeWidth: 0 }} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </WhenSeen>
        <HiddenTable caption="New users and new groups" rows={growth} series={GROWTH} />
      </ChartCard>

      <ChartCard title="Join requests" note={note}>
        <WhenSeen height={288}>
          <GroupedBars name="requests" rows={requests} series={REQUESTS} />
        </WhenSeen>
        <HiddenTable caption="Join requests by status" rows={requests} series={REQUESTS} />
      </ChartCard>

      <ChartCard title="Sessions" note={note}>
        <WhenSeen height={288}>
          <GroupedBars name="sessions" rows={sessions} series={SESSIONS} />
        </WhenSeen>
        <HiddenTable caption="Completed and cancelled sessions" rows={sessions} series={SESSIONS} />
      </ChartCard>

      <ChartCard title="Groups by status" note="All time">
        {groupTotal === 0 ? (
          <p className="text-sm text-muted">No groups yet.</p>
        ) : (
          // "flex-1" fills the height of the card, so the ring sits in the middle with no empty corner.
          <div className="flex flex-1 flex-col items-center justify-between gap-4">
            {/* the total sits in the hole of the ring. */}
            <div aria-hidden="true" className="flex flex-1 items-center">
              <div className="relative h-52 w-52">
                <WhenSeen height={208}>
                  <ResponsiveContainer width="100%" height={208}>
                    <PieChart>
                      <Pie data={slices} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="100%" paddingAngle={3} cornerRadius={6} stroke="none" />
                      <Tooltip {...TOOLTIP} />
                    </PieChart>
                  </ResponsiveContainer>
                </WhenSeen>
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-display text-3xl font-bold">{groupTotal}</span>
              </div>
            </div>
            {/* one box per status, across the whole card. it is real text, so it can be read aloud. */}
            <ul className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
              {slices.map((slice) => (
                <li key={slice.name} className="flex flex-col items-center rounded-xl border border-line bg-surface px-2 py-2">
                  <span className="flex items-center gap-1.5 text-xs text-muted">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ background: slice.fill }} />
                    {slice.name}
                  </span>
                  <span className="font-display text-lg font-bold">{slice.value}</span>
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
          <WhenSeen height={286}>
            <ResponsiveContainer width="100%" height={286}>
              <BarChart data={trends.top_subjects.map((subject, index) => ({ ...subject, fill: SUBJECT_COLORS[index % SUBJECT_COLORS.length] }))} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={GRID} strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" width={130} tick={TICK} tickLine={false} axisLine={false} />
                <Tooltip {...TOOLTIP} cursor={{ fill: GRID, opacity: 0.35 }} />
                <Bar dataKey="groups" name="Groups" radius={[0, 6, 6, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </WhenSeen>
        )}
      </ChartCard>
    </div>
  );
}
