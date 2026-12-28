// imports the error types the service is expected to throw.
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
// imports the database service type, because a fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// imports the service under test.
import { ReviewsService } from './reviews.service';

// "describe" groups the tests of the review rules.
describe('ReviewsService', () => {
  // the fake database. the same object also plays the transaction client.
  const prisma = {
    studySession: { findFirst: jest.fn() },
    groupMember: { findFirst: jest.fn() },
    sessionAttendance: { findUnique: jest.fn() },
    review: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      aggregate: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn((work: (client: unknown) => unknown): unknown => work(prisma)),
  };
  // the service under test.
  const service = new ReviewsService(prisma as unknown as PrismaService);
  // a completed session on 10 december. person 1 leads and planned it.
  const session = {
    groupId: 3,
    createdBy: 1,
    status: 'completed',
    scheduledAt: new Date('2026-12-10T10:00:00Z'),
    group: { leaderId: 1, status: 'active' },
  };
  // the body of one review.
  const dto = { rating: 4 };

  // runs before every test.
  beforeEach(() => {
    // forgets old calls.
    jest.clearAllMocks();
    prisma.studySession.findFirst.mockResolvedValue(session);
    // a member who joined before the session.
    prisma.groupMember.findFirst.mockResolvedValue({ joinedAt: new Date('2026-12-01T00:00:00Z') });
    prisma.sessionAttendance.findUnique.mockResolvedValue(null);
    prisma.review.findUnique.mockResolvedValue(null);
    prisma.review.create.mockResolvedValue({ id: 1 });
  });

  it('saves a review of a member with no attendance mark', async () => {
    await expect(service.create(7, 2, dto)).resolves.toEqual({ id: 1 });
  });

  it('gives 404 to a stranger and for a hidden session', async () => {
    prisma.groupMember.findFirst.mockResolvedValue(null);
    await expect(service.create(7, 2, dto)).rejects.toThrow(NotFoundException);
    prisma.studySession.findFirst.mockResolvedValue(null);
    await expect(service.list(7, 2)).rejects.toThrow(NotFoundException);
  });

  it('refuses the leader, a late joiner, and an absent member', async () => {
    await expect(service.create(7, 1, dto)).rejects.toThrow(ForbiddenException);
    prisma.groupMember.findFirst.mockResolvedValue({ joinedAt: new Date('2026-12-11T00:00:00Z') });
    await expect(service.create(7, 2, dto)).rejects.toThrow(ForbiddenException);
    prisma.groupMember.findFirst.mockResolvedValue({ joinedAt: new Date('2026-12-01T00:00:00Z') });
    prisma.sessionAttendance.findUnique.mockResolvedValue({ attended: false });
    await expect(service.create(7, 2, dto)).rejects.toThrow(ForbiddenException);
    expect(prisma.review.create).not.toHaveBeenCalled();
  });

  it('refuses a session that is not completed, an archived group, and a second review', async () => {
    prisma.studySession.findFirst.mockResolvedValue({ ...session, status: 'scheduled' });
    await expect(service.create(7, 2, dto)).rejects.toThrow(ConflictException);
    prisma.studySession.findFirst.mockResolvedValue({ ...session, group: { leaderId: 1, status: 'archived' } });
    await expect(service.create(7, 2, dto)).rejects.toThrow(ConflictException);
    prisma.studySession.findFirst.mockResolvedValue(session);
    prisma.review.findUnique.mockResolvedValue({ id: 5 });
    await expect(service.create(7, 2, dto)).rejects.toThrow(ConflictException);
  });

  it('edits only the own review, and needs something to change', async () => {
    await expect(service.update(9, 2, {})).rejects.toThrow(BadRequestException);
    prisma.review.findFirst.mockResolvedValue(null);
    await expect(service.update(9, 2, dto)).rejects.toThrow(NotFoundException);
    prisma.review.findFirst.mockResolvedValue({ sessionId: 7 });
    await service.update(9, 2, dto);
    expect(prisma.review.update).toHaveBeenCalled();
  });

  it('gives the leader the average and comments without any writer', async () => {
    prisma.review.aggregate.mockResolvedValue({ _avg: { rating: 4.25 }, _count: 4 });
    prisma.review.findMany.mockResolvedValue([{ rating: 5, comment: 'good' }]);
    await expect(service.list(7, 1)).resolves.toEqual({
      sessionId: 7,
      averageRating: 4.3,
      reviewCount: 4,
      reviews: [{ rating: 5, comment: 'good' }],
    });
    // safety: the query itself asks for nothing that names the writer.
    expect(prisma.review.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ select: { rating: true, comment: true } }),
    );
  });

  it('gives a member only their own review', async () => {
    await expect(service.list(7, 2)).resolves.toEqual({ sessionId: 7, myReview: null });
    expect(prisma.review.findMany).not.toHaveBeenCalled();
  });
});
