// imports "Injectable" (nestjs can create this class) and "NotFoundException" (the 404 error).
import { Injectable, NotFoundException } from '@nestjs/common';
// imports the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the fixed words from the schema and the prisma types.
import { GroupMemberRole, GroupMemberStatus, Prisma, SessionStatus, UserStatus } from '../generated/prisma/client';
// imports the paging helpers. they clean "page" and "limit" and build the meta block.
import { getPaginationParams, paginated } from '../common/pagination/pagination';
// imports the shape of "?page=&limit=".
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// imports the helper that builds the address of a photo.
import { photoUrl } from '../users/photos/photo-kinds';
// imports the one message for a person who does not exist.
import { PROFILE_NOT_FOUND_MESSAGE } from '../users/users.constants';
// imports the month cutting of the dashboard, so a "month" means the same bangladesh month everywhere.
import { getBucketPlan } from './dashboard-range';

// how many months the attendance graph shows.
const GRAPH_MONTHS = 6;

// the fields of one person's page.
// safety: email, password_hash and tokens are left out. a new field must be added here by hand.
export const ADMIN_STUDENT_SELECT = {
  id: true,
  name: true,
  role: true,
  status: true,
  department: true,
  academicYear: true,
  bio: true,
  createdAt: true,
  // safety: the file names are only turned into addresses, and are never sent out.
  avatarPath: true,
  coverPath: true,
  userSubjects: {
    where: { subject: { isActive: true } },
    select: { subject: { select: { id: true, name: true } } },
  },
} satisfies Prisma.UserSelect;

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// reads what the admin sees about one person. it changes nothing.
// safety: only counts of posts and files are read. their text is never read.
export class AdminStudentService {
  // the constructor receives the database connection.
  constructor(private readonly prisma: PrismaService) {}

  // gives the profile, the counts and the attendance months of one person. "now" lets a test fix the date.
  async getStudent(id: number, now: Date = new Date()) {
    const user = await this.findUser(id, ADMIN_STUDENT_SELECT);

    // the groups the person is in today. deleted groups do not count.
    const memberWhere = this.memberWhere(id);
    // sessions where the leader has marked "came" or "did not come". cancelled sessions do not count.
    const markedWhere: Prisma.SessionAttendanceWhereInput = {
      userId: id,
      attended: { not: null },
      session: { status: { not: SessionStatus.cancelled } },
    };
    // the last six months, oldest first.
    const months = getBucketPlan('12m', now).buckets.slice(-GRAPH_MONTHS);

    // all the reads run at the same time.
    const [groupsNow, groupsLed, sessionsMarked, sessionsAttended, postsShared, filesShared, visits] = await Promise.all([
      this.prisma.groupMember.count({ where: memberWhere }),
      this.prisma.groupMember.count({ where: { ...memberWhere, role: GroupMemberRole.leader } }),
      this.prisma.sessionAttendance.count({ where: markedWhere }),
      this.prisma.sessionAttendance.count({ where: { ...markedWhere, attended: true } }),
      this.prisma.groupPost.count({ where: { authorId: id, deletedAt: null } }),
      this.prisma.groupFile.count({ where: { uploadedBy: id, deletedAt: null } }),
      this.prisma.sessionAttendance.findMany({
        where: {
          userId: id,
          attended: true,
          session: {
            status: { not: SessionStatus.cancelled },
            scheduledAt: { gte: months[0].from, lt: months[months.length - 1].to },
          },
        },
        select: { session: { select: { scheduledAt: true } } },
      }),
    ]);

    // takes the fields that need a change out of the row.
    const { avatarPath, coverPath, userSubjects, ...rest } = user;
    // the photo routes refuse a suspended account, so no address is sent for one.
    const hasPhotos = user.status === UserStatus.active;

    return {
      ...rest,
      avatarUrl: hasPhotos ? photoUrl(user.id, 'avatar', avatarPath) : null,
      coverUrl: hasPhotos ? photoUrl(user.id, 'cover', coverPath) : null,
      subjects: userSubjects.map((link) => link.subject),
      stats: { groupsNow, groupsLed, sessionsMarked, sessionsAttended, postsShared, filesShared },
      // counts the visits that fall inside each month.
      attendanceByMonth: months.map((month) => ({
        start: month.start,
        attended: visits.filter(({ session }) => session.scheduledAt >= month.from && session.scheduledAt < month.to).length,
      })),
    };
  }

  // gives one page of the groups the person is in, newest joined first.
  async listStudentGroups(id: number, dto: PaginationQueryDto) {
    // an unknown id gives 404, not an empty list.
    await this.findUser(id, { id: true });
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });
    const where = this.memberWhere(id);

    const [total, rows] = await Promise.all([
      this.prisma.groupMember.count({ where }),
      this.prisma.groupMember.findMany({
        where,
        // the id breaks ties, so paging never repeats or skips a row.
        orderBy: [{ joinedAt: 'desc' }, { id: 'desc' }],
        skip: params.skip,
        take: params.take,
        select: {
          role: true,
          joinedAt: true,
          group: { select: { id: true, title: true, status: true, subject: { select: { id: true, name: true } } } },
        },
      }),
    ]);

    // one flat row per group.
    return paginated(
      rows.map(({ group, role, joinedAt }) => ({ ...group, role, joinedAt })),
      params,
      total,
    );
  }

  // reads one person who is not deleted, or gives 404.
  private async findUser<T extends Prisma.UserSelect>(id: number, select: T) {
    const user = await this.prisma.user.findFirst({ where: { id, deletedAt: null }, select });
    if (!user) throw new NotFoundException(PROFILE_NOT_FOUND_MESSAGE);
    return user;
  }

  // the rule for "a group the person is in now", used by the count and the list, so they always agree.
  private memberWhere(userId: number): Prisma.GroupMemberWhereInput {
    return { userId, status: GroupMemberStatus.active, group: { deletedAt: null } };
  }
}
