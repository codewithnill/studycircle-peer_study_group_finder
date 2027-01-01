// borrows the helper that gives the day of a moment in the viewer's own time zone.
import { todayLocal } from "@/lib/exam-date";

// the two clock styles: "12" writes 7:00 PM, and "24" writes 19:00.
export type TimeFormat = "12" | "24";

// one ready-made clock writer for each style. no "timeZone" is set, so the viewer's own zone is used.
const TIME_FORMATS: Record<TimeFormat, Intl.DateTimeFormat> = {
  // "h12" shows 12 hours with AM or PM.
  "12": new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hourCycle: "h12" }),
  // "h23" shows 00:00 to 23:59, so midnight is never written as 24:00.
  "24": new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
};

// writes a short day, for example "Sun, 27 Dec".
const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });

// used only to read the short name of the viewer's time zone.
const ZONE_FORMAT = new Intl.DateTimeFormat("en-GB", { timeZoneName: "short" });

/**
 * gives the name of the viewer's time zone at one moment, for example "GMT+6".
 * the moment matters, because some countries move their clocks in summer.
 */
export function zoneName(moment: Date): string {
  // "formatToParts" splits the written date into pieces. the zone piece is picked out.
  return ZONE_FORMAT.formatToParts(moment).find((part) => part.type === "timeZoneName")?.value ?? "";
}

/**
 * writes a session start for people, in their own time zone, with the zone name:
 * "Today, 7:00 PM GMT+6", "Tomorrow, 19:00 GMT+6", or "Sun, 27 Dec, 7:00 PM GMT+6".
 * a session in another year also shows the year.
 */
export function formatSessionTime(isoTime: string, now: Date = new Date(), format: TimeFormat = "12"): string {
  // turns the utc text from the api into a date.
  const start = new Date(isoTime);
  // writes the clock part in the chosen style, followed by the zone name.
  const time = `${TIME_FORMATS[format].format(start)} ${zoneName(start)}`;

  // both days as text like "2026-12-27".
  const startDay = todayLocal(start);
  const today = todayLocal(now);

  if (startDay === today) return `Today, ${time}`;
  // "setDate" moves one day on the calendar. it stays right when the clocks change.
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (startDay === todayLocal(tomorrow)) return `Tomorrow, ${time}`;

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

/** splits a utc time into the viewer's own day ("2026-12-27") and clock ("19:00"), to fill the edit form. */
export function toLocalParts(isoTime: string): { date: string; time: string } {
  const moment = new Date(isoTime);
  // "getHours" and "getMinutes" read the clock in the time zone of the computer.
  const hour = String(moment.getHours()).padStart(2, "0");
  const minute = String(moment.getMinutes()).padStart(2, "0");
  return { date: todayLocal(moment), time: `${hour}:${minute}` };
}
