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
});
