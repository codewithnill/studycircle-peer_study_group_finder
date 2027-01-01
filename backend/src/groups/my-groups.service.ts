// import: "Injectable" marks a class so nestjs can create it and hand it to other classes.
import { Injectable } from '@nestjs/common';
// import: "Prisma" gives the type tools and the sort words. the other four hold the fixed words from the schema.
// safety: the fixed words come from the generated client and are never typed by hand, so a typo cannot create a wrong status.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  Mode,
  Prisma,
  SessionStatus,
} from '../generated/prisma/client';
// import: the paging helper. it cleans "page" and "limit", and wraps a list with its meta block.
import { getPaginationParams, paginated, PaginatedResult } from '../common/pagination/pagination';
// import: the shared page query shape.
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// import: prismaservice is the one shared database connection. nestjs hands it in.
import { PrismaService } from '../prisma/prisma.service';
// import: the small { id, name } pair that the group page and the search card use too.
// "import type" is used because only the type is needed, not any running code.
import type { IdName } from './groups.service';
// import: the one rule for who counts as a member.
import { VISIBLE_MEMBER_WHERE } from './visible-member';

// the fields of one membership row and its group, as one database query.
// safety: only the same safe group fields as the search card. no email, no is_flagged, no institution_id, no deleted_at.
// "_count" asks the database to count the active members, so "seats left" is worked out and never stored.
const MY_GROUP_SELECT = {
  role: true,
  joinedAt: true,
  group: {
    select: {
      id: true,
      title: true,
      examDate: true,
      mode: true,
      status: true,
      maxSize: true,
      subject: { select: { id: true, name: true } },
      level: { select: { id: true, name: true } },
      _count: { select: { members: { where: VISIBLE_MEMBER_WHERE } } },
    },
  },
} satisfies Prisma.GroupMemberSelect;

// the type of one row from the select above. it is built from the select, so the two can never disagree.
type MyGroupRow = Prisma.GroupMemberGetPayload<{ select: typeof MY_GROUP_SELECT }>;

// one card on the home page. the response interceptor changes the keys to snake_case (myRole becomes my_role).
export interface MyGroupCard {
  id: number;
  title: string;
  subject: IdName;
  level: IdName | null;
  mode: Mode;
  // the exam date as "YYYY-MM-DD", or null for a group with no exam.
  examDate: string | null;
  // "active" or "closed". the leader sees at a glance that a group no longer takes new members.
  status: GroupStatus;
  maxSize: number;
  memberCount: number;
  seatsLeft: number;
  // "leader" or "member". the frontend shows a "Leader" badge.
  myRole: GroupMemberRole;
  // when the person joined (or created) the group.
  joinedAt: Date;
  // the start of the next scheduled session that has not started yet, or null when nothing is planned.
  nextSessionAt: Date | null;
}

// turns a stored day into "YYYY-MM-DD" text, or null when there is no date.
// the same small rule as in groups.service.ts: the first 10 characters of the utc text are the day.
function toDateOnly(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

// turns one row and its next session time into the card shape.
// every field is written out by hand, so a field added to the query later never reaches the reply by accident.
function toMyGroupCard(row: MyGroupRow, nextSessionAt: Date | null): MyGroupCard {
  const memberCount = row.group._count.members;
  return {
    id: row.group.id,
    title: row.group.title,
    subject: row.group.subject,
    level: row.group.level,
    mode: row.group.mode,
    examDate: toDateOnly(row.group.examDate),
    status: row.group.status,
    maxSize: row.group.maxSize,
    memberCount,
    // Math.max keeps it at 0 even if the numbers were ever out of step.
    seatsLeft: Math.max(0, row.group.maxSize - memberCount),
    myRole: row.role,
    joinedAt: row.joinedAt,
    nextSessionAt,
  };
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the "my groups" service. it gives the home page the list of groups the person is inside right now.
// the problem it solves: after joining, a student needs one place to get back to their groups,
// instead of searching for them again.
export class MyGroupsService {
  // the constructor receives the database connection. "private" also saves it as this.prisma.
  constructor(private readonly prisma: PrismaService) {}

  // gives one page of the person's active memberships, the newest join first.
  // a group the person left or was removed from is not shown, and neither is a removed, deleted, or archived group.
  // safety: the user id comes from the login cookie, never from the address.
  async listMyGroups(userId: number, dto: PaginationQueryDto): Promise<PaginatedResult<MyGroupCard>> {
    // the paging numbers. a bad or missing "page" or "limit" is fixed here, never refused.
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });

    // only active memberships in live groups. an archived group has no active members anyway,
    // but it is listed here too, so the rule is clear when reading the code.
    const where: Prisma.GroupMemberWhereInput = {
      userId,
      status: GroupMemberStatus.active,
      group: { deletedAt: null, status: { in: [GroupStatus.active, GroupStatus.closed] } },
    };

    // the total and the page, read at the same time and outside a transaction, because of the linked fields.
    // the id breaks ties, so two groups joined at the same moment never swap places between pages.
    const [total, rows] = await Promise.all([
      this.prisma.groupMember.count({ where }),
      this.prisma.groupMember.findMany({
        where,
        orderBy: [{ joinedAt: Prisma.SortOrder.desc }, { id: Prisma.SortOrder.desc }],
        skip: params.skip,
        take: params.take,
        select: MY_GROUP_SELECT,
      }),
    ]);

    // the next session of each group on this page, in one query.
    // "distinct" keeps only the first row of each group. the order puts the soonest session first inside each group.
    const groupIds = rows.map((row) => row.group.id);
    const nextSessions =
      groupIds.length === 0
        ? []
        : await this.prisma.studySession.findMany({
            where: {
              groupId: { in: groupIds },
              status: SessionStatus.scheduled,
              scheduledAt: { gt: new Date() },
            },
            orderBy: [
              { groupId: Prisma.SortOrder.asc },
              { scheduledAt: Prisma.SortOrder.asc },
              { id: Prisma.SortOrder.asc },
            ],
            distinct: ['groupId'],
            select: { groupId: true, scheduledAt: true },
          });
    const nextByGroup = new Map(nextSessions.map((session) => [session.groupId, session.scheduledAt]));

    return paginated(
      rows.map((row) => toMyGroupCard(row, nextByGroup.get(row.group.id) ?? null)),
      params,
      total,
    );
  }
}
