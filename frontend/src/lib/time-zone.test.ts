// tests of how times and dates are written for people.
// jest.config.mjs sets the time zone to bangladesh time (utc+6) for every test.

// borrows the session time writers.
import { formatClock, formatSessionTime, toLocalParts, zoneName } from "@/lib/session-time";
// borrows the chat time writers.
import { formatDay, formatTime, isSameDay, isSameGroup } from "@/lib/chat-time";
// borrows the exam date helpers.
import { formatExamDate, getExamCountdown, todayLocal } from "@/lib/exam-date";

// a fixed "now": 1 january 2027, 12:00 in bangladesh.
const NOW = new Date("2027-01-01T06:00:00Z");

// if this fails, the other results in this file cannot be trusted.
it("runs in bangladesh time", () => {
  expect(new Date("2027-01-01T00:00:00Z").getHours()).toBe(6);
});

describe("session times", () => {
  it("writes today and tomorrow with the zone name", () => {
    expect(formatSessionTime("2027-01-01T13:00:00Z", NOW)).toBe("Today, 7:00 PM GMT+6");
    expect(formatSessionTime("2027-01-02T13:00:00Z", NOW, "24")).toBe("Tomorrow, 19:00 GMT+6");
  });

  // 19:00 utc on 1 january is already 2 january for the viewer.
  it("uses the day of the viewer, not the utc day", () => {
    expect(formatSessionTime("2027-01-01T19:00:00Z", NOW)).toBe("Tomorrow, 1:00 AM GMT+6");
  });

  it("writes the date of a later day, and the year only when it differs", () => {
    // some node versions put a comma after the day name and some do not, so the comma is optional here.
    expect(formatSessionTime("2027-01-10T13:00:00Z", NOW)).toMatch(/^Sun,? 10 Jan, 7:00 PM GMT\+6$/);
    expect(formatSessionTime("2028-01-10T13:00:00Z", NOW)).toMatch(/^Mon,? 10 Jan 2028, 7:00 PM GMT\+6$/);
  });

  it.each([
    ["00:05", "12:05 AM"],
    ["12:00", "12:00 PM"],
    ["19:15", "7:15 PM"],
  ])("writes %s on the 12 hour clock as %s", (clock, expected) => {
    expect(formatClock(clock, "12")).toBe(expected);
    expect(formatClock(clock, "24")).toBe(clock);
  });

  it("splits a utc time into the day and clock of the viewer", () => {
    expect(toLocalParts("2026-12-31T20:30:00Z")).toEqual({ date: "2027-01-01", time: "02:30" });
    expect(zoneName(NOW)).toBe("GMT+6");
  });
});

describe("chat times", () => {
  // "fake timers" make the clock of the computer stand still at "NOW".
  beforeEach(() => jest.useFakeTimers({ now: NOW }));
  afterEach(() => jest.useRealTimers());

  it("writes the time of a message", () => {
    expect(formatTime("2027-01-01T15:14:00Z")).toBe("9:14 pm GMT+6");
  });

  it("names today, yesterday and older days", () => {
    expect(formatDay("2026-12-31T19:00:00Z")).toBe("Today");
    expect(formatDay("2026-12-31T17:00:00Z")).toBe("Yesterday");
    expect(formatDay("2026-12-26T06:00:00Z")).toBe("26 December 2026");
  });

  it("compares days on the clock of the viewer", () => {
    expect(isSameDay("2026-12-31T19:00:00Z", "2027-01-01T06:00:00Z")).toBe(true);
    expect(isSameDay("2026-12-31T17:00:00Z", "2026-12-31T19:00:00Z")).toBe(false);
  });

  it("groups messages of one writer that are at most 5 minutes apart", () => {
    const first = { author: { id: 1 }, created_at: "2027-01-01T06:00:00Z" };
    expect(isSameGroup(first, { author: { id: 1 }, created_at: "2027-01-01T06:05:00Z" })).toBe(true);
    expect(isSameGroup(first, { author: { id: 1 }, created_at: "2027-01-01T06:06:00Z" })).toBe(false);
    expect(isSameGroup(first, { author: { id: 2 }, created_at: "2027-01-01T06:01:00Z" })).toBe(false);
  });
});

describe("exam dates", () => {
  it("gives today as the viewer sees it", () => {
    expect(todayLocal(new Date("2026-12-31T20:00:00Z"))).toBe("2027-01-01");
  });

  it.each([
    [null, "No exam date"],
    ["2026-12-31", "Exam date passed"],
    ["2027-01-01", "Today"],
    ["2027-01-02", "Tomorrow"],
    ["2027-01-13", "12 days left"],
  ])("counts down to %s", (examDate, words) => {
    expect(getExamCountdown(examDate, NOW)).toBe(words);
  });

  // a plain date must never move to the day before or after.
  it("writes an exam date without moving the day", () => {
    expect(formatExamDate("2026-12-30")).toBe("30 December 2026");
  });
});
