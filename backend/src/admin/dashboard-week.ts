// bangladesh time is 6 hours ahead of utc all year. there is no summer time change.
// utc is the shared world clock that the database uses.
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

// the number of milliseconds in one day.
const DAY_MS = 24 * 60 * 60 * 1000;

// the first moment of a week, and the first moment of the next week. both are utc times.
export interface WeekRange {
  start: Date;
  end: Date;
}

// gives the current week in bangladesh time: sunday 00:00 up to the next sunday 00:00.
// "now" is passed in, so a test can use any fixed moment.
export function getDhakaWeekRange(now: Date): WeekRange {
  // moves the clock forward by 6 hours, so the "utc" parts of this date show the dhaka calendar.
  const dhaka = new Date(now.getTime() + DHAKA_OFFSET_MS);
  // midnight of today's dhaka date, still on the shifted clock.
  const todayStart = Date.UTC(dhaka.getUTCFullYear(), dhaka.getUTCMonth(), dhaka.getUTCDate());
  // getUTCDay() gives 0 for sunday, so it is also the number of days to go back.
  const sundayStart = todayStart - dhaka.getUTCDay() * DAY_MS;
  // takes the 6 hours away again, to get the real utc moment.
  const start = new Date(sundayStart - DHAKA_OFFSET_MS);
  // the week ends seven days later. this moment itself belongs to the next week.
  const end = new Date(start.getTime() + 7 * DAY_MS);
  return { start, end };
}
