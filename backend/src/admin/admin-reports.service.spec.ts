// imports the error types the service is expected to throw.
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
// imports the types of the helpers, because fakes stand in for them.
import { PrismaService } from '../prisma/prisma.service';
import { ModerationService } from './moderation.service';
// imports the service under test.
import { AdminReportsService } from './admin-reports.service';

// "describe" groups the tests of the reports queue.
describe('AdminReportsService', () => {
  // the fake database. the same object also plays the transaction client.
  const prisma = {
    report: { count: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    adminAction: { create: jest.fn() },
    $transaction: jest.fn((work: (client: unknown) => unknown): unknown => work(prisma)),
  };
  // the fake moderation actions.
  const moderation = {
    removeGroupInTx: jest.fn(),
    suspendInTx: jest.fn(),
    removeContentInTx: jest.fn(),
    applyLiveEffects: jest.fn(),
  };
  // the service under test, built on the fakes.
  const service = new AdminReportsService(prisma as unknown as PrismaService, moderation as unknown as ModerationService);
  // one open report about person 8.
  const open = { targetType: 'user', targetId: 8n, status: 'open' };

  // runs before every test.
  beforeEach(() => {
    // forgets old calls.
    jest.clearAllMocks();
    // one open report, and two open reports about the same person.
    prisma.report.findUnique.mockResolvedValue(open);
    prisma.report.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);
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
});
