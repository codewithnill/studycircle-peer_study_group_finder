// imports: the nestjs errors the service throws, so the tests can check the kind of error.
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
// import: the fixed words from the schema, so the tests never type a status by hand.
import { GroupMemberStatus, GroupStatus, Prisma, UserStatus } from '../generated/prisma/client';
// import: the database connection type. a small fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// import: the cursor page box, to check the type of the history reply.
import { CursorPage } from '../common/pagination/cursor';
// import: the rooms service type. a small fake stands in for it.
import { ChatRoomsService } from './chat-rooms.service';
// imports: the service and the payload helper under test.
import { MessagesService, toMessagePayload } from './messages.service';

// the people and the group in the tests.
const LEADER_ID = 2;
const MEMBER_ID = 3;
const OTHER_MEMBER_ID = 4;
const STRANGER_ID = 9;
const GROUP_ID = 26;
// one fixed time, so the replies are easy to compare.
const SENT_AT = new Date('2026-12-19T10:00:00.000Z');

// builds one fake message row as the database gives it (newest first in a list).
function messageRow(id: bigint, userId: number = MEMBER_ID) {
  return {
    id,
    groupId: GROUP_ID,
    body: `Message ${id}`,
    createdAt: SENT_AT,
    user: { id: userId, name: `User ${userId}` },
  };
}

// runs a promise and gives back the error it throws, so a test can check its kind and its message.
async function caught(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise;
  } catch (error) {
    return error as Error;
  }
  throw new Error('the call worked, but it should have been refused');
}

