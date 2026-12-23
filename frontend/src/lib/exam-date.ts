// small date helpers for the exam date. no import is needed, because the browser's own date tools are enough.

// the time zone of the students. "today" is decided by this zone, not by the clock setting of the computer.
const BANGLADESH_TIME_ZONE = "Asia/Dhaka";

// the number of milliseconds in one day.
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * gives today's date in bangladesh as text like "2026-12-22".
 */
export function todayInBangladesh(now: Date): string {
  // the "en-CA" format writes a date as year-month-day, which is the same shape the api uses.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BANGLADESH_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * turns "2026-12-30" into a number of milliseconds at midnight utc.
 * both dates are read the same way, so the difference is always a whole number of days.
 */
function toUtcMidnight(dateOnly: string): number {
  // splits the text at "-" and turns the three parts into numbers.
  const [year, month, day] = dateOnly.split("-").map(Number);
  // the month starts at 0 in javascript, so 1 is taken away.
  return Date.UTC(year, month - 1, day);
}

/**
 * gives the short words about the time left, for example "12 days left".
 * "now" can be passed in by a test. normal code leaves it out.
 */
export function getExamCountdown(examDate: string | null, now: Date = new Date()): string {
  // a group may have no exam date at all.
  if (examDate === null) return "No exam date";

  // the whole days from today (in bangladesh) to the exam day.
  const days = Math.round((toUtcMidnight(examDate) - toUtcMidnight(todayInBangladesh(now))) / MS_PER_DAY);

  // a negative number means the exam day is already over.
  if (days < 0) return "Exam date passed";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `${days} days left`;
}

/**
 * writes a date for people, for example "30 December 2026".
 */
export function formatExamDate(examDate: string): string {
  // the date was built at midnight utc, so it is also written in utc. this stops the day from shifting.
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(toUtcMidnight(examDate));
}
