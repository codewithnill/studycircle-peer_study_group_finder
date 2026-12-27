// imports "Injectable". it marks a class so nestjs can create it and hand it to other classes.
import { Injectable } from '@nestjs/common';
// imports the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the fixed words from the schema.
import { GroupStatus, JoinRequestStatus, Role, SessionStatus } from '../generated/prisma/client';
// imports the range rules.
import { Bucket, BucketSize, DashboardRange, DEFAULT_DASHBOARD_RANGE, getBucketPlan } from './dashboard-range';

// how many subjects the "most popular" graph shows.
export const TOP_SUBJECTS_LIMIT = 5;

// the numbers of one point of the graphs.
export interface TrendPoint {
  start: string;
  newUsers: number;
  newGroups: number;
  joinRequests: Record<JoinRequestStatus, number>;
  sessions: { completed: number; cancelled: number };
}

// everything the dashboard graphs need.
export interface DashboardTrends {
  range: DashboardRange;
  bucket: BucketSize;
  // the sums of all points.
  totals: { newUsers: number; newGroups: number; joinRequests: number; completedSessions: number };
  points: TrendPoint[];
  // all groups by their status today. it does not follow the range.
  groupStatus: Record<GroupStatus, number>;
  // the subjects with the most groups. it does not follow the range.
  topSubjects: { id: number; name: string; groups: number }[];
}

// finds the point that a moment belongs to. it gives -1 when the moment is outside the range.
function indexOfBucket(buckets: Bucket[], moment: Date): number {
  return buckets.findIndex((bucket) => moment >= bucket.from && moment < bucket.to);
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// reads the numbers for the dashboard graphs. it changes nothing.
export class AdminTrendsService {
  // the constructor receives the database connection.
  constructor(private readonly prisma: PrismaService) {}

  // builds the graph numbers for one range. "now" can be set by a test.
  async getTrends(range: DashboardRange = DEFAULT_DASHBOARD_RANGE, now: Date = new Date()): Promise<DashboardTrends> {
    const { size, buckets } = getBucketPlan(range, now);
    // from the start of the first point up to the end of the last one.
    // "gte" means "on or after", and "lt" means "before".
    const inRange = { gte: buckets[0].from, lt: buckets[buckets.length - 1].to };

    // every read runs at the same time, so the reply is faster.
    // only dates and statuses are read, never names or emails.
    const [users, groups, requests, sessions, statusCounts, subjectCounts] = await Promise.all([
      // new students. deleted accounts are left out.
      this.prisma.user.findMany({
        where: { role: Role.student, deletedAt: null, createdAt: inRange },
        select: { createdAt: true },
      }),
      this.prisma.group.findMany({ where: { deletedAt: null, createdAt: inRange }, select: { createdAt: true } }),
      this.prisma.joinRequest.findMany({ where: { createdAt: inRange }, select: { createdAt: true, status: true } }),
      // finished and cancelled sessions, placed by the day they were planned for.
      this.prisma.studySession.findMany({
        where: {
          status: { in: [SessionStatus.completed, SessionStatus.cancelled] },
          scheduledAt: inRange,
          group: { deletedAt: null, status: { not: GroupStatus.removed } },
        },
        select: { scheduledAt: true, status: true },
      }),
      // "groupBy" counts the rows of each status.
      this.prisma.group.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
      // counts the groups of each subject, biggest first.
      this.prisma.group.groupBy({
        by: ['subjectId'],
        where: { deletedAt: null, status: { not: GroupStatus.removed } },
        _count: { subjectId: true },
        // the id breaks ties, so the order stays the same on every load.
        orderBy: [{ _count: { subjectId: 'desc' } }, { subjectId: 'asc' }],
        take: TOP_SUBJECTS_LIMIT,
      }),
    ]);

    // every point starts at zero, so a quiet day still shows on the graph.
    const points: TrendPoint[] = buckets.map((bucket) => ({
      start: bucket.start,
      newUsers: 0,
      newGroups: 0,
      joinRequests: { pending: 0, approved: 0, rejected: 0, cancelled: 0 },
      sessions: { completed: 0, cancelled: 0 },
    }));

    // adds each row to its point. "?." skips a row that is outside every point.
    for (const user of users) {
      const point = points[indexOfBucket(buckets, user.createdAt)];
      if (point) point.newUsers += 1;
    }
    for (const group of groups) {
      const point = points[indexOfBucket(buckets, group.createdAt)];
      if (point) point.newGroups += 1;
    }
    for (const request of requests) {
      const point = points[indexOfBucket(buckets, request.createdAt)];
      if (point) point.joinRequests[request.status] += 1;
    }
    for (const session of sessions) {
      const point = points[indexOfBucket(buckets, session.scheduledAt)];
      if (!point) continue;
      if (session.status === SessionStatus.completed) point.sessions.completed += 1;
      else point.sessions.cancelled += 1;
    }

    // the four card numbers are the sums of the points, so cards and graphs always agree.
    const totals = {
      newUsers: points.reduce((sum, point) => sum + point.newUsers, 0),
      newGroups: points.reduce((sum, point) => sum + point.newGroups, 0),
      joinRequests: points.reduce(
        (sum, point) => sum + Object.values(point.joinRequests).reduce((all, value) => all + value, 0),
        0,
      ),
      completedSessions: points.reduce((sum, point) => sum + point.sessions.completed, 0),
    };

    // a status with no group is missing from the database reply, so each one starts at zero.
    const groupStatus: Record<GroupStatus, number> = { active: 0, closed: 0, archived: 0, removed: 0 };
    for (const row of statusCounts) groupStatus[row.status] = row._count._all;

    // asks for the names of the top subjects.
    const names = await this.prisma.subject.findMany({
      where: { id: { in: subjectCounts.map((row) => row.subjectId) } },
      select: { id: true, name: true },
    });
    const topSubjects = subjectCounts.map((row) => ({
      id: row.subjectId,
      name: names.find((subject) => subject.id === row.subjectId)?.name ?? 'Unknown subject',
      groups: row._count.subjectId,
    }));

    return { range, bucket: size, totals, points, groupStatus, topSubjects };
  }
}
