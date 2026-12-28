// imports: "Injectable" marks a class for nestjs. the others are the 400, 403, 404, and 409 errors.
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
// imports the fixed words from the schema and the type of the client inside a transaction.
import { GroupMemberStatus, GroupStatus, Prisma, SessionStatus } from '../generated/prisma/client';
// imports the helper that runs database work in one safe transaction.
import { runSerializable } from '../common/database/run-serializable';
// imports the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the sentence for a missing session.
import { SESSION_NOT_FOUND_MESSAGE } from '../sessions/sessions.constants';
// imports the input shapes, the average helper, and the sentences.
import { CreateReviewDto, UpdateReviewDto } from './dto/review.dto';
import { ratingSummary } from './rating-summary';
import {
  REVIEW_ABSENT_MESSAGE,
  REVIEW_ARCHIVED_MESSAGE,
  REVIEW_DUPLICATE_MESSAGE,
  REVIEW_EMPTY_EDIT_MESSAGE,
  REVIEW_JOINED_LATE_MESSAGE,
  REVIEW_NOT_COMPLETED_MESSAGE,
  REVIEW_NOT_FOUND_MESSAGE,
  REVIEW_OWN_SESSION_MESSAGE,
} from './reviews.constants';

// the fields the writer gets back about their own review.
const OWN_REVIEW_SELECT = {
  id: true,
  rating: true,
  comment: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ReviewSelect;

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// reviews of completed sessions. this solves a real problem: a leader learns which study meetings helped.
export class ReviewsService {
  // the constructor receives the database connection.
  constructor(private readonly prisma: PrismaService) {}

  // saves one review after checking every rule.
  async create(sessionId: number, userId: number, dto: CreateReviewDto) {
    return runSerializable(this.prisma, async (tx) => {
      const { session, membership } = await this.findAccess(tx, sessionId, userId, SESSION_NOT_FOUND_MESSAGE);
      this.assertNotArchived(session.group.status);
      if (session.status !== SessionStatus.completed) {
        throw new ConflictException(REVIEW_NOT_COMPLETED_MESSAGE);
      }
      // nobody reviews a session that they lead now or that they planned.
      if (session.group.leaderId === userId || session.createdBy === userId) {
        throw new ForbiddenException(REVIEW_OWN_SESSION_MESSAGE);
      }
      // a person who joined later was not there.
      if (membership.joinedAt > session.scheduledAt) {
        throw new ForbiddenException(REVIEW_JOINED_LATE_MESSAGE);
      }
      // only a clear "absent" mark blocks. no mark at all is fine, because marking is optional.
      const mark = await tx.sessionAttendance.findUnique({
        where: { sessionId_userId: { sessionId, userId } },
        select: { attended: true },
      });
      if (mark?.attended === false) {
        throw new ForbiddenException(REVIEW_ABSENT_MESSAGE);
      }
      // one review per person per session. the database has the same unique rule.
      const existing = await tx.review.findUnique({
        where: { sessionId_userId: { sessionId, userId } },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException(REVIEW_DUPLICATE_MESSAGE);
      }
      // safety: the writer comes from the login cookie, never from the body.
      return tx.review.create({
        data: { sessionId, userId, rating: dto.rating, comment: dto.comment ?? null },
        select: OWN_REVIEW_SELECT,
      });
    });
  }

  // changes the writer's own review.
  async update(reviewId: number, userId: number, dto: UpdateReviewDto) {
    if (dto.rating === undefined && dto.comment === undefined) {
      throw new BadRequestException(REVIEW_EMPTY_EDIT_MESSAGE);
    }
    return runSerializable(this.prisma, async (tx) => {
      // safety: the writer is part of the filter, so another person's review is simply not found.
      const review = await tx.review.findFirst({ where: { id: reviewId, userId }, select: { sessionId: true } });
      if (!review) {
        throw new NotFoundException(REVIEW_NOT_FOUND_MESSAGE);
      }
      // a person who left or was removed loses access to the review too.
      const { session } = await this.findAccess(tx, review.sessionId, userId, REVIEW_NOT_FOUND_MESSAGE);
      this.assertNotArchived(session.group.status);
      // prisma skips a value that is undefined, so a field that was not sent stays as it is.
      return tx.review.update({
        where: { id: reviewId },
        data: { rating: dto.rating, comment: dto.comment },
        select: OWN_REVIEW_SELECT,
      });
    });
  }

  // the leader gets the average and the comments. every other member gets only their own review.
  async list(sessionId: number, userId: number) {
    const { session } = await this.findAccess(this.prisma, sessionId, userId, SESSION_NOT_FOUND_MESSAGE);

    if (session.group.leaderId !== userId) {
      const myReview = await this.prisma.review.findUnique({
        where: { sessionId_userId: { sessionId, userId } },
        select: OWN_REVIEW_SELECT,
      });
      return { sessionId, myReview };
    }

    // safety: only the stars and the comment are selected. no name, no id, no date.
    // safety: the order is by stars and text, never by time, so the order gives no hint about the writer.
    const [totals, reviews] = await Promise.all([
      this.prisma.review.aggregate({ where: { sessionId }, _avg: { rating: true }, _count: true }),
      this.prisma.review.findMany({
        where: { sessionId },
        orderBy: [{ rating: 'desc' }, { comment: 'asc' }],
        select: { rating: true, comment: true },
      }),
    ]);
    return { sessionId, ...ratingSummary(totals), reviews };
  }

  // finds the session and the person's active membership, or throws 404.
  private async findAccess(client: Prisma.TransactionClient, sessionId: number, userId: number, notFound: string) {
    // a removed or deleted group hides its sessions.
    const session = await client.studySession.findFirst({
      where: { id: sessionId, group: { deletedAt: null, status: { not: GroupStatus.removed } } },
      select: {
        groupId: true,
        createdBy: true,
        status: true,
        scheduledAt: true,
        group: { select: { leaderId: true, status: true } },
      },
    });
    if (!session) {
      throw new NotFoundException(notFound);
    }
    // safety: only an active member gets in. a stranger sees the same 404 as for a missing session.
    const membership = await client.groupMember.findFirst({
      where: { groupId: session.groupId, userId, status: GroupMemberStatus.active },
      select: { joinedAt: true },
    });
    if (!membership) {
      throw new NotFoundException(notFound);
    }
    return { session, membership };
  }

  // an archived group is read only.
  private assertNotArchived(status: GroupStatus): void {
    if (status === GroupStatus.archived) {
      throw new ConflictException(REVIEW_ARCHIVED_MESSAGE);
    }
  }
}
