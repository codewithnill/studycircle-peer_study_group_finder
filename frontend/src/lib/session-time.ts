// borrows the helper that gives today's date in bangladesh, so "today" never depends on the computer's own time zone.
import { todayInBangladesh } from "@/lib/exam-date";

// the two clock styles: "12" writes 7:00 PM, and "24" writes 19:00.
export type TimeFormat = "12" | "24";

// the number of milliseconds in one day.
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// bangladesh is always 6 hours ahead of utc. there is no summer clock change.
const BANGLADESH_OFFSET_MS = 6 * 60 * 60 * 1000;

// one ready-made clock writer for each style.
const TIME_FORMATS: Record<TimeFormat, Intl.DateTimeFormat> = {
  // "h12" shows 12 hours with AM or PM.
  "12": new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hourCycle: "h12" }),
  // "h23" shows 00:00 to 23:59, so midnight is never written as 24:00.
  "24": new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
};

// writes a short day in bangladesh, for example "Sun, 27 Dec".
const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  weekday: "short",
  day: "numeric",
  month: "short",
});

/**
 * writes a session start for people, in bangladesh time:
 * "Today, 7:00 PM", "Tomorrow, 19:00", or "Sun, 27 Dec, 7:00 PM".
 * a session in another year also shows the year.
 */
export function formatSessionTime(isoTime: string, now: Date = new Date(), format: TimeFormat = "12"): string {
  // turns the utc text from the api into a date.
  const start = new Date(isoTime);
  // writes the clock part in the chosen style.
  const time = TIME_FORMATS[format].format(start);

  // both days as bangladesh text like "2026-12-27".
  const startDay = todayInBangladesh(start);
  const today = todayInBangladesh(now);

  if (startDay === today) return `Today, ${time}`;
  // adding 24 hours always gives the next day, because the clock never changes in bangladesh.
  if (startDay === todayInBangladesh(new Date(now.getTime() + MS_PER_DAY))) return `Tomorrow, ${time}`;

  // the first 4 letters of the day text are the year.
  const year = startDay.slice(0, 4) === today.slice(0, 4) ? "" : ` ${startDay.slice(0, 4)}`;
  return `${DAY_FORMAT.format(start)}${year}, ${time}`;
}

/** writes a clock value like "19:15" in the chosen style, for the start time dropdown. */
export function formatClock(clock: string, format: TimeFormat): string {
  // the 24 hour style is already how the value is stored.
  if (format === "24") return clock;
  // splits "19:15" into 19 and "15".
  const [hourText, minute] = clock.split(":");
  const hour = Number(hourText);
  // hours 0 and 12 are both written as 12.
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? "AM" : "PM"}`;
}

/** splits a utc time into the bangladesh day ("2026-12-27") and clock ("19:00"), to fill the edit form. */
export function toBangladeshParts(isoTime: string): { date: string; time: string } {
  // moves the moment forward by 6 hours, so the utc text reads as bangladesh time.
  const shifted = new Date(new Date(isoTime).getTime() + BANGLADESH_OFFSET_MS).toISOString();
  return { date: shifted.slice(0, 10), time: shifted.slice(11, 16) };
}
