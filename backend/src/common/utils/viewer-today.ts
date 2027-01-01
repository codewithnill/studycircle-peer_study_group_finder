// one day in milliseconds.
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// writes the utc day of a moment as "YYYY-MM-DD".
function utcDay(moment: number): string {
  // the first 10 characters of the utc text are the day.
  return new Date(moment).toISOString().slice(0, 10);
}

// gives the day that counts as "today" for one request.
// an exam date is a plain day with no time zone, so only the viewer knows which day it is for them.
// every time zone on earth is at most one day before or after the utc day.
// safety: a sent day outside that window is ignored, so nobody can move "today" far into the past.
export function resolveToday(viewerToday?: string, now: Date = new Date()): string {
  // the three days that can really be "today" somewhere.
  const possible = [-1, 0, 1].map((step) => utcDay(now.getTime() + step * MS_PER_DAY));
  // a believable day from the viewer wins. anything else falls back to the utc day.
  return viewerToday !== undefined && possible.includes(viewerToday) ? viewerToday : utcDay(now.getTime());
}
