// imports the database service type, because a fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// imports the service under test.
import { AdminActivityService } from './admin-activity.service';

// "describe" groups the tests of the activity log.
describe('AdminActivityService', () => {
  // the fake database: no rows.
  const prisma = { adminAction: { count: jest.fn().mockResolvedValue(0), findMany: jest.fn().mockResolvedValue([]) } };

  it('filters by action and target type, newest first', async () => {
    const service = new AdminActivityService(prisma as unknown as PrismaService);
    await service.listActions({ action: 'suspended_user', targetType: 'user', page: 2, limit: 5 });
    // page 2 with 5 per page skips the first 5 rows.
    expect(prisma.adminAction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { action: 'suspended_user', targetType: 'user' },
        orderBy: { id: 'desc' },
        skip: 5,
        take: 5,
      }),
    );
  });

  it('adds the name of the target to each row', async () => {
    // a fake database with one action on user 12.
    const fake = {
      adminAction: {
        count: jest.fn().mockResolvedValue(1),
        findMany: jest.fn().mockResolvedValue([{ id: 1, targetType: 'user', targetId: 12n }]),
      },
      user: { findMany: jest.fn().mockResolvedValue([{ id: 12, name: 'Tanvir Ahmed' }]) },
    };
    const service = new AdminActivityService(fake as unknown as PrismaService);

    const result = await service.listActions({});

    expect(result.items).toEqual([{ id: 1, targetType: 'user', targetId: 12n, targetName: 'Tanvir Ahmed' }]);
  });
});
