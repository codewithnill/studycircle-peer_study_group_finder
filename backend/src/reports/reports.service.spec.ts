// imports the error types the service is expected to throw.
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
// imports the fixed words from the schema.
import { ReportTargetType } from '../generated/prisma/client';
// imports the database service type, because a fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// imports the service under test.
import { ReportsService } from './reports.service';

// "describe" groups the tests of the report rules.
describe('ReportsService', () => {
  // the fake transaction client. "jest.fn()" is a pretend function that remembers its calls.
  const tx = {
    user: { findFirst: jest.fn() },
    group: { findFirst: jest.fn() },
    message: { findFirst: jest.fn() },
    groupPost: { findFirst: jest.fn() },
    groupFile: { findFirst: jest.fn() },
    report: { findFirst: jest.fn(), create: jest.fn() },
  };
  // the fake database runs the work at once with the fake client.
  const prisma = { $transaction: jest.fn((work: (client: typeof tx) => unknown) => work(tx)) };
  // the service under test, built on the fake.
  const service = new ReportsService(prisma as unknown as PrismaService);
  // one normal report about a group.
  const dto = { targetType: ReportTargetType.group, targetId: '4', reason: 'spam' as const };

  // runs before every test.
  beforeEach(() => {
    // forgets old calls.
    jest.clearAllMocks();
    // the group exists and person 2 leads it.
    tx.group.findFirst.mockResolvedValue({ leaderId: 2 });
    // there is no open report yet.
    tx.report.findFirst.mockResolvedValue(null);
    // saving works.
    tx.report.create.mockResolvedValue({ id: 1 });
  });

  it('saves the report with the logged-in person as reporter', async () => {
    await expect(service.create(9, dto)).resolves.toEqual({ id: 1 });
    // "4n" is the number 4 as a big number.
    expect(tx.report.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { reportedBy: 9, targetType: 'group', targetId: 4n, reason: 'spam', details: null } }),
    );
  });

  it('gives 404 when the person may not see the thing', async () => {
    tx.group.findFirst.mockResolvedValue(null);
    await expect(service.create(9, dto)).rejects.toThrow(NotFoundException);
  });

  it('gives 404 for an id too large for its column, without asking the database', async () => {
    await expect(service.create(9, { ...dto, targetId: '3000000000' })).rejects.toThrow(NotFoundException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('refuses a report about something of the reporter', async () => {
    // person 2 leads the group, so person 2 cannot report it.
    await expect(service.create(2, dto)).rejects.toThrow(BadRequestException);
  });

  it('refuses a second open report about the same thing', async () => {
    tx.report.findFirst.mockResolvedValue({ id: 7 });
    await expect(service.create(9, dto)).rejects.toThrow(ConflictException);
    expect(tx.report.create).not.toHaveBeenCalled();
  });

  // "it.each" runs the same test once for each row.
  it.each([
    [ReportTargetType.user, tx.user, { id: 2 }],
    [ReportTargetType.message, tx.message, { userId: 2 }],
    [ReportTargetType.post, tx.groupPost, { authorId: 2 }],
    [ReportTargetType.file, tx.groupFile, { uploadedBy: 2 }],
  ])('finds the owner of a %s', async (targetType, table, row) => {
    // the thing belongs to person 2, who tries to report it.
    table.findFirst.mockResolvedValue(row);
    await expect(service.create(2, { ...dto, targetType })).rejects.toThrow(BadRequestException);
  });
});
