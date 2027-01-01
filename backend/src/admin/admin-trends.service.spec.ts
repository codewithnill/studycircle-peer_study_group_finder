// imports the service under test.
import { AdminTrendsService } from './admin-trends.service';
// imports the database service type, so the fake can stand in for it.
import type { PrismaService } from '../prisma/prisma.service';

// builds a fake database. jest.fn() makes a fake function that remembers how it was called.
function fakePrisma() {
  return {
    user: { findMany: jest.fn().mockResolvedValue([]) },
    group: { findMany: jest.fn().mockResolvedValue([]), groupBy: jest.fn().mockResolvedValue([]) },
    joinRequest: { findMany: jest.fn().mockResolvedValue([]) },
    studySession: { findMany: jest.fn().mockResolvedValue([]) },
    subject: { findMany: jest.fn().mockResolvedValue([]) },
  };
}

// unit tests for the graph numbers. no real database is used.
describe('AdminTrendsService', () => {
  const now = new Date('2026-12-28T06:00:00.000Z');
  let prisma: ReturnType<typeof fakePrisma>;
  let service: AdminTrendsService;

  // a fresh fake and service for every test.
  beforeEach(() => {
    prisma = fakePrisma();
    service = new AdminTrendsService(prisma as unknown as PrismaService);
  });

  // each row must land in its own month, and the totals must match the points.
  it('puts rows into the right month and adds them up', async () => {
    prisma.user.findMany.mockResolvedValue([
      // 19:00 utc on 30 november is still november, although it is december in bangladesh.
      { createdAt: new Date('2026-11-30T19:00:00.000Z') },
      { createdAt: new Date('2026-11-15T00:00:00.000Z') },
    ]);
    prisma.joinRequest.findMany.mockResolvedValue([
      { createdAt: new Date('2026-12-02T00:00:00.000Z'), status: 'approved' },
      { createdAt: new Date('2026-12-03T00:00:00.000Z'), status: 'cancelled' },
    ]);
    prisma.studySession.findMany.mockResolvedValue([
      { scheduledAt: new Date('2026-12-04T12:00:00.000Z'), status: 'completed' },
      { scheduledAt: new Date('2026-12-05T12:00:00.000Z'), status: 'cancelled' },
    ]);

    const result = await service.getTrends('12m', now);
    const [november, december] = result.points.slice(-2);

    expect(november.newUsers).toBe(2);
    expect(december.newUsers).toBe(0);
    expect(december.joinRequests).toEqual({ pending: 0, approved: 1, rejected: 0, cancelled: 1 });
    expect(december.sessions).toEqual({ completed: 1, cancelled: 1 });
    expect(result.totals).toEqual({ newUsers: 2, newGroups: 0, joinRequests: 2, completedSessions: 1 });
  });

  // missing statuses show as zero, and each top subject gets its name.
  it('fills the status counts and names the top subjects', async () => {
    prisma.group.groupBy
      .mockResolvedValueOnce([{ status: 'active', _count: { _all: 3 } }])
      .mockResolvedValueOnce([{ subjectId: 7, _count: { subjectId: 3 } }]);
    prisma.subject.findMany.mockResolvedValue([{ id: 7, name: 'Algorithms' }]);

    const result = await service.getTrends('1m', now);

    expect(result.groupStatus).toEqual({ active: 3, closed: 0, archived: 0, removed: 0 });
    expect(result.topSubjects).toEqual([{ id: 7, name: 'Algorithms', groups: 3 }]);
  });

  // safety: only dates and statuses are read for the graphs, and deleted users stay out.
  it('asks for no personal fields', async () => {
    await service.getTrends('3m', now);
    const call = prisma.user.findMany.mock.calls[0][0];
    expect(call.select).toEqual({ createdAt: true });
    expect(call.where.deletedAt).toBeNull();
  });
});
