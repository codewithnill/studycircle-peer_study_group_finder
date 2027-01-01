// imports the function under test.
import { getUtcWeekRange } from './dashboard-week';

// unit tests for the week rule: sunday to saturday, in utc.
describe('getUtcWeekRange', () => {
  // the last second of saturday 26 december is still the old week.
  it('keeps late saturday in the same week', () => {
    const range = getUtcWeekRange(new Date('2026-12-26T23:59:59.000Z'));

    expect(range.start.toISOString()).toBe('2026-12-20T00:00:00.000Z');
    expect(range.end.toISOString()).toBe('2026-12-27T00:00:00.000Z');
  });

  // sunday 00:00 utc starts a new week, here across the change of the year.
  it('starts a new week at sunday midnight in utc', () => {
    const range = getUtcWeekRange(new Date('2026-12-27T00:00:00.000Z'));

    expect(range.start.toISOString()).toBe('2026-12-27T00:00:00.000Z');
    expect(range.end.toISOString()).toBe('2027-01-03T00:00:00.000Z');
  });
});
