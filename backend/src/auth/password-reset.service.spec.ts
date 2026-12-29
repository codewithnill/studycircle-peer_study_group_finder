// borrows the 400 error that the service is expected to throw.
import { BadRequestException } from '@nestjs/common';
// borrows bcrypt, to make a scrambled old password for one test.
import bcrypt from 'bcrypt';
// borrows only types, because fakes stand in for these classes.
import type { ConfigService } from '@nestjs/config';
import type { ChatRoomsService } from '../chat/chat-rooms.service';
import type { MailService } from '../mail/mail.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { UsersService } from '../users/users.service';
// borrows the service under test.
import { PasswordResetService } from './password-reset.service';

// "describe" groups the tests of forgot and reset password. no database and no email are used.
describe('PasswordResetService', () => {
  const resetTable = { findFirst: jest.fn(), updateMany: jest.fn(), create: jest.fn(), findUniqueOrThrow: jest.fn() };
  const tx = {
    passwordResetToken: resetTable,
    user: { update: jest.fn() },
    refreshToken: { deleteMany: jest.fn() },
    emailChangeToken: { updateMany: jest.fn() },
  };
  // the service uses both forms of a transaction: a list of queries and a function.
  const prisma = {
    ...tx,
    $transaction: jest.fn((work: unknown) =>
      typeof work === 'function' ? (work as (client: typeof tx) => unknown)(tx) : Promise.all(work as unknown[]),
    ),
  };
  const users = { findActiveByEmail: jest.fn() };
  const mail = { sendTo: jest.fn() };
  const rooms = { disconnectUser: jest.fn() };
  // a trailing slash, to check that the link does not get two.
  const config = { get: () => 'http://localhost:3001/' };
  const service = new PasswordResetService(
    prisma as unknown as PrismaService,
    users as unknown as UsersService,
    mail as unknown as MailService,
    rooms as unknown as ChatRoomsService,
    config as unknown as ConfigService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends nothing for an unknown email', async () => {
    users.findActiveByEmail.mockResolvedValue(null);
    await service.sendResetLink('nobody@example.com');
    expect(resetTable.create).not.toHaveBeenCalled();
    expect(mail.sendTo).not.toHaveBeenCalled();
  });

  it('cancels older links, saves a hash, and mails the link', async () => {
    users.findActiveByEmail.mockResolvedValue({ id: 3, name: 'Anika', email: 'anika@example.com' });
    await service.sendResetLink('anika@example.com');

    expect(resetTable.updateMany).toHaveBeenCalledWith({ where: { userId: 3, usedAt: null }, data: { usedAt: expect.any(Date) } });
    const sent = mail.sendTo.mock.calls[0][0] as { to: string; text: string };
    expect(sent.to).toBe('anika@example.com');
    const token = /http:\/\/localhost:3001\/reset-password\?token=([\w-]+)/.exec(sent.text)![1];
    expect(resetTable.create.mock.calls[0][0].data.tokenHash).not.toBe(token);
  });

  it('answers at once, even when the email fails', async () => {
    users.findActiveByEmail.mockRejectedValue(new Error('down'));
    expect(service.requestReset('anika@example.com')).toBeNull();
    // gives the background work a moment to fail. the failure must be caught.
    await new Promise((done) => setImmediate(done));
  });

  it('accepts a working link without using it up, and refuses a dead one', async () => {
    resetTable.findFirst.mockResolvedValueOnce({ userId: 3 });
    await expect(service.checkResetLink('good')).resolves.toBeNull();
    resetTable.findFirst.mockResolvedValueOnce(null);
    await expect(service.checkResetLink('used')).rejects.toThrow(BadRequestException);
    expect(resetTable.updateMany).not.toHaveBeenCalled();
  });

  it('refuses a link that changes no row, and saves nothing', async () => {
    resetTable.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.resetPassword('bad', 'Correct-horse-9')).rejects.toThrow(BadRequestException);
    expect(tx.user.update).not.toHaveBeenCalled();
    expect(rooms.disconnectUser).not.toHaveBeenCalled();
  });

  it('refuses the old password, and keeps the link usable', async () => {
    // the fake link belongs to a person whose password is already this one. 4 is the fastest cost, enough for a test.
    const passwordHash = await bcrypt.hash('Correct-horse-9', 4);
    resetTable.findFirst.mockResolvedValueOnce({ user: { passwordHash } });

    await expect(service.resetPassword('good', 'Correct-horse-9')).rejects.toThrow('must be different');
    // nothing was marked as used and nothing was saved.
    expect(resetTable.updateMany).not.toHaveBeenCalled();
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it('saves a hashed password, ends every login, and closes the chat', async () => {
    resetTable.updateMany.mockResolvedValue({ count: 1 });
    resetTable.findUniqueOrThrow.mockResolvedValue({ userId: 3 });
    await service.resetPassword('good', 'Correct-horse-9');

    expect(tx.user.update.mock.calls[0][0].data.passwordHash).not.toBe('Correct-horse-9');
    expect(tx.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { userId: 3 } });
    expect(tx.emailChangeToken.updateMany).toHaveBeenCalled();
    expect(rooms.disconnectUser).toHaveBeenCalledWith(3);
  });
});
