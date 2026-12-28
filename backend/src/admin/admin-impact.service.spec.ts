// imports the error type the service is expected to throw.
import { NotFoundException } from '@nestjs/common';
// imports the database service type, because a fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// imports the service under test.
import { AdminImpactService } from './admin-impact.service';

// "describe" groups the tests of the impact numbers.
describe('AdminImpactService', () => {
  // the fake database.
  const prisma = {
    joinRequest: { groupBy: jest.fn(), count: jest.fn() },
    studySession: { groupBy: jest.fn() },
    group: { count: jest.fn(), findFirst: jest.fn() },
    review: { aggregate: jest.fn() },
  };
  // the service under test.
  const service = new AdminImpactService(prisma as unknown as PrismaService);

  // runs before every test.
  beforeEach(() => {
    // forgets old calls and old answers.
    jest.resetAllMocks();
    prisma.review.aggregate.mockResolvedValue({ _avg: { rating: null }, _count: 0 });
  });

  it('works out the three numbers', async () => {
    // first the request times, then the approval times.
    prisma.joinRequest.groupBy
      .mockResolvedValueOnce([{ userId: 2, _min: { createdAt: new Date('2026-12-01T00:00:00Z') } }])
      .mockResolvedValueOnce([{ userId: 2, _min: { reviewedAt: new Date('2026-12-01T03:00:00Z') } }]);
    // two answered, then one waiting.
    prisma.joinRequest.count.mockResolvedValueOnce(2).mockResolvedValueOnce(1);
    // one group met twice, and one met once, out of four groups.
    prisma.studySession.groupBy.mockResolvedValue([{ _count: 2 }, { _count: 1 }]);
    prisma.group.count.mockResolvedValue(4);

    await expect(service.getImpact()).resolves.toEqual({
      firstJoin: { averageHours: 3, studentsCounted: 1 },
      replyRate: { percent: 66.7, replied: 2, total: 3 },
      repeatGroups: { count: 1, totalGroups: 4, percent: 25 },
      reviews: { averageRating: null, reviewCount: 0 },
    });
  });

  it('gives null, not zero, when there is no data', async () => {
    prisma.joinRequest.groupBy.mockResolvedValue([]);
    prisma.joinRequest.count.mockResolvedValue(0);
    prisma.studySession.groupBy.mockResolvedValue([]);
    prisma.group.count.mockResolvedValue(0);

    const result = await service.getImpact();

    expect(result.firstJoin.averageHours).toBeNull();
    expect(result.replyRate.percent).toBeNull();
    expect(result.repeatGroups.percent).toBeNull();
  });

  it('gives 404 for the reviews of a missing group', async () => {
    prisma.group.findFirst.mockResolvedValue(null);
    await expect(service.getGroupReviews(9)).rejects.toThrow(NotFoundException);
  });
});
