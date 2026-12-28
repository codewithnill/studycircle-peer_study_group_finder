// imports: "Injectable" marks a class for nestjs, and "NotFoundException" is the 404 error.
import { Injectable, NotFoundException } from '@nestjs/common';
// imports the fixed words from the schema and the type of a database filter.
import { GroupStatus, JoinRequestStatus, Prisma, SessionStatus } from '../generated/prisma/client';
// imports the sentence for a missing group.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// imports the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the helper that rounds a review average.
import { ratingSummary } from '../reviews/rating-summary';

// removed and deleted groups are left out of every number.
const LIVE_GROUP = { deletedAt: null, status: { not: GroupStatus.removed } } satisfies Prisma.GroupWhereInput;
// one hour in milliseconds.
const HOUR_MS = 3_600_000;

// gives "part of whole" as a percent with one decimal. null when there is nothing to divide by.
function percent(part: number, whole: number): number | null {
  return whole === 0 ? null : Math.round((part / whole) * 1000) / 10;
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// the numbers that show whether the platform solves the problem of finding a study group. all time.
export class AdminImpactService {
  // the constructor receives the database connection.
  constructor(private readonly prisma: PrismaService) {}

  // every number of the impact page.
  async getImpact() {
    const [firstJoin, replyRate, repeatGroups, reviews] = await Promise.all([
      this.firstJoin(),
      this.replyRate(),
      this.repeatGroups(),
      this.prisma.review.aggregate({
        where: { session: { group: LIVE_GROUP } },
        _avg: { rating: true },
        _count: true,
      }),
    ]);
    return { firstJoin, replyRate, repeatGroups, reviews: ratingSummary(reviews) };
  }

  // the review average of one group. a removed group can still be checked by the admin.
  async getGroupReviews(groupId: number) {
    const group = await this.prisma.group.findFirst({ where: { id: groupId, deletedAt: null }, select: { id: true } });
    if (!group) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }
    const totals = await this.prisma.review.aggregate({
      where: { session: { groupId } },
      _avg: { rating: true },
      _count: true,
    });
    return { groupId, ...ratingSummary(totals) };
  }

  // the average time from a student's first join request to their first approval.
  private async firstJoin() {
    // "groupBy" makes one row per student, and "_min" picks the earliest time in that row.
    const [asked, approved] = await Promise.all([
      this.prisma.joinRequest.groupBy({ by: ['userId'], where: { group: LIVE_GROUP }, _min: { createdAt: true } }),
      this.prisma.joinRequest.groupBy({
        by: ['userId'],
        where: { group: LIVE_GROUP, status: JoinRequestStatus.approved },
        _min: { reviewedAt: true },
      }),
    ]);
    // a quick lookup: student id to first request time.
    const firstAsked = new Map(asked.map((row) => [row.userId, row._min.createdAt]));
    const hours: number[] = [];
    for (const row of approved) {
      const start = firstAsked.get(row.userId);
      const end = row._min.reviewedAt;
      if (start && end) {
        hours.push((end.getTime() - start.getTime()) / HOUR_MS);
      }
    }
    const total = hours.reduce((sum, value) => sum + value, 0);
    return {
      averageHours: hours.length === 0 ? null : Math.round((total / hours.length) * 10) / 10,
      studentsCounted: hours.length,
    };
  }

  // how many join requests got an answer.
  private async replyRate() {
    // an answer by a person has "reviewed_by" filled in.
    const answered = {
      group: LIVE_GROUP,
      status: { in: [JoinRequestStatus.approved, JoinRequestStatus.rejected] },
      reviewedBy: { not: null },
    } satisfies Prisma.JoinRequestWhereInput;
    // waiting requests count as "not replied". cancelled ones, and automatic rejections
    // (for example when a group closes), are left out, because no leader could answer them.
    const [replied, waiting] = await Promise.all([
      this.prisma.joinRequest.count({ where: answered }),
      this.prisma.joinRequest.count({ where: { group: LIVE_GROUP, status: JoinRequestStatus.pending } }),
    ]);
    const total = replied + waiting;
    return { percent: percent(replied, total), replied, total };
  }

  // how many groups met at least twice.
  private async repeatGroups() {
    const [perGroup, totalGroups] = await Promise.all([
      this.prisma.studySession.groupBy({
        by: ['groupId'],
        where: { status: SessionStatus.completed, group: LIVE_GROUP },
        _count: true,
      }),
      this.prisma.group.count({ where: LIVE_GROUP }),
    ]);
    const count = perGroup.filter((row) => row._count >= 2).length;
    return { count, totalGroups, percent: percent(count, totalGroups) };
  }
}
