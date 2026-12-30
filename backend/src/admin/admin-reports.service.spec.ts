// imports the error types the service is expected to throw.
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
// imports the types of the helpers, because fakes stand in for them.
import { PrismaService } from '../prisma/prisma.service';
import { ModerationService } from './moderation.service';
import { NotificationsService } from '../notifications/notifications.service';
// imports the service under test.
import { AdminReportsService } from './admin-reports.service';

// "describe" groups the tests of the reports queue.
describe('AdminReportsService', () => {
  // the fake database. the same object also plays the transaction client.
  const prisma = {
    report: { count: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    adminAction: { create: jest.fn() },
    group: { findUnique: jest.fn() },
    message: { findUnique: jest.fn() },
    $transaction: jest.fn((work: (client: unknown) => unknown): unknown => work(prisma)),
  };
  // the fake moderation actions.
  const moderation = {
    removeGroupInTx: jest.fn(),
    suspendInTx: jest.fn(),
    removeContentInTx: jest.fn(),
    applyLiveEffects: jest.fn(),
  };
  // the fake notification service. it shows what would be saved.
  const notifications = { createMany: jest.fn() };
  // the service under test, built on the fakes.
  const service = new AdminReportsService(
    prisma as unknown as PrismaService,
    moderation as unknown as ModerationService,
    notifications as unknown as NotificationsService,
  );
  // the reporters of the two reports.
  let reporters: Array<{ id: number; reportedBy: number }>;
  // one open report about person 8.
  const open = { targetType: 'user', targetId: 8n, status: 'open' };

  // runs before every test.
  beforeEach(() => {
    // forgets old calls.
    jest.clearAllMocks();
    // one open report, and two open reports about the same person.
    prisma.report.findUnique.mockResolvedValue(open);
    reporters = [
      { id: 1, reportedBy: 3 },
      { id: 2, reportedBy: 4 },
    ];
    // two different reads use "findMany". only the read of the reporters filters by a list of ids.
    prisma.report.findMany.mockImplementation((args: { where: { id?: unknown } }) =>
      Promise.resolve(args.where.id ? reporters : [{ id: 1 }, { id: 2 }]),
    );
    prisma.report.count.mockResolvedValue(2);
  });

  it('lists reports of every status when the status is "all"', async () => {
    await service.listReports({ status: 'all' });
    // an undefined status means prisma does not filter by it.
    expect(prisma.report.count).toHaveBeenCalledWith({
      where: { status: undefined, targetType: undefined, reason: undefined },
    });
  });

  it('lists open reports, oldest first, when no status is given', async () => {
    await service.listReports({});
    expect(prisma.report.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'open', targetType: undefined, reason: undefined },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
    );
  });

  it('lists the newest reports first when asked', async () => {
    await service.listReports({ sort: 'newest' });
    // both keys turn around, so reports made at the same moment keep a fixed order.
    expect(prisma.report.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
    );
  });

  it('suspends the reported person and closes both reports with one log row each', async () => {
    const result = await service.resolve(1, 1, { action: 'suspend_user', note: 'spam' });
    expect(moderation.suspendInTx).toHaveBeenCalledWith(prisma, 1, 8, 'spam');
    expect(result.closedReportIds).toEqual([1, 2]);
    expect(prisma.adminAction.create).toHaveBeenCalledTimes(2);
    expect(moderation.applyLiveEffects).toHaveBeenCalledWith({ disconnectUserId: 8 });
  });

  it('refuses a group or content action on a reported person', async () => {
    await expect(service.resolve(1, 1, { action: 'remove_group', note: 'x' })).rejects.toThrow(BadRequestException);
    await expect(service.resolve(1, 1, { action: 'remove_content', note: 'x' })).rejects.toThrow(BadRequestException);
    expect(prisma.report.updateMany).not.toHaveBeenCalled();
  });

  it('refuses a closed or missing report', async () => {
    prisma.report.findUnique.mockResolvedValue({ ...open, status: 'dismissed' });
    await expect(service.dismiss(1, 1, { note: 'x' })).rejects.toThrow(ConflictException);
    prisma.report.findUnique.mockResolvedValue(null);
    await expect(service.getReport(1)).rejects.toThrow(NotFoundException);
  });

  it('dismisses with the note and writes a log row', async () => {
    await service.dismiss(1, 1, { note: 'fine' });
    expect(prisma.report.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'dismissed', resolutionNote: 'fine' }) }),
    );
    expect(prisma.adminAction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'dismissed_report' }),
    });
  });

  it('tells every reporter after a resolve, without the admin note', async () => {
    await service.resolve(1, 1, { action: 'none', note: 'secret note' });
    const saved = notifications.createMany.mock.calls[0][0];
    expect(saved).toHaveLength(2);
    expect(saved[0]).toEqual({
      userId: 3,
      type: 'report_reviewed',
      payload: {
        group_id: null,
        group_title: null,
        message: 'Thanks for your report about a user. Our team reviewed it and handled it.',
        related_id: 1,
      },
    });
    // safety: the note must never reach a student.
    expect(JSON.stringify(saved)).not.toContain('secret note');
    // the notice is saved with the transaction client.
    expect(notifications.createMany.mock.calls[0][1]).toBe(prisma);
  });

  it('writes the dismissed sentence with the group of a reported message', async () => {
    prisma.report.findUnique.mockResolvedValue({ ...open, targetType: 'message' });
    prisma.message.findUnique.mockResolvedValue({ group: { id: 5, title: 'DBMS Final' } });
    reporters = [{ id: 1, reportedBy: 3 }];
    await service.dismiss(1, 1, { note: 'secret note' });
    expect(notifications.createMany.mock.calls[0][0][0].payload).toEqual({
      group_id: 5,
      group_title: 'DBMS Final',
      message: 'Thanks for your report about a message in DBMS Final. Our team reviewed it and found that no rule was broken.',
      related_id: 1,
    });
  });

  it('asks only for active reporters, and tells nobody when there is none', async () => {
    reporters = [];
    await service.dismiss(1, 1, { note: 'x' });
    expect(prisma.report.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: [1] }, reporter: { status: 'active', deletedAt: null } } }),
    );
    expect(notifications.createMany).not.toHaveBeenCalled();
  });
});
