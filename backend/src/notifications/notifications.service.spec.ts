// imports: the 404 error the service throws, so the tests can check the kind of error.
import { NotFoundException } from '@nestjs/common';
// import: the type of the client inside a transaction, so the fake transaction can be passed in, and the sort words.
import { Prisma } from '../generated/prisma/client';
// import: the database connection type. a small fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// import: the fixed notification words, so the test never types them by hand.
import { NOTIFICATION_TYPES } from '../common/constants/notification-types';
// import: the 404 message.
import { NOTIFICATION_NOT_FOUND_MESSAGE } from './notifications.constants';
// import: the service under test and the shape of its input.
import { NewNotification, NotificationsService } from './notifications.service';

// the logged-in person in the reading tests.
const USER_ID = 7;

// fixed times, so the replies are easy to compare.
const CREATED_AT = new Date('2026-12-10T10:00:00.000Z');
const READ_AT = new Date('2026-12-11T09:00:00.000Z');

// builds one stored row as the database would give it.
function storedRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 31,
    type: 'session_created',
    payload: {
      group_id: 12,
      group_title: 'Graph Theory Prep',
      message: 'New session in Graph Theory Prep: Linked list practice',
      related_id: 40,
    },
    readAt: null,
    createdAt: CREATED_AT,
    ...overrides,
  };
}

// the reply shape for the row above.
const VIEW = {
  id: 31,
  type: 'session_created',
  groupId: 12,
  groupTitle: 'Graph Theory Prep',
  message: 'New session in Graph Theory Prep: Linked list practice',
  relatedId: 40,
  isRead: false,
  readAt: null,
  createdAt: CREATED_AT,
};

