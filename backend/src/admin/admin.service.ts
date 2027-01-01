// imports "Injectable". it marks a class so nestjs can create it and hand it to other classes.
import { Injectable } from '@nestjs/common';
// imports the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the prisma type tools and the fixed words from the schema.
import {
  GroupStatus,
  Prisma,
  ReportStatus,
  Role,
  SessionStatus,
} from '../generated/prisma/client';
// imports the paging helpers. they clean "page" and "limit" and build the meta block.
import { getPaginationParams, paginated, PaginatedResult } from '../common/pagination/pagination';
// imports the week rule for "sessions this week".
import { getDhakaWeekRange } from './dashboard-week';
// imports the two input shapes.
import { ListGroupsDto } from './dto/list-groups.dto';
import { ListUsersDto } from './dto/list-users.dto';
// import: the one rule for who counts as a member.
import { VISIBLE_MEMBER_WHERE } from '../groups/visible-member';

// the fields of one row in the users table.
// safety: password_hash, photo file names and tokens are left out. a new field must be added here by hand.
export const ADMIN_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  department: true,
  academicYear: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

// the fields of one row in the groups table.
export const ADMIN_GROUP_SELECT = {
  id: true,
  title: true,
  status: true,
  isFlagged: true,
  mode: true,
  examDate: true,
  maxSize: true,
  createdAt: true,
  subject: { select: { id: true, name: true } },
  level: { select: { id: true, name: true } },
  // safety: only the leader's id and name.
  leader: { select: { id: true, name: true } },
  // "_count" asks the database to count the active members.
  _count: { select: { members: { where: VISIBLE_MEMBER_WHERE } } },
} satisfies Prisma.GroupSelect;

// one row of the users table. the type is built from the select, so the two can never disagree.
export type AdminUserRow = Prisma.UserGetPayload<{ select: typeof ADMIN_USER_SELECT }>;

// one row of the groups table as the database gives it.
type AdminGroupDbRow = Prisma.GroupGetPayload<{ select: typeof ADMIN_GROUP_SELECT }>;

// one row of the groups table as the reply sends it.
export type AdminGroupRow = Omit<AdminGroupDbRow, 'examDate' | '_count'> & {
  examDate: string | null;
  memberCount: number;
};

// the four numbers of the dashboard.
export interface DashboardNumbers {
  totalUsers: number;
  activeGroups: number;
  sessionsThisWeek: number;
  openReports: number;
}

// turns a database row into the reply shape.
function toAdminGroupRow(row: AdminGroupDbRow): AdminGroupRow {
  // takes the two fields that need a change out of the row.
  const { examDate, _count, ...rest } = row;
  return {
    ...rest,
    // the exam date is a plain day, like "2026-12-15", as the api shape rules ask.
    examDate: examDate === null ? null : examDate.toISOString().slice(0, 10),
    memberCount: _count.members,
  };
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// reads the data for the admin pages. it changes nothing.
export class AdminService {
  // the constructor receives the database connection.
  constructor(private readonly prisma: PrismaService) {}

  // counts the four dashboard numbers. "now" can be set by a test.
  async getDashboard(now: Date = new Date()): Promise<DashboardNumbers> {
    // the current sunday to saturday week in bangladesh time.
    const week = getDhakaWeekRange(now);

    // the four counts run at the same time, so the reply is faster.
    const [totalUsers, activeGroups, sessionsThisWeek, openReports] = await Promise.all([
      // students only. suspended students count, deleted ones do not.
      this.prisma.user.count({ where: { role: Role.student, deletedAt: null } }),
      // groups with the status "active" that are not deleted.
      this.prisma.group.count({ where: { status: GroupStatus.active, deletedAt: null } }),
      // planned and finished sessions of this week.
      this.prisma.studySession.count({
        where: {
          status: { in: [SessionStatus.scheduled, SessionStatus.completed] },
          // "gte" means "on or after", and "lt" means "before".
          scheduledAt: { gte: week.start, lt: week.end },
          // sessions of removed or deleted groups are left out.
          group: { deletedAt: null, status: { not: GroupStatus.removed } },
        },
      }),
      // reports that still wait for an admin.
      this.prisma.report.count({ where: { status: ReportStatus.open } }),
    ]);

    return { totalUsers, activeGroups, sessionsThisWeek, openReports };
  }

  // gives one page of the users table, newest account first.
  async listUsers(dto: ListUsersDto): Promise<PaginatedResult<AdminUserRow>> {
    // fixes a bad or missing page number or limit.
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });

    // a value that is undefined is skipped by prisma, so a missing filter means "any".
    const where: Prisma.UserWhereInput = {
      // safety: deleted accounts never appear.
      deletedAt: null,
      role: dto.role,
      status: dto.status,
    };

    // searches the name or the email. "insensitive" ignores capital letters.
    // safety: prisma sends the text apart from the sql, so it cannot run as code.
    if (dto.q) {
      where.OR = [
        { name: { contains: dto.q, mode: Prisma.QueryMode.insensitive } },
        { email: { contains: dto.q, mode: Prisma.QueryMode.insensitive } },
      ];
    }

    // reads the total and the page at the same time.
    const [total, rows] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        // the id breaks ties, so paging never repeats or skips a row.
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: params.skip,
        take: params.take,
        select: ADMIN_USER_SELECT,
      }),
    ]);

    return paginated(rows, params, total);
  }

  // gives one page of the groups table, newest group first.
  async listGroups(dto: ListGroupsDto): Promise<PaginatedResult<AdminGroupRow>> {
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });

    // removed groups are included on purpose, because the admin must be able to see them.
    const where: Prisma.GroupWhereInput = {
      deletedAt: null,
      status: dto.status,
      subjectId: dto.subjectId,
      // turns the word into true or false. without a word, the mark is not checked.
      isFlagged: dto.flagged === undefined ? undefined : dto.flagged === 'true',
    };

    // searches the group name, the topic, or the leader's name. "insensitive" ignores capital letters.
    // safety: prisma sends the text apart from the sql, so it cannot run as code.
    if (dto.q) {
      const contains = { contains: dto.q, mode: Prisma.QueryMode.insensitive };
      // "OR" means one match is enough. the other filters above must still match too.
      where.OR = [{ title: contains }, { topic: contains }, { leader: { name: contains } }];
    }

    const [total, rows] = await Promise.all([
      this.prisma.group.count({ where }),
      this.prisma.group.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: params.skip,
        take: params.take,
        select: ADMIN_GROUP_SELECT,
      }),
    ]);

    return paginated(rows.map(toAdminGroupRow), params, total);
  }
}
