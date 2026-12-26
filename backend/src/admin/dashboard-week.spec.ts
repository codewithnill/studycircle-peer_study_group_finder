// imports the function under test.
import { getDhakaWeekRange } from './dashboard-week';

// unit tests for the week rule: sunday to saturday, in bangladesh time.
describe('getDhakaWeekRange', () => {
  // 17:59 utc on saturday 26 december is 23:59 in dhaka, so it is still the old week.
  it('keeps late saturday in the same week', () => {
    const range = getDhakaWeekRange(new Date('2026-12-26T17:59:59.000Z'));

    expect(range.start.toISOString()).toBe('2026-12-19T18:00:00.000Z');
    expect(range.end.toISOString()).toBe('2026-12-26T18:00:00.000Z');
  });

  // 18:00 utc on saturday is already sunday 00:00 in dhaka, so a new week starts.
  it('starts a new week at sunday midnight in dhaka', () => {
    const range = getDhakaWeekRange(new Date('2026-12-26T18:00:00.000Z'));

    expect(range.start.toISOString()).toBe('2026-12-26T18:00:00.000Z');
    expect(range.end.toISOString()).toBe('2027-01-02T18:00:00.000Z');
  });
});
