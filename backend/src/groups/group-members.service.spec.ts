// imports: the four nestjs errors the service throws, so the tests can check the kind of error.
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
// import: the fixed words from the schema and the prisma type tools, so the tests never type a status by hand.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  Prisma,
  UserStatus,
} from '../generated/prisma/client';
// import: the database connection type. a small fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// import: the group messages.
import {
  ALREADY_LEADER_MESSAGE,
  CANNOT_REMOVE_SELF_MESSAGE,
  GROUP_ARCHIVED_MESSAGE,
  GROUP_NOT_FOUND_MESSAGE,
  LEADER_CONFLICT_MESSAGE,
  LEADER_ONLY_MESSAGE,
  MEMBER_NOT_FOUND_MESSAGE,
} from './groups.constants';
// import: the leadership service type. a small fake stands in for it, so these tests check only the member rules.
import { LeadershipService, LockedGroup } from './leadership.service';
// import: the chat rooms service type. a small fake stands in for it, so the tests can check that a removal cuts the live chat.
import { ChatRoomsService } from '../chat/chat-rooms.service';
// import: the service under test.
import { GroupMembersService } from './group-members.service';

// the people in the tests. each id plays one role.
const LEADER_ID = 1;
const MEMBER_ID = 3;
const TARGET_ID = 5;
const STRANGER_ID = 9;
// the ids of the people who are active members in the fake database.
const ACTIVE_MEMBERS = [LEADER_ID, MEMBER_ID, TARGET_ID];

// the group in the tests: open and led by LEADER_ID.
const GROUP: LockedGroup = { id: 12, title: 'Graph Theory Prep', leaderId: LEADER_ID, status: GroupStatus.active };

// one fixed time, so the replies are easy to compare.
const JOINED_AT = new Date('2026-11-22T10:00:00.000Z');

// builds a fake prisma error with a given code, like "P2002".
function prismaError(code: string): Error {
  const error = new Error('fake prisma error');
  error.name = 'PrismaClientKnownRequestError';
  return Object.assign(error, { code });
}

// checks that a promise fails with the given kind of error and the given message.
async function expectHttpError(
  promise: Promise<unknown>,
  type: new (...args: never[]) => Error,
  message: string,
): Promise<void> {
  await expect(promise).rejects.toThrow(type);
  await expect(promise).rejects.toThrow(message);
}

