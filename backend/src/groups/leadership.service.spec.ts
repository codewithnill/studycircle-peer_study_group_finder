// import: the fixed words from the schema and the prisma type tools, so the tests never type a status by hand.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  JoinRequestStatus,
  Prisma,
  UserStatus,
} from '../generated/prisma/client';
// import: the notification service type. a small fake stands in for it.
import { NotificationsService } from '../notifications/notifications.service';
// import: the fixed notification words.
import { NOTIFICATION_TYPES } from '../common/constants/notification-types';
// import: the reason saved on pending requests when a group is archived.
import { GROUP_ARCHIVED_REVIEW_NOTE } from './groups.constants';
// import: the service under test and the type of a locked group.
import { LeadershipService, LockedGroup } from './leadership.service';

// the people in the tests. each id plays one role.
const LEADER_ID = 1;
const NEXT_ID = 4;
const STUDENT_ID = 7;
const SECOND_STUDENT_ID = 8;

// the group in the tests: open and led by LEADER_ID.
const GROUP: LockedGroup = { id: 12, title: 'Graph Theory Prep', leaderId: LEADER_ID, status: GroupStatus.active };

// "describe" groups the tests for one thing. here: the leadership service.
describe('LeadershipService', () => {
  // every fake database function, each kept in its own variable (lint rule "unbound-method").
  let queryRaw: jest.Mock;
  let groupFindFirst: jest.Mock;
  let groupUpdate: jest.Mock;
  let memberFindFirst: jest.Mock;
  let memberUpdate: jest.Mock;
  let requestFindMany: jest.Mock;
  let requestUpdateMany: jest.Mock;
  let notificationsCreate: jest.Mock;
  // the fake transaction client that is handed to every method.
  let tx: Prisma.TransactionClient;
  // the service under test.
  let service: LeadershipService;

  // "beforeEach" runs before every test, so each test starts with a fresh, happy-path fake database.
  beforeEach(() => {
    queryRaw = jest.fn().mockResolvedValue([{ id: GROUP.id }]);
    groupFindFirst = jest.fn().mockResolvedValue(GROUP);
    groupUpdate = jest.fn().mockResolvedValue({});
    // by default the next leader in line is NEXT_ID.
    memberFindFirst = jest.fn().mockResolvedValue({ userId: NEXT_ID });
    memberUpdate = jest.fn().mockResolvedValue({});
    // by default the group has no pending requests.
    requestFindMany = jest.fn().mockResolvedValue([]);
    requestUpdateMany = jest.fn().mockResolvedValue({ count: 0 });
    notificationsCreate = jest.fn().mockResolvedValue(undefined);

    tx = {
      $queryRaw: queryRaw,
      group: { findFirst: groupFindFirst, update: groupUpdate },
      groupMember: { findFirst: memberFindFirst, update: memberUpdate },
      joinRequest: { findMany: requestFindMany, updateMany: requestUpdateMany },
    } as unknown as Prisma.TransactionClient;

    service = new LeadershipService({ create: notificationsCreate } as unknown as NotificationsService);
  });

  describe('lockGroup', () => {
    // the lock runs first, with the group id as a separate value, and then the live group is read.
    it('locks the group row with FOR UPDATE before it reads the live group', async () => {
      const result = await service.lockGroup(tx, GROUP.id);

      expect(result).toEqual(GROUP);
      // a tagged template is called with the sql pieces first and the values after them.
      const [sqlParts, groupId] = queryRaw.mock.calls[0] as [TemplateStringsArray, number];
      expect(sqlParts.join('?')).toContain('FOR UPDATE');
      // safety: the id is a separate value, never glued into the sql text.
      expect(groupId).toBe(GROUP.id);
      expect(sqlParts.join('?')).not.toContain(String(GROUP.id));
      // the read happens after the lock.
      expect(queryRaw.mock.invocationCallOrder[0]).toBeLessThan(groupFindFirst.mock.invocationCallOrder[0]);
      expect(groupFindFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: GROUP.id, deletedAt: null, status: { not: GroupStatus.removed } } }),
      );
    });

    // a missing, removed, or deleted group gives null, and the caller turns it into 404.
    it('gives null when the group is missing, removed, or deleted', async () => {
      groupFindFirst.mockResolvedValue(null);

      await expect(service.lockGroup(tx, GROUP.id)).resolves.toBeNull();
    });
  });

  describe('makeLeader', () => {
    // the member row, groups.leader_id, and the notification all change inside the same transaction.
    it('changes the member role and groups.leader_id together and tells the new leader', async () => {
      await service.makeLeader(tx, GROUP, NEXT_ID, 'You are now the leader of Graph Theory Prep');

      expect(memberUpdate).toHaveBeenCalledWith({
        where: { groupId_userId: { groupId: GROUP.id, userId: NEXT_ID } },
        data: { role: GroupMemberRole.leader },
      });
      expect(groupUpdate).toHaveBeenCalledWith({ where: { id: GROUP.id }, data: { leaderId: NEXT_ID } });
      // the notification is saved inside the same transaction (the second argument is "tx").
      expect(notificationsCreate).toHaveBeenCalledWith(
        {
          userId: NEXT_ID,
          type: NOTIFICATION_TYPES.BECAME_LEADER,
          payload: {
            group_id: GROUP.id,
            group_title: GROUP.title,
            message: 'You are now the leader of Graph Theory Prep',
            related_id: GROUP.id,
          },
        },
        tx,
      );
    });

    // a database refusal (for example P2002 from the one-leader index) is never hidden here.
    it('passes a database error on and sends no notification', async () => {
      const duplicate = Object.assign(new Error('fake prisma error'), {
        name: 'PrismaClientKnownRequestError',
        code: 'P2002',
      });
      memberUpdate.mockRejectedValue(duplicate);

      await expect(service.makeLeader(tx, GROUP, NEXT_ID, 'message')).rejects.toBe(duplicate);
      expect(groupUpdate).not.toHaveBeenCalled();
      expect(notificationsCreate).not.toHaveBeenCalled();
    });
  });

  describe('promoteNextLeader', () => {
    // the longest-standing active member with an active account is promoted, and the outgoing person never counts.
    it('promotes the oldest active member with an active account, with the lowest id as the tie-break', async () => {
      const result = await service.promoteNextLeader(tx, GROUP, LEADER_ID);

      expect(result).toEqual({ newLeaderId: NEXT_ID, archived: false });
      expect(memberFindFirst).toHaveBeenCalledWith({
        where: {
          groupId: GROUP.id,
          status: GroupMemberStatus.active,
          userId: { not: LEADER_ID },
          user: { status: UserStatus.active, deletedAt: null },
        },
        orderBy: [{ joinedAt: Prisma.SortOrder.asc }, { id: Prisma.SortOrder.asc }],
        select: { userId: true },
      });
      expect(memberUpdate).toHaveBeenCalledWith({
        where: { groupId_userId: { groupId: GROUP.id, userId: NEXT_ID } },
        data: { role: GroupMemberRole.leader },
      });
      expect(groupUpdate).toHaveBeenCalledWith({ where: { id: GROUP.id }, data: { leaderId: NEXT_ID } });
      // a promotion never archives the group.
      expect(groupUpdate).not.toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: GroupStatus.archived } }),
      );
    });

    // the default message says why the person became the leader.
    it('tells the new leader with the default message', async () => {
      await service.promoteNextLeader(tx, GROUP, LEADER_ID);

      expect(notificationsCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: NEXT_ID,
          type: NOTIFICATION_TYPES.BECAME_LEADER,
          payload: expect.objectContaining({
            message: 'You are now the leader of Graph Theory Prep, because the previous leader stepped down',
          }),
        }),
        tx,
      );
    });

    // a caller (the admin code in week 10) may give its own message.
    it('uses a message given by the caller', async () => {
      await service.promoteNextLeader(tx, GROUP, LEADER_ID, 'A custom reason');

      expect(notificationsCreate).toHaveBeenCalledWith(
        expect.objectContaining({ payload: expect.objectContaining({ message: 'A custom reason' }) }),
        tx,
      );
    });

    // nobody is left: the group is archived, and no new leader is named.
    it('archives the group when nobody is left to promote', async () => {
      memberFindFirst.mockResolvedValue(null);

      const result = await service.promoteNextLeader(tx, GROUP, LEADER_ID);

      expect(result).toEqual({ newLeaderId: null, archived: true });
      expect(groupUpdate).toHaveBeenCalledWith({ where: { id: GROUP.id }, data: { status: GroupStatus.archived } });
      // no leader change and no became_leader notification.
      expect(memberUpdate).not.toHaveBeenCalled();
      expect(notificationsCreate).not.toHaveBeenCalled();
      // with no pending requests, nothing is rejected.
      expect(requestUpdateMany).not.toHaveBeenCalled();
    });

    // an archived group answers every pending request, so no student waits forever (decision 11).
    it('rejects the pending requests of an archived group and tells each student', async () => {
      memberFindFirst.mockResolvedValue(null);
      requestFindMany.mockResolvedValue([
        { id: 40, userId: STUDENT_ID },
        { id: 41, userId: SECOND_STUDENT_ID },
      ]);

      await service.promoteNextLeader(tx, GROUP, LEADER_ID);

      expect(requestFindMany).toHaveBeenCalledWith({
        where: { groupId: GROUP.id, status: JoinRequestStatus.pending },
        select: { id: true, userId: true },
      });
      // reviewed_by stays empty, because the system answered and not a leader.
      expect(requestUpdateMany).toHaveBeenCalledWith({
        where: { id: { in: [40, 41] }, status: JoinRequestStatus.pending },
        data: {
          status: JoinRequestStatus.rejected,
          reviewNote: GROUP_ARCHIVED_REVIEW_NOTE,
          reviewedAt: expect.any(Date),
          reviewedBy: null,
        },
      });
      expect(notificationsCreate).toHaveBeenCalledTimes(2);
      expect(notificationsCreate).toHaveBeenCalledWith(
        {
          userId: STUDENT_ID,
          type: NOTIFICATION_TYPES.JOIN_REQUEST_REJECTED,
          payload: {
            group_id: GROUP.id,
            group_title: GROUP.title,
            message: 'Your request to join Graph Theory Prep was not accepted. Reason: This group was archived',
            related_id: 40,
          },
        },
        tx,
      );
      expect(notificationsCreate).toHaveBeenCalledWith(
        expect.objectContaining({ userId: SECOND_STUDENT_ID, payload: expect.objectContaining({ related_id: 41 }) }),
        tx,
      );
    });
  });
});
