// borrows the errors that the service is expected to throw.
import { BadRequestException, ConflictException } from '@nestjs/common';
// borrows only types, because fakes stand in for these classes.
import type { ConfigService } from '@nestjs/config';
// borrows bcrypt, to make a real hash of a fake password.
import bcrypt from 'bcrypt';
import type { ChatRoomsService } from '../chat/chat-rooms.service';
import { Role } from '../generated/prisma/client';
import type { MailService } from '../mail/mail.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { UsersService } from '../users/users.service';
// borrows the service under test.
import { AccountSecurityService } from './account-security.service';
import type { TokenService } from './token.service';

// safety: a made-up password that is used only in these tests.
const PASSWORD = 'Correct-horse-9';

// "describe" groups the tests of password change and email change.
describe('AccountSecurityService', () => {
  const tx = {
    user: { updateMany: jest.fn(), update: jest.fn() },
    refreshToken: { deleteMany: jest.fn(), create: jest.fn() },
    passwordResetToken: { updateMany: jest.fn() },
    emailChangeToken: { findFirst: jest.fn(), updateMany: jest.fn(), create: jest.fn(), findUniqueOrThrow: jest.fn() },
  };
  const prisma = {
    ...tx,
    $transaction: jest.fn((work: unknown) =>
      typeof work === 'function' ? (work as (client: typeof tx) => unknown)(tx) : Promise.all(work as unknown[]),
    ),
  };
  const users = { findSecretsById: jest.fn(), isEmailTaken: jest.fn() };
  const tokens = {
    generateRefreshToken: () => 'raw-new',
    hashRefreshToken: (raw: string) => `h:${raw}`,
    refreshTokenExpiresAt: () => new Date('2030-01-01T00:00:00Z'),
    signAccessToken: () => Promise.resolve('access.jwt'),
  };
  const mail = { sendTo: jest.fn() };
  const rooms = { disconnectUser: jest.fn() };
  const config = { get: () => 'http://localhost:3001' };
  const service = new AccountSecurityService(
    prisma as unknown as PrismaService,
    users as unknown as UsersService,
    tokens as unknown as TokenService,
    mail as unknown as MailService,
    rooms as unknown as ChatRoomsService,
    config as unknown as ConfigService,
  );

  let passwordHash: string;
  beforeAll(async () => {
    // a low cost (4) keeps the test fast.
    passwordHash = await bcrypt.hash(PASSWORD, 4);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    users.findSecretsById.mockResolvedValue({ id: 3, name: 'Anika', email: 'anika@example.com', passwordHash });
    users.isEmailTaken.mockResolvedValue(false);
    mail.sendTo.mockResolvedValue(undefined);
    tx.user.updateMany.mockResolvedValue({ count: 1 });
  });

  it('refuses a wrong current password', async () => {
    await expect(service.changePassword(3, Role.student, 'Wrong-horse-9', 'Better-staple-7')).rejects.toThrow(BadRequestException);
    expect(tx.user.updateMany).not.toHaveBeenCalled();
  });

  it('changes the password, ends old logins, and gives a new one', async () => {
    const result = await service.changePassword(3, Role.student, PASSWORD, 'Better-staple-7');

    // no refresh cookie was given, so this device is not remembered.
    expect(result).toEqual({ accessToken: 'access.jwt', refreshToken: 'raw-new', rememberMe: false });
    expect(tx.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { userId: 3 } });
    expect(tx.refreshToken.create.mock.calls[0][0].data.tokenHash).toBe('h:raw-new');
    expect(rooms.disconnectUser).toHaveBeenCalledWith(3);
  });

  it('refuses a taken email and sends nothing', async () => {
    users.isEmailTaken.mockResolvedValue(true);
    await expect(service.requestEmailChange(3, 'rafi@example.com', PASSWORD)).rejects.toThrow(ConflictException);
    expect(mail.sendTo).not.toHaveBeenCalled();
  });

  it('saves a lowercase new address, even when the notice mail fails', async () => {
    mail.sendTo.mockRejectedValueOnce(new Error('down'));
    await service.requestEmailChange(3, 'New@Example.com', PASSWORD);

    expect(tx.emailChangeToken.create.mock.calls[0][0].data.newEmail).toBe('new@example.com');
    expect(mail.sendTo).toHaveBeenCalledTimes(2);
  });

  it('accepts a working email link without using it up, and refuses a dead one', async () => {
    tx.emailChangeToken.findFirst.mockResolvedValueOnce({ userId: 3 });
    await expect(service.checkEmailChangeLink('good')).resolves.toBeNull();
    tx.emailChangeToken.findFirst.mockResolvedValueOnce(null);
    await expect(service.checkEmailChangeLink('used')).rejects.toThrow(BadRequestException);
    expect(tx.emailChangeToken.updateMany).not.toHaveBeenCalled();
  });

  it('turns a unique clash at confirm time into 409', async () => {
    tx.emailChangeToken.updateMany.mockResolvedValue({ count: 1 });
    tx.emailChangeToken.findUniqueOrThrow.mockResolvedValue({ userId: 3, newEmail: 'new@example.com' });
    tx.user.update.mockRejectedValue(Object.assign(new Error('taken'), { code: 'P2002' }));

    await expect(service.confirmEmailChange('token')).rejects.toThrow(ConflictException);
    expect(rooms.disconnectUser).not.toHaveBeenCalled();
  });
});