// "describe" groups the tests for one thing. here: the group members service.
describe('GroupMembersService', () => {
  // every fake function, each kept in its own variable (lint rule "unbound-method").
  let groupFindFirst: jest.Mock;
  let memberFindFirst: jest.Mock;
  let memberFindMany: jest.Mock;
  let memberUpdate: jest.Mock;
  let transaction: jest.Mock;
  let lockGroup: jest.Mock;
  let makeLeader: jest.Mock;
  let promoteNextLeader: jest.Mock;
  let removeUserFromGroup: jest.Mock;
  let removeLeaverFromGroup: jest.Mock;
  // the fake database. it also acts as the transaction client.
  let db: Record<string, unknown>;
  // the service under test.
  let service: GroupMembersService;

  // "beforeEach" runs before every test, so each test starts with a fresh, happy-path fake database.
  beforeEach(() => {
    groupFindFirst = jest.fn().mockResolvedValue({ id: GROUP.id });
    // only the people in ACTIVE_MEMBERS have an active row. everyone else is outside the group.
    memberFindFirst = jest
      .fn()
      .mockImplementation(({ where }: { where: { userId: number } }) =>
        Promise.resolve(ACTIVE_MEMBERS.includes(where.userId) ? { id: 100 + where.userId } : null),
      );
    memberFindMany = jest.fn().mockResolvedValue([
      {
        role: GroupMemberRole.leader,
        joinedAt: JOINED_AT,
        user: { id: LEADER_ID, name: 'Nadia', department: 'CSE', academicYear: 3 },
      },
      {
        role: GroupMemberRole.member,
        joinedAt: JOINED_AT,
        user: { id: MEMBER_ID, name: 'Rafi', department: null, academicYear: null },
      },
    ]);
    memberUpdate = jest.fn().mockResolvedValue({});
    lockGroup = jest.fn().mockResolvedValue(GROUP);
    makeLeader = jest.fn().mockResolvedValue(undefined);
    promoteNextLeader = jest.fn().mockResolvedValue({ newLeaderId: MEMBER_ID, archived: false });
    removeUserFromGroup = jest.fn();
    removeLeaverFromGroup = jest.fn();

    db = {
      group: { findFirst: groupFindFirst },
      groupMember: { findFirst: memberFindFirst, findMany: memberFindMany, update: memberUpdate },
    };
    // the fake transaction simply runs the work with the fake database, the way prisma runs it with "tx".
    transaction = jest.fn((work: (tx: unknown) => Promise<unknown>) => work(db));
    db.$transaction = transaction;

    service = new GroupMembersService(
      db as unknown as PrismaService,
      { lockGroup, makeLeader, promoteNextLeader } as unknown as LeadershipService,
      { removeUserFromGroup, removeLeaverFromGroup } as unknown as ChatRoomsService,
    );
  });

  describe('listMembers', () => {
    // an active member sees the list, leader first, with only the safe fields.
    it('gives an active member the active members, leader first, without hidden accounts', async () => {
      const result = await service.listMembers(GROUP.id, MEMBER_ID);

      expect(result).toEqual([
        {
          userId: LEADER_ID,
          name: 'Nadia',
          department: 'CSE',
          academicYear: 3,
          role: GroupMemberRole.leader,
          joinedAt: JOINED_AT,
        },
        {
          userId: MEMBER_ID,
          name: 'Rafi',
          department: null,
          academicYear: null,
          role: GroupMemberRole.member,
          joinedAt: JOINED_AT,
        },
      ]);
      expect(memberFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            groupId: GROUP.id,
            status: GroupMemberStatus.active,
            user: { status: UserStatus.active, deletedAt: null },
          },
          orderBy: [
            { role: Prisma.SortOrder.asc },
            { joinedAt: Prisma.SortOrder.asc },
            { id: Prisma.SortOrder.asc },
          ],
        }),
      );
    });

    // safety: a non-member, including a person who left or was removed, gets the group's 404.
    it('gives 404 to a non-member', async () => {
      await expectHttpError(service.listMembers(GROUP.id, STRANGER_ID), NotFoundException, GROUP_NOT_FOUND_MESSAGE);
      expect(memberFindMany).not.toHaveBeenCalled();
    });

    // an unknown, removed, or deleted group gives 404.
    it('gives 404 when the group does not exist', async () => {
      groupFindFirst.mockResolvedValue(null);

      await expectHttpError(service.listMembers(GROUP.id, MEMBER_ID), NotFoundException, GROUP_NOT_FOUND_MESSAGE);
      expect(groupFindFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: GROUP.id, deletedAt: null, status: { not: GroupStatus.removed } } }),
      );
    });
  });

  describe('leaveGroup', () => {
    // a normal member leaves: the row becomes "left", and no promotion runs.
    it('lets a member leave in one serializable transaction, with no promotion', async () => {
      const result = await service.leaveGroup(GROUP.id, MEMBER_ID);

      expect(result).toEqual({
        groupId: GROUP.id,
        myStatus: GroupMemberStatus.left,
        newLeaderId: null,
        groupArchived: false,
      });
      expect(transaction).toHaveBeenCalledWith(expect.any(Function), {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
      expect(lockGroup).toHaveBeenCalledWith(db, GROUP.id);
      expect(memberUpdate).toHaveBeenCalledWith({
        where: { id: 100 + MEMBER_ID },
        data: { status: GroupMemberStatus.left, role: GroupMemberRole.member, leftAt: expect.any(Date) },
      });
      expect(promoteNextLeader).not.toHaveBeenCalled();
      // the leaver's open chat connections leave the group room, after the transaction.
      expect(removeLeaverFromGroup).toHaveBeenCalledWith(MEMBER_ID, GROUP.id);
      expect(transaction.mock.invocationCallOrder[0]).toBeLessThan(removeLeaverFromGroup.mock.invocationCallOrder[0]);
    });

    // the leader leaves: the row steps down first, then the auto-promote runs in the same transaction.
    it('runs the auto-promote after the leader steps down', async () => {
      const result = await service.leaveGroup(GROUP.id, LEADER_ID);

      expect(result).toEqual({
        groupId: GROUP.id,
        myStatus: GroupMemberStatus.left,
        newLeaderId: MEMBER_ID,
        groupArchived: false,
      });
      expect(promoteNextLeader).toHaveBeenCalledWith(db, GROUP, LEADER_ID);
      // the leader's row loses the leader role before the promotion, so the one-leader index stays free.
      expect(memberUpdate.mock.invocationCallOrder[0]).toBeLessThan(promoteNextLeader.mock.invocationCallOrder[0]);
    });

    // the last person leaves: the reply says the group was archived.
    it('reports an archived group when nobody was left', async () => {
      promoteNextLeader.mockResolvedValue({ newLeaderId: null, archived: true });

      const result = await service.leaveGroup(GROUP.id, LEADER_ID);

      expect(result).toEqual({
        groupId: GROUP.id,
        myStatus: GroupMemberStatus.left,
        newLeaderId: null,
        groupArchived: true,
      });
    });

    // a non-member, and a person who already left, get the group's 404.
    it('gives 404 to a non-member and changes nothing', async () => {
      await expectHttpError(service.leaveGroup(GROUP.id, STRANGER_ID), NotFoundException, GROUP_NOT_FOUND_MESSAGE);
      expect(memberUpdate).not.toHaveBeenCalled();
      // a refused leave never touches the chat rooms.
      expect(removeLeaverFromGroup).not.toHaveBeenCalled();
    });

    // a missing, removed, or deleted group gives 404.
    it('gives 404 when the group does not exist', async () => {
      lockGroup.mockResolvedValue(null);

      await expectHttpError(service.leaveGroup(GROUP.id, MEMBER_ID), NotFoundException, GROUP_NOT_FOUND_MESSAGE);
      expect(memberUpdate).not.toHaveBeenCalled();
    });

    // anyone may walk out of an archived group (decision 9).
    it('lets a member leave an archived group', async () => {
      lockGroup.mockResolvedValue({ ...GROUP, status: GroupStatus.archived });

      await expect(service.leaveGroup(GROUP.id, MEMBER_ID)).resolves.toMatchObject({ myStatus: GroupMemberStatus.left });
    });
  });

  describe('removeMember', () => {
    // the leader removes a member: the row becomes "removed", with the leader saved in removed_by.
    it('removes the member and saves who did it', async () => {
      const result = await service.removeMember(GROUP.id, LEADER_ID, TARGET_ID);

      expect(result).toEqual({ groupId: GROUP.id, userId: TARGET_ID, status: GroupMemberStatus.removed });
      expect(memberUpdate).toHaveBeenCalledWith({
        where: { id: 100 + TARGET_ID },
        data: {
          status: GroupMemberStatus.removed,
          role: GroupMemberRole.member,
          leftAt: expect.any(Date),
          removedBy: LEADER_ID,
        },
      });
      // safety: the removed person's open chat connections are cut at once, after the transaction.
      expect(removeUserFromGroup).toHaveBeenCalledWith(TARGET_ID, GROUP.id);
      expect(transaction.mock.invocationCallOrder[0]).toBeLessThan(removeUserFromGroup.mock.invocationCallOrder[0]);
    });

    // a member who is not the leader gets 403, and a stranger gets 404 (decision 15).
    it('gives 403 to a member who is not the leader and 404 to a non-member', async () => {
      await expectHttpError(service.removeMember(GROUP.id, MEMBER_ID, TARGET_ID), ForbiddenException, LEADER_ONLY_MESSAGE);
      await expectHttpError(
        service.removeMember(GROUP.id, STRANGER_ID, TARGET_ID),
        NotFoundException,
        GROUP_NOT_FOUND_MESSAGE,
      );
      expect(memberUpdate).not.toHaveBeenCalled();
      // a refused removal never touches the chat rooms.
      expect(removeUserFromGroup).not.toHaveBeenCalled();
    });

    // the leader cannot remove themselves.
    it('gives 400 when the leader tries to remove themselves', async () => {
      await expectHttpError(
        service.removeMember(GROUP.id, LEADER_ID, LEADER_ID),
        BadRequestException,
        CANNOT_REMOVE_SELF_MESSAGE,
      );
      expect(memberUpdate).not.toHaveBeenCalled();
    });

    // the person must be an active member right now.
    it('gives 404 when the person is not an active member', async () => {
      await expectHttpError(
        service.removeMember(GROUP.id, LEADER_ID, STRANGER_ID),
        NotFoundException,
        MEMBER_NOT_FOUND_MESSAGE,
      );
      expect(memberUpdate).not.toHaveBeenCalled();
    });

    // an archived group is history, so its members cannot change. a closed group still can.
    it('gives 409 in an archived group, but works in a closed group', async () => {
      lockGroup.mockResolvedValue({ ...GROUP, status: GroupStatus.archived });
      await expectHttpError(service.removeMember(GROUP.id, LEADER_ID, TARGET_ID), ConflictException, GROUP_ARCHIVED_MESSAGE);
      expect(memberUpdate).not.toHaveBeenCalled();

      lockGroup.mockResolvedValue({ ...GROUP, status: GroupStatus.closed });
      await expect(service.removeMember(GROUP.id, LEADER_ID, TARGET_ID)).resolves.toMatchObject({
        status: GroupMemberStatus.removed,
      });
    });
  });

  describe('handOver', () => {
    // the normal case: the old leader steps down first, then the new leader is made, in one transaction.
    it('steps the old leader down first, then makes the new leader', async () => {
      const result = await service.handOver(GROUP.id, LEADER_ID, { newLeaderId: TARGET_ID });

      expect(result).toEqual({ groupId: GROUP.id, leaderId: TARGET_ID, previousLeaderId: LEADER_ID });
      // the new leader must be an active member with an active account.
      expect(memberFindFirst).toHaveBeenCalledWith({
        where: {
          groupId: GROUP.id,
          userId: TARGET_ID,
          status: GroupMemberStatus.active,
          user: { status: UserStatus.active, deletedAt: null },
        },
        select: { id: true },
      });
      expect(memberUpdate).toHaveBeenCalledWith({
        where: { groupId_userId: { groupId: GROUP.id, userId: LEADER_ID } },
        data: { role: GroupMemberRole.member },
      });
      expect(makeLeader).toHaveBeenCalledWith(
        db,
        GROUP,
        TARGET_ID,
        'You are now the leader of Graph Theory Prep. The previous leader handed it over to you',
      );
      // the order matters: the one-leader index checks after every single command.
      expect(memberUpdate.mock.invocationCallOrder[0]).toBeLessThan(makeLeader.mock.invocationCallOrder[0]);
    });

    // a member gets 403, and a stranger gets 404.
    it('gives 403 to a member who is not the leader and 404 to a non-member', async () => {
      await expectHttpError(
        service.handOver(GROUP.id, MEMBER_ID, { newLeaderId: TARGET_ID }),
        ForbiddenException,
        LEADER_ONLY_MESSAGE,
      );
      await expectHttpError(
        service.handOver(GROUP.id, STRANGER_ID, { newLeaderId: TARGET_ID }),
        NotFoundException,
        GROUP_NOT_FOUND_MESSAGE,
      );
      expect(makeLeader).not.toHaveBeenCalled();
    });

    // handing leadership to oneself is refused.
    it('gives 400 when the leader picks themselves', async () => {
      await expectHttpError(
        service.handOver(GROUP.id, LEADER_ID, { newLeaderId: LEADER_ID }),
        BadRequestException,
        ALREADY_LEADER_MESSAGE,
      );
      expect(makeLeader).not.toHaveBeenCalled();
    });

    // a person who is not an active member, or whose account is suspended or deleted, gets the member 404.
    it('gives 404 when the new leader is not an active member with an active account', async () => {
      await expectHttpError(
        service.handOver(GROUP.id, LEADER_ID, { newLeaderId: STRANGER_ID }),
        NotFoundException,
        MEMBER_NOT_FOUND_MESSAGE,
      );
      expect(memberUpdate).not.toHaveBeenCalled();
      expect(makeLeader).not.toHaveBeenCalled();
    });

    // an archived group cannot change its leader.
    it('gives 409 in an archived group', async () => {
      lockGroup.mockResolvedValue({ ...GROUP, status: GroupStatus.archived });

      await expectHttpError(
        service.handOver(GROUP.id, LEADER_ID, { newLeaderId: TARGET_ID }),
        ConflictException,
        GROUP_ARCHIVED_MESSAGE,
      );
      expect(makeLeader).not.toHaveBeenCalled();
    });

    // the one-leader index refuses a second leader (P2002). the reply is a clear 409.
    it('turns P2002 from the one-leader index into 409 with the leader message', async () => {
      makeLeader.mockRejectedValue(prismaError('P2002'));

      await expectHttpError(
        service.handOver(GROUP.id, LEADER_ID, { newLeaderId: TARGET_ID }),
        ConflictException,
        LEADER_CONFLICT_MESSAGE,
      );
    });

    // any other database error is not hidden. it reaches the shared error filter as it is.
    it('passes any other error on unchanged', async () => {
      const other = prismaError('P2003');
      makeLeader.mockRejectedValue(other);

      await expect(service.handOver(GROUP.id, LEADER_ID, { newLeaderId: TARGET_ID })).rejects.toBe(other);
    });

    // a collision (P2034) is tried again by runSerializable, so the person never sees it.
    it('tries again after a P2034 collision', async () => {
      transaction
        .mockImplementationOnce(() => Promise.reject(prismaError('P2034')))
        .mockImplementation((work: (tx: unknown) => Promise<unknown>) => work(db));

      await expect(service.handOver(GROUP.id, LEADER_ID, { newLeaderId: TARGET_ID })).resolves.toMatchObject({
        leaderId: TARGET_ID,
      });
      expect(transaction).toHaveBeenCalledTimes(2);
    });
  });
});
