// borrows "Injectable" (nestjs may create this class), "Logger" (server log), and the 400 error.
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
// borrows the reader of backend/.env.
import { ConfigService } from '@nestjs/config';
// borrows bcrypt, which scrambles a password.
import bcrypt from 'bcrypt';
// borrows the fixed account state words.
import { UserStatus } from '../generated/prisma/client';
// borrows the sender of emails.
import { MailService } from '../mail/mail.service';
// borrows the shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// borrows the service that reads the users table.
import { UsersService } from '../users/users.service';
// borrows the live chat door, to close open connections.
import { ChatRoomsService } from '../chat/chat-rooms.service';
// borrows the text of the reset email.
import { passwordResetMail } from './account-mails';
// borrows the sentences for a bad link and for an unchanged password.
import { LINK_NOT_VALID_MESSAGE, SAME_PASSWORD_MESSAGE } from './auth.constants';
// borrows the bcrypt cost, so every password is hashed the same way.
import { BCRYPT_ROUNDS } from './auth.service';
// borrows the token helpers.
import { hashOneTimeToken, newOneTimeToken } from './one-time-token';

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// "forgot password". it solves a real problem: a student who forgot the password
// can get back to their study groups without help from the team.
export class PasswordResetService {
  // writes short lines to the server log, marked with the class name.
  private readonly logger = new Logger(PasswordResetService.name);

  // the constructor receives the helpers from nestjs.
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly mail: MailService,
    private readonly rooms: ChatRoomsService,
    private readonly config: ConfigService,
  ) {}

  // starts the work and answers at once.
  // safety: the reply never waits for the search or the email, so its speed cannot show whether the account exists.
  requestReset(email: string): null {
    // "void" means: do not wait. "catch" keeps a failure from crashing the server.
    void this.sendResetLink(email).catch(() => {
      // safety: the address is not logged.
      this.logger.error('a password reset email could not be prepared or sent');
    });
    return null;
  }

  // sends a link when a live, active account has this address. otherwise does nothing.
  async sendResetLink(email: string): Promise<void> {
    const user = await this.users.findActiveByEmail(email);
    if (!user) {
      return;
    }

    const { token, tokenHash, expiresAt } = newOneTimeToken();
    // one transaction: the older links stop working and the new one is saved together.
    await this.prisma.$transaction([
      this.prisma.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
      this.prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash, expiresAt } }),
    ]);

    // the link opens a page of the frontend. a trailing slash in the setting is removed.
    const base = (this.config.get<string>('FRONTEND_URL') ?? '').replace(/\/+$/, '');
    await this.mail.sendTo(passwordResetMail(user.email, user.name, `${base}/reset-password?token=${token}`));
  }

  // says whether a reset link still works. it only reads, so the link stays usable.
  async checkResetLink(token: string): Promise<null> {
    const link = await this.prisma.passwordResetToken.findFirst({
      where: { tokenHash: hashOneTimeToken(token), usedAt: null, expiresAt: { gt: new Date() }, user: { status: UserStatus.active, deletedAt: null } },
      select: { userId: true },
    });
    if (!link) {
      throw new BadRequestException(LINK_NOT_VALID_MESSAGE);
    }
    return null;
  }

  // sets a new password with a token from the email.
  async resetPassword(token: string, password: string): Promise<null> {
    // the slow hashing runs first, outside the transaction, so no database lock is held during it.
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const tokenHash = hashOneTimeToken(token);

    // looks up the old scrambled password, only for a link that still works.
    // this happens before the link is marked as used, so a refused try does not waste the link.
    const link = await this.prisma.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() }, user: { status: UserStatus.active, deletedAt: null } },
      select: { user: { select: { passwordHash: true } } },
    });
    // compare() checks a typed password against a scrambled one. a match means nothing would change.
    // safety: an old password may have leaked, so keeping it is refused. only the holder of a good link gets this far.
    if (link && (await bcrypt.compare(password, link.user.passwordHash))) {
      // "errors" names the box, so the page can show the sentence under it.
      throw new BadRequestException({
        message: SAME_PASSWORD_MESSAGE,
        errors: [{ field: 'password', message: SAME_PASSWORD_MESSAGE }],
      });
    }

    const userId = await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      // safety: marking the link as used and checking it is one query, so two requests cannot both use it.
      const { count } = await tx.passwordResetToken.updateMany({
        where: { tokenHash, usedAt: null, expiresAt: { gt: now }, user: { status: UserStatus.active, deletedAt: null } },
        data: { usedAt: now },
      });
      if (count === 0) {
        throw new BadRequestException(LINK_NOT_VALID_MESSAGE);
      }

      const row = await tx.passwordResetToken.findUniqueOrThrow({ where: { tokenHash }, select: { userId: true } });
      await tx.user.update({ where: { id: row.userId }, data: { passwordHash } });
      // safety: every login ends. the rows are deleted, so an old browser that tries to refresh
      // is simply refused and cannot end the next login.
      await tx.refreshToken.deleteMany({ where: { userId: row.userId } });
      // safety: a waiting email change may come from someone who knew the old password, so it is cancelled.
      await tx.emailChangeToken.updateMany({ where: { userId: row.userId, usedAt: null }, data: { usedAt: now } });
      return row.userId;
    });

    // open chat connections close after the change is saved.
    this.rooms.disconnectUser(userId);
    return null;
  }
}
