// imports the function under test.
import { getBucketPlan } from './dashboard-range';

// tests for cutting a range into points.
describe('getBucketPlan', () => {
  // 20:00 utc on 27 december. it is already 28 december in bangladesh, but the server counts utc.
  const now = new Date('2026-12-27T20:00:00.000Z');

  // one month gives single days that end with today in utc.
  it('gives 30 days for one month', () => {
    const plan = getBucketPlan('1m', now);
    expect(plan.size).toBe('day');
    expect(plan.buckets).toHaveLength(30);
    expect(plan.buckets[29].start).toBe('2026-12-27');
    // each day starts at utc midnight.
    expect(plan.buckets[29].from.toISOString()).toBe('2026-12-27T00:00:00.000Z');
  });

  // three months give weeks with no gap between them.
  it('gives 13 weeks for three months', () => {
    const { size, buckets } = getBucketPlan('3m', now);
    expect(size).toBe('week');
    expect(buckets).toHaveLength(13);
    expect(buckets[0].to).toEqual(buckets[1].from);
  });

  // twelve months go back into the earlier year.
  it('gives 12 calendar months for a year', () => {
    const { size, buckets } = getBucketPlan('12m', now);
    expect(size).toBe('month');
    expect(buckets).toHaveLength(12);
    expect(buckets[0].start).toBe('2026-01-01');
    expect(buckets[11].start).toBe('2026-12-01');
    expect(getBucketPlan('12m', new Date('2027-02-10T00:00:00.000Z')).buckets[0].start).toBe('2026-03-01');
  });
});
