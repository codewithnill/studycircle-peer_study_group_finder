// imports the service under test.
import { AdminService } from './admin.service';
// imports the database service type, so the fake can stand in for it.
import type { PrismaService } from '../prisma/prisma.service';

// builds a fake database. jest.fn() makes a fake function that remembers how it was called.
function fakePrisma() {
  return {
    user: { count: jest.fn().mockResolvedValue(0), findMany: jest.fn().mockResolvedValue([]) },
    group: { count: jest.fn().mockResolvedValue(0), findMany: jest.fn().mockResolvedValue([]) },
    studySession: { count: jest.fn().mockResolvedValue(0) },
    report: { count: jest.fn().mockResolvedValue(0) },
  };
}

// unit tests for the admin service. no real database is used.
describe('AdminService', () => {
  let prisma: ReturnType<typeof fakePrisma>;
  let service: AdminService;

  // a fresh fake and service for every test.
  beforeEach(() => {
    prisma = fakePrisma();
    service = new AdminService(prisma as unknown as PrismaService);
  });

  // checks the rules behind each dashboard number.
  it('counts the dashboard numbers with the right filters', async () => {
    prisma.user.count.mockResolvedValue(5);
    prisma.group.count.mockResolvedValue(3);
    prisma.studySession.count.mockResolvedValue(2);
    prisma.report.count.mockResolvedValue(1);

    const result = await service.getDashboard(new Date('2026-12-23T10:00:00.000Z'));

    expect(result).toEqual({ totalUsers: 5, activeGroups: 3, sessionsThisWeek: 2, openReports: 1 });
    expect(prisma.user.count).toHaveBeenCalledWith({ where: { role: 'student', deletedAt: null } });
    expect(prisma.group.count).toHaveBeenCalledWith({ where: { status: 'active', deletedAt: null } });
    expect(prisma.studySession.count).toHaveBeenCalledWith({
      where: {
        status: { in: ['scheduled', 'completed'] },
        scheduledAt: {
          gte: new Date('2026-12-19T18:00:00.000Z'),
          lt: new Date('2026-12-26T18:00:00.000Z'),
        },
        group: { deletedAt: null, status: { not: 'removed' } },
      },
    });
    expect(prisma.report.count).toHaveBeenCalledWith({ where: { status: 'open' } });
  });

  // safety: deleted users stay hidden, and the password hash is never asked for.
  it('lists users without deleted accounts or secret fields', async () => {
    await service.listUsers({ q: 'ani' });

    const call = prisma.user.findMany.mock.calls[0][0];
    expect(call.where.deletedAt).toBeNull();
    expect(call.where.OR).toHaveLength(2);
    expect(call.select.passwordHash).toBeUndefined();
    expect(call.skip).toBe(0);
    expect(call.take).toBe(10);
  });

  // the exam date becomes a plain day and the member count gets a clear name.
  it('shapes a group row', async () => {
    prisma.group.count.mockResolvedValue(1);
    prisma.group.findMany.mockResolvedValue([
      { id: 1, examDate: new Date('2027-01-15T00:00:00.000Z'), _count: { members: 4 } },
    ]);

    const result = await service.listGroups({ subjectId: 2 });

    expect(result.items).toEqual([{ id: 1, examDate: '2027-01-15', memberCount: 4 }]);
    expect(prisma.group.findMany.mock.calls[0][0].where).toEqual({
      deletedAt: null,
      status: undefined,
      subjectId: 2,
    });
  });

  it('searches the title, the topic and the leader name', async () => {
    prisma.group.count.mockResolvedValue(0);
    prisma.group.findMany.mockResolvedValue([]);

    await service.listGroups({ q: 'graph', status: 'active' });

    // one match is enough, and the status filter still applies.
    const contains = { contains: 'graph', mode: 'insensitive' };
    expect(prisma.group.count).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        status: 'active',
        OR: [{ title: contains }, { topic: contains }, { leader: { name: contains } }],
      },
    });
  });

  it('keeps only flagged groups when flagged is "true"', async () => {
    prisma.group.count.mockResolvedValue(0);
    prisma.group.findMany.mockResolvedValue([]);

    await service.listGroups({ flagged: 'true' });

    // the word from the address becomes a real true in the database query.
    expect(prisma.group.count).toHaveBeenCalledWith({
      where: { deletedAt: null, status: undefined, subjectId: undefined, isFlagged: true },
    });
  });
});
