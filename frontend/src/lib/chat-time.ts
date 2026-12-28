// small helpers for the dates and times of the chat. no other file is borrowed here.

// the chat shows bangladesh time, whatever the clock of the computer says.
const TIME_ZONE = "Asia/Dhaka";
// messages of one person stay in one group when they are at most 5 minutes apart.
const GROUP_GAP_MS = 5 * 60 * 1000;

// writes only the time, for example "9:14 pm". built once and reused, because building is slow.
const TIME_FORMAT = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true });
// writes a day as "2026-12-28". this form is easy to compare. "en-CA" is the language that writes it so.
const DAY_KEY_FORMAT = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
// writes a day for reading, for example "26 December 2026".
const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "long", year: "numeric" });

/** gives the time of a message, for example "9:14 pm". */
export function formatTime(iso: string): string {
  return TIME_FORMAT.format(new Date(iso));
}

/** gives the word for the day line: "Today", "Yesterday", or the full date. */
export function formatDay(iso: string): string {
  // the day of the message.
  const key = DAY_KEY_FORMAT.format(new Date(iso));
  // the moment right now.
  const now = Date.now();
  if (key === DAY_KEY_FORMAT.format(new Date(now))) return "Today";
  // one day back is 24 hours, given in milliseconds.
  if (key === DAY_KEY_FORMAT.format(new Date(now - 24 * 60 * 60 * 1000))) return "Yesterday";
  return DAY_FORMAT.format(new Date(iso));
}

/** tells whether two times fall on the same day. */
export function isSameDay(a: string, b: string): boolean {
  return DAY_KEY_FORMAT.format(new Date(a)) === DAY_KEY_FORMAT.format(new Date(b));
}

// the two facts of a message that decide the grouping.
type GroupingFacts = { author: { id: number }; created_at: string };

/** tells whether "next" belongs to the same group of bubbles as "previous". */
export function isSameGroup(previous: GroupingFacts, next: GroupingFacts): boolean {
  return (
    // the writer is the same person,
    previous.author.id === next.author.id &&
    // the day is the same,
    isSameDay(previous.created_at, next.created_at) &&
    // and not much time passed between the two.
    new Date(next.created_at).getTime() - new Date(previous.created_at).getTime() <= GROUP_GAP_MS
  );
}
