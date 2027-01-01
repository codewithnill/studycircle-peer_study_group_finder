// the week of the dashboard is counted in utc, like every other date on the server.
// utc is the shared world clock. it has no time zone and no summer time.

// the number of milliseconds in one day.
const DAY_MS = 24 * 60 * 60 * 1000;

// the first moment of a week, and the first moment of the next week.
export interface WeekRange {
  start: Date;
  end: Date;
}

// gives the current week in utc: sunday 00:00 up to the next sunday 00:00.
// "now" is passed in, so a test can use any fixed moment.
export function getUtcWeekRange(now: Date): WeekRange {
  // midnight of today's date in utc.
  const todayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  // getUTCDay() gives 0 for sunday, so it is also the number of days to go back.
  const start = new Date(todayStart - now.getUTCDay() * DAY_MS);
  // the week ends seven days later. this moment itself belongs to the next week.
  const end = new Date(start.getTime() + 7 * DAY_MS);
  return { start, end };
}
