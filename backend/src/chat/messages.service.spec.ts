// imports: the two nestjs errors the service throws, so the tests can check the kind of error.
import { ConflictException, NotFoundException } from '@nestjs/common';
// import: the fixed words from the schema, so the tests never type a status by hand.
import { GroupMemberStatus, GroupStatus } from '../generated/prisma/client';
// import: the database connection type. a small fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// imports: the service and the payload helper under test.
import { MessagesService, toMessagePayload } from './messages.service';

// the people and the group in the tests.
const MEMBER_ID = 3;
const STRANGER_ID = 9;
const GROUP_ID = 26;
// one fixed time, so the replies are easy to compare.
const SENT_AT = new Date('2026-12-19T10:00:00.000Z');

// "describe" groups the tests for one thing. here: the messages service.
describe('MessagesService', () => {
  // every fake function, each kept in its own variable (lint rule "unbound-method").
  let groupFindFirst: jest.Mock;
  let memberFindFirst: jest.Mock;
  let messageCreate: jest.Mock;
  // the service under test.
  let service: MessagesService;

  // "beforeEach" runs before every test, so each test starts with a fresh, happy-path fake database.
  beforeEach(() => {
    groupFindFirst = jest.fn().mockResolvedValue({ id: GROUP_ID, status: GroupStatus.active });
    // only MEMBER_ID has an active row.
    memberFindFirst = jest
      .fn()
      .mockImplementation(({ where }: { where: { userId: number } }) =>
        Promise.resolve(where.userId === MEMBER_ID ? { id: 100 } : null),
      );
    messageCreate = jest.fn().mockResolvedValue({
      id: 9007n,
      groupId: GROUP_ID,
      body: 'Hello group',
      createdAt: SENT_AT,
      user: { id: MEMBER_ID, name: 'Rafi Sarker' },
    });
    const db = {
      group: { findFirst: groupFindFirst },
      groupMember: { findFirst: memberFindFirst },
      message: { create: messageCreate },
    };
    service = new MessagesService(db as unknown as PrismaService);
  });

  describe('findReadableGroup', () => {
    // an active member of a live group may read it.
    it('gives the group to an active member', async () => {
      await expect(service.findReadableGroup(GROUP_ID, MEMBER_ID)).resolves.toEqual({
        id: GROUP_ID,
        status: GroupStatus.active,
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
      groupFindFirst.mockResolvedValue({ id: GROUP_ID, status: GroupStatus.archived });

      await expect(service.findReadableGroup(GROUP_ID, MEMBER_ID)).resolves.toMatchObject({
        status: GroupStatus.archived,
      });
    });
  });

  describe('createMessage', () => {
    // an active member saves a message. the sender comes from the session, not from the data.
    it('saves the message of an active member and gives it back with the author', async () => {
      const view = await service.createMessage(GROUP_ID, MEMBER_ID, 'Hello group');

      expect(view).toEqual({
        id: 9007n,
        groupId: GROUP_ID,
        body: 'Hello group',
        author: { id: MEMBER_ID, name: 'Rafi Sarker' },
        createdAt: SENT_AT,
      });
      expect(messageCreate).toHaveBeenCalledWith(
        expect.objectContaining({ data: { groupId: GROUP_ID, userId: MEMBER_ID, body: 'Hello group' } }),
      );
    });

    // safety: a non-member gets the group's 404, and nothing is saved.
    it('gives 404 to a non-member and saves nothing', async () => {
      const promise = service.createMessage(GROUP_ID, STRANGER_ID, 'Hi');

      await expect(promise).rejects.toThrow(NotFoundException);
      await expect(promise).rejects.toThrow('This group does not exist');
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
      groupFindFirst.mockResolvedValue({ id: GROUP_ID, status: GroupStatus.archived });
      const promise = service.createMessage(GROUP_ID, MEMBER_ID, 'Hi');

      await expect(promise).rejects.toThrow(ConflictException);
      await expect(promise).rejects.toThrow('Messages cannot be sent in an archived group');
      expect(messageCreate).not.toHaveBeenCalled();
    });

    // a closed group only stops new members from joining. chat still works.
    it('allows messages in a closed group', async () => {
      groupFindFirst.mockResolvedValue({ id: GROUP_ID, status: GroupStatus.closed });

      await expect(service.createMessage(GROUP_ID, MEMBER_ID, 'Hi')).resolves.toMatchObject({ groupId: GROUP_ID });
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
