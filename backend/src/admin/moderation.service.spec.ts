// imports the error types the service is expected to throw.
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
// imports the types of the helpers, because fakes stand in for them.
import { ChatRoomsService } from '../chat/chat-rooms.service';
import { LeadershipService } from '../groups/leadership.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
// imports the service under test.
import { ModerationService } from './moderation.service';

// "describe" groups the tests of the admin changes.
describe('ModerationService', () => {
  // the fake transaction client. "jest.fn()" is a pretend function that remembers its calls.
  const tx = {
    user: { findFirst: jest.fn(), update: jest.fn() },
    refreshToken: { updateMany: jest.fn() },
    group: { findFirst: jest.fn(), findMany: jest.fn(), update: jest.fn() },
    groupMember: { updateMany: jest.fn(), findMany: jest.fn() },
    joinRequest: { updateMany: jest.fn() },
    studySession: { updateMany: jest.fn() },
    message: { findFirst: jest.fn(), update: jest.fn() },
    groupPost: { updateMany: jest.fn() },
    groupFile: { updateMany: jest.fn() },
    adminAction: { create: jest.fn(), findFirst: jest.fn() },
  };
  // the fake database runs the work at once with the fake client.
  const prisma = { $transaction: jest.fn((work: (client: typeof tx) => unknown) => work(tx)) };
  // the fake helpers.
  const leadership = { lockGroup: jest.fn(), promoteNextLeader: jest.fn(), rejectPendingRequests: jest.fn() };
  const notifications = { createMany: jest.fn() };
  const rooms = { disconnectUser: jest.fn(), closeGroupRoom: jest.fn(), announceMessageDeleted: jest.fn() };
  // the service under test, built on the fakes.
  const service = new ModerationService(
    prisma as unknown as PrismaService,
    leadership as unknown as LeadershipService,
    notifications as unknown as NotificationsService,
    rooms as unknown as ChatRoomsService,
  );
  // one active group led by person 5.
  const group = { id: 3, title: 'Club', status: 'active', leaderId: 5, isFlagged: false };
  // checks that a log row with this action word was written.
  const expectLogged = (action: string) =>
    expect(tx.adminAction.create).toHaveBeenCalledWith({ data: expect.objectContaining({ action }) });

  // runs before every test.
  beforeEach(() => {
    // forgets old calls.
    jest.clearAllMocks();
    // an active student who leads one group with one other member.
    tx.user.findFirst.mockResolvedValue({ role: 'student', status: 'active' });
    tx.group.findMany.mockResolvedValue([{ id: 3 }]);
    tx.group.findFirst.mockResolvedValue(group);
    tx.groupMember.findMany.mockResolvedValue([{ userId: 6 }]);
    leadership.lockGroup.mockResolvedValue(group);
  });

  it('suspends: cancels tokens, passes leadership on, logs, then cuts the chat', async () => {
    await service.suspendUser(1, 5, 'spam');
    expect(tx.refreshToken.updateMany).toHaveBeenCalled();
    expect(leadership.promoteNextLeader).toHaveBeenCalledWith(tx, group, 5);
    expectLogged('suspended_user');
    expect(rooms.disconnectUser).toHaveBeenCalledWith(5);
  });

  it('refuses to suspend an admin, a missing person, or a suspended person', async () => {
    tx.user.findFirst.mockResolvedValue({ role: 'admin', status: 'active' });
    await expect(service.suspendUser(1, 1, 'x')).rejects.toThrow(ForbiddenException);
    tx.user.findFirst.mockResolvedValue(null);
    await expect(service.suspendUser(1, 9, 'x')).rejects.toThrow(NotFoundException);
    tx.user.findFirst.mockResolvedValue({ role: 'student', status: 'suspended' });
    await expect(service.suspendUser(1, 5, 'x')).rejects.toThrow(ConflictException);
    expect(rooms.disconnectUser).not.toHaveBeenCalled();
  });

  it('unsuspends only a suspended account', async () => {
    await expect(service.unsuspendUser(1, 5)).rejects.toThrow(ConflictException);
    tx.user.findFirst.mockResolvedValue({ role: 'student', status: 'suspended' });
    // one group with a free place. "Once" means only the next call gets this answer.
    tx.groupMember.findMany.mockResolvedValueOnce([
      { group: { title: 'Club', maxSize: 5, _count: { members: 4 } } },
    ]);
    await expect(service.unsuspendUser(1, 5)).resolves.toEqual({ id: 5, status: 'active' });
  });

  it('keeps the account suspended when one of its groups is full', async () => {
    tx.user.findFirst.mockResolvedValue({ role: 'student', status: 'suspended' });
    tx.groupMember.findMany.mockResolvedValueOnce([
      { group: { title: 'Open', maxSize: 5, _count: { members: 2 } } },
      { group: { title: 'Full', maxSize: 2, _count: { members: 2 } } },
    ]);
    // only the full group is named.
    await expect(service.unsuspendUser(1, 5)).rejects.toThrow('these groups are full: "Full".');
    // nothing is changed and nothing is logged.
    expect(tx.user.update).not.toHaveBeenCalled();
    expect(tx.adminAction.create).not.toHaveBeenCalled();
  });

  it('soft deletes: frees seats and cancels waiting requests', async () => {
    await service.deleteUser(1, 5, 'fake');
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 5 },
      // the real address is freed, so it can be used for a new account.
      data: { deletedAt: expect.any(Date), email: 'deleted-5@deleted.invalid' },
    });
    expect(tx.groupMember.updateMany).toHaveBeenCalled();
    expect(tx.joinRequest.updateMany).toHaveBeenCalled();
    expectLogged('deleted_user');
  });

  it('removes a group and saves the old status', async () => {
    await service.removeGroup(1, 3, 'spam');
    expect(leadership.rejectPendingRequests).toHaveBeenCalled();
    expect(tx.studySession.updateMany).toHaveBeenCalled();
    expect(notifications.createMany).toHaveBeenCalled();
    expect(tx.adminAction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ details: { reason: 'spam', previous_status: 'active' } }),
    });
    expect(rooms.closeGroupRoom).toHaveBeenCalledWith(3);
  });

  it('restores as "closed" when no old status was saved', async () => {
    tx.group.findFirst.mockResolvedValue({ ...group, status: 'removed' });
    tx.adminAction.findFirst.mockResolvedValue(null);
    tx.user.findFirst.mockResolvedValue({ id: 5 });
    await service.restoreGroup(1, 3);
    expect(tx.group.update).toHaveBeenCalledWith({ where: { id: 3 }, data: { status: 'closed' } });
    expect(leadership.promoteNextLeader).not.toHaveBeenCalled();
    expectLogged('restored_group');
  });

  it('refuses a flag that is already set or already off', async () => {
    await expect(service.setFlag(1, 3, false)).rejects.toThrow(ConflictException);
    tx.group.findFirst.mockResolvedValue({ ...group, isFlagged: true });
    await expect(service.setFlag(1, 3, true, 'x')).rejects.toThrow(ConflictException);
  });

  it('does not log content that is already deleted', async () => {
    tx.message.findFirst.mockResolvedValue(null);
    tx.groupPost.updateMany.mockResolvedValue({ count: 0 });
    await service.removeContentInTx(tx as never, 1, 'message', 1n, 'x');
    await service.removeContentInTx(tx as never, 1, 'post', 1n, 'x');
    expect(tx.adminAction.create).not.toHaveBeenCalled();
  });
});