// "describe" groups the tests for one thing. here: the notification service.
describe('NotificationsService', () => {
  // a sample notification, used by the saving tests.
  const input: NewNotification = {
    userId: 7,
    type: NOTIFICATION_TYPES.JOIN_REQUEST_APPROVED,
    payload: {
      group_id: 12,
      group_title: 'Graph Theory Prep',
      message: 'Your request to join Graph Theory Prep was approved',
      related_id: 40,
    },
  };

  // the row the database should receive for the sample above.
  const expectedRow = {
    data: {
      userId: 7,
      type: 'join_request_approved',
      payload: {
        group_id: 12,
        group_title: 'Graph Theory Prep',
        message: 'Your request to join Graph Theory Prep was approved',
        related_id: 40,
      },
    },
  };

  // every fake function of the normal connection, each kept in its own variable (lint rule "unbound-method").
  let prismaCreate: jest.Mock;
  let prismaCreateMany: jest.Mock;
  let prismaCount: jest.Mock;
  let prismaFindMany: jest.Mock;
  let prismaFindFirst: jest.Mock;
  let prismaFindFirstOrThrow: jest.Mock;
  let prismaUpdateMany: jest.Mock;
  let prismaDeleteMany: jest.Mock;
  // the service under test.
  let service: NotificationsService;

  // "beforeEach" runs before every test, so each test starts with clean fakes.
  beforeEach(() => {
    prismaCreate = jest.fn().mockResolvedValue({});
    prismaCreateMany = jest.fn().mockResolvedValue({ count: 2 });
    prismaCount = jest.fn().mockResolvedValue(0);
    prismaFindMany = jest.fn().mockResolvedValue([]);
    prismaFindFirst = jest.fn().mockResolvedValue(storedRow());
    prismaFindFirstOrThrow = jest.fn().mockResolvedValue(storedRow({ readAt: READ_AT }));
    prismaUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
    prismaDeleteMany = jest.fn();
    const prisma = {
      notification: {
        create: prismaCreate,
        createMany: prismaCreateMany,
        count: prismaCount,
        findMany: prismaFindMany,
        findFirst: prismaFindFirst,
        findFirstOrThrow: prismaFindFirstOrThrow,
        updateMany: prismaUpdateMany,
        deleteMany: prismaDeleteMany,
      },
    } as unknown as PrismaService;
    service = new NotificationsService(prisma);
  });

  describe('create', () => {
    // without a transaction, the row is saved through the normal connection.
    it('saves one row through the normal connection when no transaction is given', async () => {
      await service.create(input);

      expect(prismaCreate).toHaveBeenCalledTimes(1);
      expect(prismaCreate).toHaveBeenCalledWith(expectedRow);
    });

    // with a transaction, the row must be saved inside it, so it rolls back together with the action.
    it('saves the row inside the given transaction, never through the normal connection', async () => {
      const txCreate = jest.fn().mockResolvedValue({});
      const tx = { notification: { create: txCreate } } as unknown as Prisma.TransactionClient;

      await service.create(input, tx);

      expect(txCreate).toHaveBeenCalledWith(expectedRow);
      expect(prismaCreate).not.toHaveBeenCalled();
    });

    // safety: an extra key in the payload must never reach the database.
    it('saves only the four known payload keys', async () => {
      const withExtra = {
        ...input,
        payload: { ...input.payload, secret: 'should not be saved' },
      } as NewNotification;

      await service.create(withExtra);

      expect(prismaCreate).toHaveBeenCalledWith(expectedRow);
    });
  });

  describe('createMany', () => {
    // a second sample for a different person, so the list has two rows.
    const second: NewNotification = {
      userId: 9,
      type: NOTIFICATION_TYPES.SESSION_CREATED,
      payload: {
        group_id: 12,
        group_title: 'Graph Theory Prep',
        message: 'New session in Graph Theory Prep: Linked list practice',
        related_id: 55,
      },
    };

    // every input becomes one row, in one database command, and the count comes back.
    it('saves every row in one command and gives back the count', async () => {
      const count = await service.createMany([input, second]);

      expect(count).toBe(2);
      expect(prismaCreateMany).toHaveBeenCalledTimes(1);
      expect(prismaCreateMany).toHaveBeenCalledWith({
        data: [
          expectedRow.data,
          { userId: 9, type: 'session_created', payload: second.payload },
        ],
      });
    });

    // with a transaction, the rows are saved inside it.
    it('saves the rows inside the given transaction, never through the normal connection', async () => {
      const txCreateMany = jest.fn().mockResolvedValue({ count: 1 });
      const tx = { notification: { createMany: txCreateMany } } as unknown as Prisma.TransactionClient;

      await expect(service.createMany([input], tx)).resolves.toBe(1);

      expect(txCreateMany).toHaveBeenCalledWith({ data: [expectedRow.data] });
      expect(prismaCreateMany).not.toHaveBeenCalled();
    });

    // an empty list needs no database call at all.
    it('makes no database call for an empty list', async () => {
      await expect(service.createMany([])).resolves.toBe(0);

      expect(prismaCreateMany).not.toHaveBeenCalled();
    });

    // safety: an extra key in any payload must never reach the database.
    it('saves only the four known payload keys on every row', async () => {
      const withExtra = { ...second, payload: { ...second.payload, secret: 'x' } } as NewNotification;

      await service.createMany([withExtra]);

      expect(prismaCreateMany).toHaveBeenCalledWith({
        data: [{ userId: 9, type: 'session_created', payload: second.payload }],
      });
    });
  });

  describe('listMine', () => {
    // the bell list: only the person's own rows, the newest first, in the flat reply shape.
    it('gives one page of the person’s own notifications, newest first', async () => {
      prismaCount.mockResolvedValue(1);
      prismaFindMany.mockResolvedValue([storedRow()]);

      const result = await service.listMine(USER_ID, {});

      expect(result.items).toEqual([VIEW]);
      expect(result.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
      expect(prismaCount).toHaveBeenCalledWith({ where: { userId: USER_ID, readAt: undefined } });
      expect(prismaFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: USER_ID, readAt: undefined },
          orderBy: [{ createdAt: Prisma.SortOrder.desc }, { id: Prisma.SortOrder.desc }],
          skip: 0,
          take: 10,
        }),
      );
    });

    // "?unread=true" keeps only the rows with no read time. "false" shows everything.
    it('filters to unread only when unread is "true"', async () => {
      await service.listMine(USER_ID, { unread: 'true' });
      expect(prismaCount).toHaveBeenLastCalledWith({ where: { userId: USER_ID, readAt: null } });

      await service.listMine(USER_ID, { unread: 'false' });
      expect(prismaCount).toHaveBeenLastCalledWith({ where: { userId: USER_ID, readAt: undefined } });
    });

    // safety: an extra key stored in the json never reaches the reply, and a broken payload does not break the list.
    it('copies only the four payload keys and survives a broken payload', async () => {
      prismaCount.mockResolvedValue(2);
      prismaFindMany.mockResolvedValue([
        storedRow({ payload: { ...storedRow().payload, secret: 'x' } }),
        storedRow({ id: 32, payload: ['not', 'an', 'object'], readAt: READ_AT }),
      ]);

      const result = await service.listMine(USER_ID, {});

      expect(result.items[0]).toEqual(VIEW);
      expect(result.items[1]).toEqual({
        ...VIEW,
        id: 32,
        groupId: null,
        groupTitle: null,
        message: '',
        relatedId: null,
        isRead: true,
        readAt: READ_AT,
      });
    });
  });

  describe('countUnread', () => {
    // the badge number counts only the person's unread rows.
    it('counts the unread notifications of the person', async () => {
      prismaCount.mockResolvedValue(4);

      await expect(service.countUnread(USER_ID)).resolves.toEqual({ unreadCount: 4 });
      expect(prismaCount).toHaveBeenCalledWith({ where: { userId: USER_ID, readAt: null } });
    });
  });

  describe('markRead', () => {
    // an unread notification gets a read time, set only while it is still unread.
    it('marks an unread notification as read and gives it back', async () => {
      const result = await service.markRead(31, USER_ID);

      expect(result).toEqual({ ...VIEW, isRead: true, readAt: READ_AT });
      // safety: the user id is in every filter, so only the person's own row can change.
      expect(prismaFindFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 31, userId: USER_ID } }));
      expect(prismaUpdateMany).toHaveBeenCalledWith({
        where: { id: 31, userId: USER_ID, readAt: null },
        data: { readAt: expect.any(Date) },
      });
    });

    // a notification that is already read keeps its first read time, and nothing is written.
    it('changes nothing when the notification is already read', async () => {
      prismaFindFirst.mockResolvedValue(storedRow({ readAt: READ_AT }));

      await expect(service.markRead(31, USER_ID)).resolves.toMatchObject({ isRead: true, readAt: READ_AT });
      expect(prismaUpdateMany).not.toHaveBeenCalled();
    });

    // safety: an unknown id and another person's notification give the same 404.
    it('gives 404 for an unknown id or another person’s notification', async () => {
      prismaFindFirst.mockResolvedValue(null);

      const promise = service.markRead(31, USER_ID);
      await expect(promise).rejects.toThrow(NotFoundException);
      await expect(promise).rejects.toThrow(NOTIFICATION_NOT_FOUND_MESSAGE);
      expect(prismaUpdateMany).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    // the owner is part of the filter, so only an own row can go.
    it('gives 404 when no own row was deleted', async () => {
      prismaDeleteMany.mockResolvedValue({ count: 0 });

      await expect(service.remove(31, USER_ID)).rejects.toThrow(NotFoundException);
      expect(prismaDeleteMany).toHaveBeenCalledWith({ where: { id: 31, userId: USER_ID } });
    });
  });

  describe('markAllRead', () => {
    // every unread row of the person gets a read time in one command, and the count comes back.
    it('marks every unread notification of the person and gives the count', async () => {
      prismaUpdateMany.mockResolvedValue({ count: 5 });

      await expect(service.markAllRead(USER_ID)).resolves.toEqual({ updatedCount: 5 });
      expect(prismaUpdateMany).toHaveBeenCalledWith({
        where: { userId: USER_ID, readAt: null },
        data: { readAt: expect.any(Date) },
      });
    });
  });

  describe('listMine, the student of a join request', () => {
    // the frontend needs the student's id to make the name a link to the profile.
    it('adds actorId to a "join request received" row', async () => {
      const row = storedRow({ type: NOTIFICATION_TYPES.JOIN_REQUEST_RECEIVED });
      const requestFindMany = jest.fn().mockResolvedValue([{ id: 40, userId: 9, groupId: 12 }]);
      const prisma = {
        notification: {
          count: jest.fn().mockResolvedValue(1),
          findMany: jest.fn().mockResolvedValue([row]),
        },
        joinRequest: { findMany: requestFindMany },
      } as unknown as PrismaService;

      const result = await new NotificationsService(prisma).listMine(7, {});

      expect(result.items[0].actorId).toBe(9);
      expect(requestFindMany).toHaveBeenCalledTimes(1);
    });
  });
});
