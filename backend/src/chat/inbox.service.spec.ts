// borrows the 404 error that the service is expected to throw.
import { ConflictException, NotFoundException } from '@nestjs/common';
// borrows only types, because fakes stand in for these classes.
import type { PrismaService } from '../prisma/prisma.service';
import type { ChatRoomsService } from './chat-rooms.service';
// borrows the service under test.
import { InboxService } from './inbox.service';
import type { MessagesService } from './messages.service';

// "describe" groups the tests of the inbox service. no database is used.
describe('InboxService', () => {
  const prisma = {
    group: { findFirst: jest.fn() },
    groupMember: { findMany: jest.fn(), updateMany: jest.fn() },
    message: { findFirst: jest.fn(), groupBy: jest.fn() },
  };
  const messages = { findReadableGroup: jest.fn() };
  const rooms = { emitToUsers: jest.fn(), onMessageDeleted: jest.fn() };
  const service = new InboxService(
    prisma as unknown as PrismaService,
    messages as unknown as MessagesService,
    rooms as unknown as ChatRoomsService,
  );
  const message = { id: '5', group_id: 2, body: 'hi', author: { id: 1, name: 'A' }, created_at: 'now' };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('asks the database nothing more for a person with no group', async () => {
    prisma.groupMember.findMany.mockResolvedValue([]);
    await expect(service.countUnread(3)).resolves.toEqual({ unreadCount: 0 });
    expect(prisma.message.groupBy).not.toHaveBeenCalled();
  });

  it('leaves muted chats out of the header number', async () => {
    prisma.groupMember.findMany.mockResolvedValue([{ groupId: 2, mutedAt: new Date() }]);
    await expect(service.countUnread(3)).resolves.toEqual({ unreadCount: 0 });
    expect(prisma.message.groupBy).not.toHaveBeenCalled();
  });

  it('marks a chat as unread with a flag', async () => {
    messages.findReadableGroup.mockResolvedValue({ id: 2 });
    prisma.message.findFirst.mockResolvedValue({ id: 9n });
    prisma.groupMember.updateMany.mockResolvedValue({ count: 1 });
    await expect(service.markUnread(2, 3)).resolves.toEqual({ groupId: 2, unreadCount: 1 });
    expect(prisma.groupMember.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { markedUnread: true } }));
  });

  it('counts a chat that was marked by hand as one', async () => {
    prisma.groupMember.findMany.mockResolvedValue([{ groupId: 2, joinedAt: new Date(), lastReadMessageId: 9n, markedUnread: true }]);
    prisma.message.groupBy.mockResolvedValue([]);
    await expect(service.countUnread(3)).resolves.toEqual({ unreadCount: 1 });
  });

  it('refuses "unread" for an empty chat', async () => {
    messages.findReadableGroup.mockResolvedValue({ id: 2 });
    prisma.message.findFirst.mockResolvedValue(null);
    await expect(service.markUnread(2, 3)).rejects.toThrow(ConflictException);
  });

  it('refuses a fourth pinned chat', async () => {
    messages.findReadableGroup.mockResolvedValue({ id: 9 });
    const joinedAt = new Date('2026-01-01');
    prisma.groupMember.findMany.mockResolvedValue([1, 2, 3].map((groupId) => ({ groupId, joinedAt, pinnedAt: new Date() })));
    await expect(service.setPinned(9, 3, true)).rejects.toThrow(ConflictException);
    expect(prisma.groupMember.updateMany).not.toHaveBeenCalled();
  });

  it('refuses to mute a chat that the person cannot read', async () => {
    messages.findReadableGroup.mockResolvedValue(null);
    await expect(service.setMuted(2, 3, true)).rejects.toThrow(NotFoundException);
    expect(prisma.groupMember.updateMany).not.toHaveBeenCalled();
  });

  it('refuses to mark a chat that the person cannot read', async () => {
    messages.findReadableGroup.mockResolvedValue(null);
    await expect(service.markRead(2, 3)).rejects.toThrow(NotFoundException);
    expect(prisma.groupMember.updateMany).not.toHaveBeenCalled();
  });

  it('sends no live event when the marker did not move', async () => {
    messages.findReadableGroup.mockResolvedValue({ id: 2 });
    prisma.message.findFirst.mockResolvedValue({ id: 9n });
    prisma.groupMember.updateMany.mockResolvedValue({ count: 0 });
    await service.markRead(2, 3);
    expect(rooms.emitToUsers).not.toHaveBeenCalled();
  });

  it('sends a new message to the active members', async () => {
    prisma.group.findFirst.mockResolvedValue({ title: 'Graphs', members: [{ userId: 1 }, { userId: 3 }] });
    await service.announceNewMessage(message);
    expect(rooms.emitToUsers).toHaveBeenCalledWith([1, 3], 'inbox_message', {
      group_id: 2,
      group_title: 'Graphs',
      message,
    });
  });

  it('never throws when the live update fails', async () => {
    prisma.group.findFirst.mockRejectedValue(new Error('down'));
    await expect(service.announceNewMessage(message)).resolves.toBeUndefined();
  });

  it('asks to hear about deleted messages at start', () => {
    service.onModuleInit();
    expect(rooms.onMessageDeleted).toHaveBeenCalled();
  });
});
