// "use client" must be the very first line. the numbers are asked for from the browser,
// because only the browser holds the login cookie.
"use client";

// borrows the shared loading and error states.
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the colored number card and the card colors.
import { STAT_COLORS, StatCard } from "@/components/admin/stat-card";
// borrows the hook that loads one address.
import { useAdminData } from "@/lib/admin";
// borrows the shape of the impact numbers. "import type" loads no running code.
import type { AdminImpact } from "@/types/admin";

// from this many hours on, the waiting time is easier to read in days.
const DAYS_FROM_HOURS = 48;

/** gives 0 digits after the point for a whole number, and 1 for any other. */
function digitsOf(value: number | null): number {
  return value === null || Number.isInteger(value) ? 0 : 1;
}

/**
 * 24 small marks, one for each hour of a day. the marks of the waiting time are colored.
 * it is a picture only, so screen readers skip it.
 */
function HourStrip({ hours }: { hours: number }) {
  return (
    <div aria-hidden="true" className="flex gap-1">
      {/* "Array.from" makes a list of 24 places to draw. */}
      {Array.from({ length: 24 }, (_, hour) => (
        <span key={hour} className="h-1.5 flex-1 rounded-full bg-line" style={hour < Math.round(hours) ? { background: `rgb(${STAT_COLORS.pink})` } : undefined} />
      ))}
    </div>
  );
}

/**
 * five stars, filled up to the rating. 4.3 fills four stars and a part of the fifth.
 * it repeats the number, so screen readers skip it.
 */
function Stars({ rating }: { rating: number }) {
  return (
    // the grey stars lie below. the amber stars lie on top and are cut off at the right width.
    <div aria-hidden="true" className="relative w-fit text-2xl leading-none tracking-[0.2em]">
      <span className="text-line">★★★★★</span>
      <span className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap" style={{ width: `${(rating / 5) * 100}%`, color: `rgb(${STAT_COLORS.amber})` }}>
        ★★★★★
      </span>
    </div>
  );
}

/**
 * four numbers that show whether the platform helps students find a study group. they cover all time.
 */
export function DashboardImpact() {
  // asks GET /admin/impact. safety: the server answers admins only.
  const { data, error, reload } = useAdminData<{ data: AdminImpact }>("/admin/impact");

  return (
    <section aria-labelledby="impact-title" className="flex flex-col gap-3">
      <div>
        <h2 id="impact-title" className="font-display text-sm font-semibold uppercase tracking-wider text-violet-300">
          Impact, all time
        </h2>
        {/* the time buttons at the top do not change these numbers, so the line says so. */}
        <p className="text-xs text-muted">The time buttons do not change these. Removed groups are not counted.</p>
      </div>
      {error && <ErrorState title="Could not load the impact numbers" message={error} onRetry={reload} />}
      {!error && !data && <LoadingState />}
      {!error && data && <ImpactCards impact={data.data} />}
    </section>
  );
}

/** the four cards. a number with nothing to count shows words in place of a number. */
function ImpactCards({ impact }: { impact: AdminImpact }) {
  const { first_join: firstJoin, reply_rate: replyRate, repeat_groups: repeat, reviews } = impact;
  // long waits are shown in days, with one digit after the point.
  const hours = firstJoin.average_hours;
  const inDays = hours !== null && hours >= DAYS_FROM_HOURS;
  const wait = hours !== null && inDays ? Math.round((hours / 24) * 10) / 10 : hours;

  return (
    // one column on phones, two from 640px, four from 1024px.
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        color="pink"
        icon="clock"
        label="Time to join a first group"
        value={wait}
        decimals={digitsOf(wait)}
        suffix={inDays ? " days" : " h"}
        note={hours === null ? "No approved request yet" : `Average of ${firstJoin.students_counted} ${firstJoin.students_counted === 1 ? "student" : "students"}`}
        // the strip shows one day, so it is left out for longer waits.
        footer={hours !== null && !inDays ? <HourStrip hours={hours} /> : undefined}
      />
      <StatCard
        color="cyan"
        icon="send"
        label="Join requests answered"
        value={replyRate.percent}
        decimals={digitsOf(replyRate.percent)}
        suffix="%"
        note={replyRate.total === 0 ? "No requests yet" : `${replyRate.replied} of ${replyRate.total} requests`}
        percent={replyRate.percent ?? undefined}
      />
      <StatCard
        color="green"
        icon="repeat"
        label="Groups that met twice or more"
        value={repeat.percent}
        decimals={digitsOf(repeat.percent)}
        suffix="%"
        note={repeat.total_groups === 0 ? "No groups yet" : `${repeat.count} of ${repeat.total_groups} groups`}
        percent={repeat.percent ?? undefined}
      />
      <StatCard
        color="amber"
        icon="star"
        label="Session rating"
        value={reviews.average_rating}
        decimals={1}
        note={reviews.review_count === 0 ? "No reviews yet" : `From ${reviews.review_count} ${reviews.review_count === 1 ? "review" : "reviews"}`}
        footer={reviews.average_rating !== null ? <Stars rating={reviews.average_rating} /> : undefined}
      />
    </dl>
  );
}