// "describe" groups the tests for one thing. here: the messages service.
describe('MessagesService', () => {
  // every fake function, each kept in its own variable (lint rule "unbound-method").
  let groupFindFirst: jest.Mock;
  let memberFindFirst: jest.Mock;
  let messageCreate: jest.Mock;
  let messageFindMany: jest.Mock;
  let messageFindFirst: jest.Mock;
  let messageUpdate: jest.Mock;
  let transaction: jest.Mock;
  let announceMessageDeleted: jest.Mock;
  // the service under test.
  let service: MessagesService;

  // "beforeEach" runs before every test, so each test starts with a fresh, happy-path fake database.
  beforeEach(() => {
    groupFindFirst = jest.fn().mockResolvedValue({ id: GROUP_ID, status: GroupStatus.active, leaderId: LEADER_ID });
    // the leader and the two members have active rows. the stranger has none.
    memberFindFirst = jest
      .fn()
      .mockImplementation(({ where }: { where: { userId: number } }) =>
        Promise.resolve([LEADER_ID, MEMBER_ID, OTHER_MEMBER_ID].includes(where.userId) ? { id: 100 } : null),
      );
    messageCreate = jest.fn().mockResolvedValue(messageRow(9007n));
    messageFindMany = jest.fn().mockResolvedValue([]);
    messageFindFirst = jest.fn().mockResolvedValue({ id: 9007n, groupId: GROUP_ID, userId: MEMBER_ID });
    messageUpdate = jest.fn().mockResolvedValue({});
    announceMessageDeleted = jest.fn();

    const db = {
      group: { findFirst: groupFindFirst },
      groupMember: { findFirst: memberFindFirst },
      message: { create: messageCreate, findMany: messageFindMany, findFirst: messageFindFirst, update: messageUpdate },
      $transaction: jest.fn(),
    };
    // the fake transaction runs the work with the same fake database, the way the real one hands over "tx".
    transaction = db.$transaction;
    transaction.mockImplementation((work: (tx: unknown) => Promise<unknown>) => work(db));

    service = new MessagesService(
      db as unknown as PrismaService,
      { announceMessageDeleted } as unknown as ChatRoomsService,
    );
  });

  describe('findReadableGroup', () => {
    // an active member of a live group may read it.
    it('gives the group to an active member', async () => {
      await expect(service.findReadableGroup(GROUP_ID, MEMBER_ID)).resolves.toEqual({
        id: GROUP_ID,
        status: GroupStatus.active,
        leaderId: LEADER_ID,
      });
      // safety: removed and deleted groups are left out, and only an active member row counts.
      expect(groupFindFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: GROUP_ID, deletedAt: null, status: { not: GroupStatus.removed } } }),
      );
      expect(memberFindFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { groupId: GROUP_ID, userId: MEMBER_ID, status: GroupMemberStatus.active } }),
      );
    });

    // safety: a stranger, or a person who left or was removed, gets null.
    it('gives null to a non-member', async () => {
      await expect(service.findReadableGroup(GROUP_ID, STRANGER_ID)).resolves.toBeNull();
    });

    // a removed or deleted group gives null.
    it('gives null for a missing group', async () => {
      groupFindFirst.mockResolvedValue(null);

      await expect(service.findReadableGroup(GROUP_ID, MEMBER_ID)).resolves.toBeNull();
      expect(memberFindFirst).not.toHaveBeenCalled();
    });

    // an archived group stays readable, because its old messages are history.
    it('still gives an archived group, so it stays readable', async () => {
      groupFindFirst.mockResolvedValue({ id: GROUP_ID, status: GroupStatus.archived, leaderId: LEADER_ID });

      await expect(service.findReadableGroup(GROUP_ID, MEMBER_ID)).resolves.toMatchObject({
        status: GroupStatus.archived,
      });
    });
  });

  describe('createMessage', () => {
    // an active member saves a message. the sender comes from the session, not from the data.
    it('saves the message of an active member and gives it back with the author', async () => {
      const view = await service.createMessage(GROUP_ID, MEMBER_ID, 'Message 9007');

      expect(view).toEqual({
        id: 9007n,
        groupId: GROUP_ID,
        body: 'Message 9007',
        author: { id: MEMBER_ID, name: `User ${MEMBER_ID}` },
        createdAt: SENT_AT,
      });
      expect(messageCreate).toHaveBeenCalledWith(
        expect.objectContaining({ data: { groupId: GROUP_ID, userId: MEMBER_ID, body: 'Message 9007' } }),
      );
    });

    // safety: a non-member gets the group's 404, and nothing is saved.
    it('gives 404 to a non-member and saves nothing', async () => {
      const error = await caught(service.createMessage(GROUP_ID, STRANGER_ID, 'Hi'));

      expect(error).toBeInstanceOf(NotFoundException);
      expect(error.message).toBe('This group does not exist');
      expect(messageCreate).not.toHaveBeenCalled();
    });

    // a removed or deleted group gives the same 404.
    it('gives 404 for a missing group', async () => {
      groupFindFirst.mockResolvedValue(null);

      await expect(service.createMessage(GROUP_ID, MEMBER_ID, 'Hi')).rejects.toThrow(NotFoundException);
      expect(messageCreate).not.toHaveBeenCalled();
    });

    // an archived group takes no new messages.
    it('gives 409 in an archived group and saves nothing', async () => {
      groupFindFirst.mockResolvedValue({ id: GROUP_ID, status: GroupStatus.archived, leaderId: LEADER_ID });

      const error = await caught(service.createMessage(GROUP_ID, MEMBER_ID, 'Hi'));

      expect(error).toBeInstanceOf(ConflictException);
      expect(error.message).toBe('Messages cannot be sent in an archived group');
      expect(messageCreate).not.toHaveBeenCalled();
    });

    // a closed group only stops new members from joining. chat still works.
    it('allows messages in a closed group', async () => {
      groupFindFirst.mockResolvedValue({ id: GROUP_ID, status: GroupStatus.closed, leaderId: LEADER_ID });

      await expect(service.createMessage(GROUP_ID, MEMBER_ID, 'Hi')).resolves.toMatchObject({ groupId: GROUP_ID });
    });
  });

  describe('listHistory', () => {
    // the first page: the newest messages, shown oldest first, with a cursor because older messages exist.
    it('gives the newest page oldest first, with next_cursor when older messages exist', async () => {
      // the database gives newest first, and one row more than the page (limit 2 + 1).
      messageFindMany.mockResolvedValue([messageRow(30n), messageRow(29n), messageRow(28n)]);

      const page = await service.listHistory(GROUP_ID, MEMBER_ID, { limit: '2' });

      expect(page).toBeInstanceOf(CursorPage);
      expect(page.items.map((item) => item.id)).toEqual([29n, 30n]);
      expect(page.meta).toEqual({ limit: 2, nextCursor: '29' });
      // safety: deleted messages and hidden authors are filtered out, newest first, one extra row.
      expect(messageFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { groupId: GROUP_ID, deletedAt: null, user: { status: UserStatus.active, deletedAt: null } },
          orderBy: { id: Prisma.SortOrder.desc },
          take: 3,
        }),
      );
    });

    // an older page uses the cursor, and the last page has no next cursor.
    it('reads older messages with before_id and ends with a null cursor', async () => {
      messageFindMany.mockResolvedValue([messageRow(12n), messageRow(11n)]);

      const page = await service.listHistory(GROUP_ID, MEMBER_ID, { beforeId: '13' });

      expect(page.items.map((item) => item.id)).toEqual([11n, 12n]);
      expect(page.meta).toEqual({ limit: 30, nextCursor: null });
      expect(messageFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ id: { lt: 13n } }), take: 31 }),
      );
    });

    // safety: a non-member (including a removed member) gets the group's 404, and nothing is read.
    it('gives 404 to a non-member and reads nothing', async () => {
      const error = await caught(service.listHistory(GROUP_ID, STRANGER_ID, {}));

      expect(error).toBeInstanceOf(NotFoundException);
      expect(error.message).toBe('This group does not exist');
      expect(messageFindMany).not.toHaveBeenCalled();
    });

    // an archived group's history stays readable.
    it('reads the history of an archived group', async () => {
      groupFindFirst.mockResolvedValue({ id: GROUP_ID, status: GroupStatus.archived, leaderId: LEADER_ID });

      await expect(service.listHistory(GROUP_ID, MEMBER_ID, {})).resolves.toBeInstanceOf(CursorPage);
    });
  });

  describe('deleteMessage', () => {
    // the author deletes their own message: a soft delete, then the room is told.
    it('lets the author delete their own message as a soft delete', async () => {
      const result = await service.deleteMessage(9007n, MEMBER_ID);

      expect(result).toEqual({ id: 9007n, deleted: true });
      expect(messageUpdate).toHaveBeenCalledWith({ where: { id: 9007n }, data: { deletedAt: expect.any(Date) } });
      // the check and the change run in one serializable transaction.
      expect(transaction).toHaveBeenCalledWith(expect.any(Function), {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
      // the room is told after the transaction.
      expect(announceMessageDeleted).toHaveBeenCalledWith(GROUP_ID, 9007n);
      expect(transaction.mock.invocationCallOrder[0]).toBeLessThan(announceMessageDeleted.mock.invocationCallOrder[0]);
    });

    // the leader may delete any message in the group.
    it('lets the leader delete a member message', async () => {
      await expect(service.deleteMessage(9007n, LEADER_ID)).resolves.toEqual({ id: 9007n, deleted: true });
    });

    // a member who is not the author gets 403, and nothing changes.
    it('refuses another member with 403', async () => {
      const error = await caught(service.deleteMessage(9007n, OTHER_MEMBER_ID));

      expect(error).toBeInstanceOf(ForbiddenException);
      expect(error.message).toBe('Only the author or the group leader can delete this message');
      expect(messageUpdate).not.toHaveBeenCalled();
      expect(announceMessageDeleted).not.toHaveBeenCalled();
    });

    // safety: a stranger, an unknown or deleted message, and a removed group all get the same 404.
    it('gives the same 404 to a stranger, a missing message, and a missing group', async () => {
      const stranger = await caught(service.deleteMessage(9007n, STRANGER_ID));
      expect(stranger).toBeInstanceOf(NotFoundException);
      expect(stranger.message).toBe('This message does not exist');

      messageFindFirst.mockResolvedValueOnce(null);
      expect((await caught(service.deleteMessage(9007n, MEMBER_ID))).message).toBe('This message does not exist');

      groupFindFirst.mockResolvedValueOnce(null);
      expect((await caught(service.deleteMessage(9007n, MEMBER_ID))).message).toBe('This message does not exist');

      // safety: the message lookup leaves out deleted rows and hidden authors.
      expect(messageFindFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 9007n, deletedAt: null, user: { status: UserStatus.active, deletedAt: null } },
        }),
      );
      expect(messageUpdate).not.toHaveBeenCalled();
    });

    // an archived group's history never changes.
    it('refuses a delete in an archived group with 409', async () => {
      groupFindFirst.mockResolvedValue({ id: GROUP_ID, status: GroupStatus.archived, leaderId: LEADER_ID });

      const error = await caught(service.deleteMessage(9007n, MEMBER_ID));

      expect(error).toBeInstanceOf(ConflictException);
      expect(error.message).toBe('Messages cannot be deleted in an archived group');
      expect(messageUpdate).not.toHaveBeenCalled();
    });
  });

  describe('toMessagePayload', () => {
    // the socket shape has snake_case keys, the id as text, the time as utc text, and no email.
    it('builds the socket shape with the id as text', () => {
      const payload = toMessagePayload({
        id: 9007n,
        groupId: GROUP_ID,
        body: 'Hello group',
        author: { id: MEMBER_ID, name: 'Rafi Sarker' },
        createdAt: SENT_AT,
      });

      expect(payload).toEqual({
        id: '9007',
        group_id: GROUP_ID,
        body: 'Hello group',
        author: { id: MEMBER_ID, name: 'Rafi Sarker' },
        created_at: '2026-12-19T10:00:00.000Z',
      });
    });
  });
});
