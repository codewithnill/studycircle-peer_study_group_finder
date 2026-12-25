// borrows the helper that gives today's date in bangladesh, so "today" never depends on the computer's own time zone.
import { todayInBangladesh } from "@/lib/exam-date";

// the number of milliseconds in one day.
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// writes only the clock time in bangladesh, for example "7:00 PM".
const TIME_FORMAT = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Dhaka",
  hour: "numeric",
  minute: "2-digit",
});

// writes a short day in bangladesh, for example "Sun, 27 Dec".
const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  weekday: "short",
  day: "numeric",
  month: "short",
});

/**
 * writes a session start for people, in bangladesh time:
 * "Today, 7:00 PM", "Tomorrow, 7:00 PM", or "Sun, 27 Dec, 7:00 PM".
 * a session in another year also shows the year, so it is never mistaken for this year.
 * "now" can be passed in by a test. normal code leaves it out.
 */
export function formatSessionTime(isoTime: string, now: Date = new Date()): string {
  // turns the utc text from the api into a date.
  const start = new Date(isoTime);
  const time = TIME_FORMAT.format(start);

  // both days as bangladesh text like "2026-12-27".
  const startDay = todayInBangladesh(start);
  const today = todayInBangladesh(now);

  if (startDay === today) return `Today, ${time}`;
  // bangladesh has no summer clock change, so adding 24 hours always gives the next day.
  if (startDay === todayInBangladesh(new Date(now.getTime() + MS_PER_DAY))) return `Tomorrow, ${time}`;

  // the first 4 letters of the day text are the year.
  const year = startDay.slice(0, 4) === today.slice(0, 4) ? "" : ` ${startDay.slice(0, 4)}`;
  return `${DAY_FORMAT.format(start)}${year}, ${time}`;
}
