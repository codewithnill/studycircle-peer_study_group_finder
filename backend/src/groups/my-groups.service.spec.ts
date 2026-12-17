// import: the fixed words from the schema and the prisma type tools, so the tests never type a status by hand.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  Mode,
  Prisma,
  SessionStatus,
} from '../generated/prisma/client';
// import: the database connection type. a small fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// import: the service under test.
import { MyGroupsService } from './my-groups.service';

// the logged-in person in every test.
const USER_ID = 3;

// fixed times, so the replies are easy to compare.
const JOINED_NEW = new Date('2026-12-10T10:00:00.000Z');
const JOINED_OLD = new Date('2026-11-01T10:00:00.000Z');
const NEXT_SESSION = new Date('2026-12-20T12:00:00.000Z');

// builds one membership row as the database would give it.
function membershipRow(groupId: number, role: GroupMemberRole, joinedAt: Date, memberCount: number) {
  return {
    role,
    joinedAt,
    group: {
      id: groupId,
      title: `Group ${groupId}`,
      examDate: groupId === 12 ? new Date('2027-01-15T00:00:00.000Z') : null,
      mode: Mode.online,
      status: GroupStatus.active,
      maxSize: 5,
      subject: { id: 1, name: 'Data Structures' },
      level: null,
      _count: { members: memberCount },
    },
  };
}

// "describe" groups the tests for one thing. here: the "my groups" service.
describe('MyGroupsService', () => {
  // every fake function, each kept in its own variable (lint rule "unbound-method").
  let memberCount: jest.Mock;
  let memberFindMany: jest.Mock;
  let sessionFindMany: jest.Mock;
  // the service under test.
  let service: MyGroupsService;

  // "beforeEach" runs before every test, so each test starts with clean fakes.
  beforeEach(() => {
    memberCount = jest.fn().mockResolvedValue(2);
    memberFindMany = jest
      .fn()
      .mockResolvedValue([
        membershipRow(15, GroupMemberRole.leader, JOINED_NEW, 1),
        membershipRow(12, GroupMemberRole.member, JOINED_OLD, 6),
      ]);
    sessionFindMany = jest.fn().mockResolvedValue([{ groupId: 12, scheduledAt: NEXT_SESSION }]);

    const prisma = {
      groupMember: { count: memberCount, findMany: memberFindMany },
      studySession: { findMany: sessionFindMany },
    } as unknown as PrismaService;
    service = new MyGroupsService(prisma);
  });

  // the happy path: two cards with the role, the counts, the plain exam date, and the next session.
  it('gives the active memberships as cards with the next session time', async () => {
    const result = await service.listMyGroups(USER_ID, {});

    expect(result.items).toEqual([
      {
        id: 15,
        title: 'Group 15',
        subject: { id: 1, name: 'Data Structures' },
        level: null,
        mode: Mode.online,
        examDate: null,
        status: GroupStatus.active,
        maxSize: 5,
        memberCount: 1,
        seatsLeft: 4,
        myRole: GroupMemberRole.leader,
        joinedAt: JOINED_NEW,
        nextSessionAt: null,
      },
      {
        id: 12,
        title: 'Group 12',
        subject: { id: 1, name: 'Data Structures' },
        level: null,
        mode: Mode.online,
        examDate: '2027-01-15',
        status: GroupStatus.active,
        maxSize: 5,
        memberCount: 6,
        // seats left never drops below 0, even if the numbers are ever out of step.
        seatsLeft: 0,
        myRole: GroupMemberRole.member,
        joinedAt: JOINED_OLD,
        nextSessionAt: NEXT_SESSION,
      },
    ]);
    expect(result.meta).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
  });

  // safety: only the person's own active memberships in live groups are read, the newest join first.
  it('reads only active memberships in live groups, newest join first', async () => {
    await service.listMyGroups(USER_ID, { page: '2', limit: '5' });

    const where = {
      userId: USER_ID,
      status: GroupMemberStatus.active,
      group: { deletedAt: null, status: { in: [GroupStatus.active, GroupStatus.closed] } },
    };
    expect(memberCount).toHaveBeenCalledWith({ where });
    expect(memberFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where,
        orderBy: [{ joinedAt: Prisma.SortOrder.desc }, { id: Prisma.SortOrder.desc }],
        skip: 5,
        take: 5,
      }),
    );
  });

  // the next session is the soonest scheduled one that has not started, one per group.
  it('asks for the soonest scheduled future session of each group on the page', async () => {
    await service.listMyGroups(USER_ID, {});

    expect(sessionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          groupId: { in: [15, 12] },
          status: SessionStatus.scheduled,
          scheduledAt: { gt: expect.any(Date) },
        },
        distinct: ['groupId'],
      }),
    );
  });

  // a person in no group gets an empty page, and no session query runs.
  it('gives an empty page with no session query', async () => {
    memberCount.mockResolvedValue(0);
    memberFindMany.mockResolvedValue([]);

    const result = await service.listMyGroups(USER_ID, {});

    expect(result.items).toEqual([]);
    expect(result.meta.total).toBe(0);
    expect(sessionFindMany).not.toHaveBeenCalled();
  });
});
