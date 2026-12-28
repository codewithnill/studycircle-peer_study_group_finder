// the time ranges of the dashboard graphs, and how each range is cut into points.
// all days are bangladesh days.

// bangladesh time is 6 hours ahead of utc all year. utc is the shared world clock of the database.
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

// the number of milliseconds in one day.
const DAY_MS = 24 * 60 * 60 * 1000;

// the three choices of the filter buttons: one month, three months, twelve months.
export const DASHBOARD_RANGES = ['1m', '3m', '12m'] as const;

// one of the three words above.
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

// the choice used when the request names none.
export const DEFAULT_DASHBOARD_RANGE: DashboardRange = '12m';

// how long one point of a graph is.
export type BucketSize = 'day' | 'week' | 'month';

// one point of a graph. "from" belongs to it, and "to" is the first moment after it.
export interface Bucket {
  // the first day of the point, for example "2026-12-01".
  start: string;
  from: Date;
  to: Date;
}

// all the points of one range, oldest first.
export interface BucketPlan {
  size: BucketSize;
  buckets: Bucket[];
}

// makes one point from two dhaka midnights. both are written on a clock shifted by 6 hours.
function toBucket(fromMs: number, toMs: number): Bucket {
  return {
    // the first 10 letters of the text form are the day.
    start: new Date(fromMs).toISOString().slice(0, 10),
    // takes the 6 hours away again, to get the real utc moments.
    from: new Date(fromMs - DHAKA_OFFSET_MS),
    to: new Date(toMs - DHAKA_OFFSET_MS),
  };
}

// cuts a range into points. "now" is passed in, so a test can use any fixed moment.
export function getBucketPlan(range: DashboardRange, now: Date): BucketPlan {
  // moves the clock forward by 6 hours, so the "utc" parts of this date show the dhaka calendar.
  const dhaka = new Date(now.getTime() + DHAKA_OFFSET_MS);
  const year = dhaka.getUTCFullYear();
  const month = dhaka.getUTCMonth();

  // twelve calendar months, ending with the current month.
  if (range === '12m') {
    const buckets = Array.from({ length: 12 }, (_, index) =>
      // Date.UTC accepts a month below 0 and steps back into the earlier year by itself.
      toBucket(Date.UTC(year, month - 11 + index, 1), Date.UTC(year, month - 10 + index, 1)),
    );
    return { size: 'month', buckets };
  }

  // the first moment of tomorrow. the last point ends here, so today is included.
  const end = Date.UTC(year, month, dhaka.getUTCDate()) + DAY_MS;
  // one month is 30 single days. three months are 13 weeks.
  const count = range === '1m' ? 30 : 13;
  const length = range === '1m' ? DAY_MS : 7 * DAY_MS;

  const buckets = Array.from({ length: count }, (_, index) => {
    // counts back from the end, so the oldest point comes first.
    const from = end - (count - index) * length;
    return toBucket(from, from + length);
  });
  return { size: range === '1m' ? 'day' : 'week', buckets };
}
