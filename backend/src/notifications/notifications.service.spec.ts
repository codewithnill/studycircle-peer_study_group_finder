// import: the type of the client inside a transaction, so the fake transaction can be passed in.
import { Prisma } from '../generated/prisma/client';
// import: the database connection type. a small fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// import: the fixed notification words, so the test never types them by hand.
import { NOTIFICATION_TYPES } from '../common/constants/notification-types';
// import: the service under test and the shape of its input.
import { NewNotification, NotificationsService } from './notifications.service';

// "describe" groups the tests for one thing. here: the notification service.
describe('NotificationsService', () => {
  // a sample notification, used by every test.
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

  // the normal connection's fake "create" and "createMany", each kept in its own variable (lint rule "unbound-method").
  let prismaCreate: jest.Mock;
  let prismaCreateMany: jest.Mock;
  // the service under test.
  let service: NotificationsService;

  // "beforeEach" runs before every test, so each test starts with clean fakes.
  beforeEach(() => {
    prismaCreate = jest.fn().mockResolvedValue({});
    prismaCreateMany = jest.fn().mockResolvedValue({ count: 2 });
    const prisma = {
      notification: { create: prismaCreate, createMany: prismaCreateMany },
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
});
