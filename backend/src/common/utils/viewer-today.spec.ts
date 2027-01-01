// borrows the helper under test.
import { resolveToday } from './viewer-today';

// these tests check which day counts as "today".
describe('resolveToday', () => {
  // 20:00 utc on 1 january. in bangladesh it is already 2 january.
  const now = new Date('2027-01-01T20:00:00.000Z');

  // without a sent day, the utc day is used.
  it('uses the utc day when nothing is sent', () => {
    expect(resolveToday(undefined, now)).toBe('2027-01-01');
  });

  // one day before or after is possible somewhere on earth.
  it('accepts a day at most one day away from the utc day', () => {
    expect(resolveToday('2026-12-31', now)).toBe('2026-12-31');
    expect(resolveToday('2027-01-02', now)).toBe('2027-01-02');
  });

  // safety: a far day cannot be used to bring old exams back.
  it('ignores a day further away', () => {
    expect(resolveToday('2026-12-01', now)).toBe('2027-01-01');
    expect(resolveToday('2027-01-03', now)).toBe('2027-01-01');
  });
});
