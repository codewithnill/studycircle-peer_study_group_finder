// borrows "Injectable" and the errors: 400, 409, and 401.
import { BadRequestException, ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
// borrows the reader of backend/.env.
import { ConfigService } from '@nestjs/config';
// borrows bcrypt, which scrambles and checks passwords.
import bcrypt from 'bcrypt';
// borrows the fixed role and account state words.
import { Role, UserStatus } from '../generated/prisma/client';
// borrows the sender of emails.
import { MailService } from '../mail/mail.service';
// borrows the shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// borrows the service that reads the users table.
import { UsersService } from '../users/users.service';
// borrows the live chat door, to close open connections.
import { ChatRoomsService } from '../chat/chat-rooms.service';
// borrows the texts of the two emails.
import { confirmEmailMail, emailChangeNoticeMail } from './account-mails';
// borrows the shared sentences.
import {
  LINK_NOT_VALID_MESSAGE,
  SAME_EMAIL_MESSAGE,
  SAME_PASSWORD_MESSAGE,
  WRONG_CURRENT_PASSWORD_MESSAGE,
} from './auth.constants';
// borrows the bcrypt cost, the "email taken" sentence, and the shape of the two tokens.
import { BCRYPT_ROUNDS, EMAIL_TAKEN_MESSAGE, RefreshResult } from './auth.service';
// borrows the "please log in" sentence.
import { UNAUTHENTICATED_MESSAGE } from './guards/jwt-auth.guard';
// borrows the token helpers for the emailed link.
import { hashOneTimeToken, newOneTimeToken } from './one-time-token';
// borrows the maker of login tokens.
import { TokenService } from './token.service';

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// password change and email change. it keeps the account, and so the study groups, in the owner's hands.
export class AccountSecurityService {
  // writes short lines to the server log, marked with the class name.
  private readonly logger = new Logger(AccountSecurityService.name);

  // the constructor receives the helpers from nestjs.
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly tokens: TokenService,
    private readonly mail: MailService,
    private readonly rooms: ChatRoomsService,
    private readonly config: ConfigService,
  ) {}

  // changes the password and gives new login tokens for the device that asked.
  async changePassword(userId: number, role: Role, currentPassword: string, newPassword: string, currentRefreshToken?: string): Promise<RefreshResult> {
    const user = await this.checkCurrentPassword(userId, currentPassword);
    if (newPassword === currentPassword) {
      throw new BadRequestException(SAME_PASSWORD_MESSAGE);
    }

    // both slow or random steps happen before the transaction.
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    const refreshToken = this.tokens.generateRefreshToken();
    // this device keeps its "remember me" choice. it is read before the old tokens are deleted.
    // without a matching token the answer is "no", which is the safer one.
    const current = currentRefreshToken
      ? await this.prisma.refreshToken.findFirst({
          where: { userId, tokenHash: this.tokens.hashRefreshToken(currentRefreshToken) },
          select: { rememberMe: true },
        })
      : null;
    const rememberMe = current?.rememberMe ?? false;

    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      // the old hash is part of the filter, so of two changes at the same moment only one wins.
      const { count } = await tx.user.updateMany({
        where: { id: userId, passwordHash: user.passwordHash, deletedAt: null },
        data: { passwordHash },
      });
      if (count === 0) {
        throw new BadRequestException(WRONG_CURRENT_PASSWORD_MESSAGE);
      }
      // safety: every old login ends, and waiting reset links and email changes are cancelled.
      await tx.refreshToken.deleteMany({ where: { userId } });
      await tx.passwordResetToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } });
      await tx.emailChangeToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } });
      // this device gets a fresh login, saved as a hash only.
      await tx.refreshToken.create({
        data: {
          userId,
          tokenHash: this.tokens.hashRefreshToken(refreshToken),
          expiresAt: this.tokens.refreshTokenExpiresAt(rememberMe),
          rememberMe,
        },
      });
    });

    this.rooms.disconnectUser(userId);
    return { accessToken: await this.tokens.signAccessToken(userId, role), refreshToken, rememberMe };
  }

  // step 1 of an email change: a link goes to the new address, and a notice goes to the old one.
  async requestEmailChange(userId: number, newEmail: string, currentPassword: string): Promise<null> {
    const user = await this.checkCurrentPassword(userId, currentPassword);
    // saved addresses are lowercase, so the new one is made lowercase too.
    const email = newEmail.trim().toLowerCase();
    if (email === user.email) {
      throw new BadRequestException(SAME_EMAIL_MESSAGE);
    }
    // register already tells whether an address is taken, so this gives nothing new away.
    if (await this.users.isEmailTaken(email)) {
      throw new ConflictException(EMAIL_TAKEN_MESSAGE);
    }

    const { token, tokenHash, expiresAt } = newOneTimeToken();
    // only the newest request stays usable.
    await this.prisma.$transaction([
      this.prisma.emailChangeToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } }),
      this.prisma.emailChangeToken.create({ data: { userId, newEmail: email, tokenHash, expiresAt } }),
    ]);

    const base = (this.config.get<string>('FRONTEND_URL') ?? '').replace(/\/+$/, '');
    // the notice goes first. a failed notice must not stop the change, so it is only logged.
    await this.mail.sendTo(emailChangeNoticeMail(user.email, user.name)).catch(() => {
      this.logger.warn('the email change notice could not be sent');
    });
    // a failed confirm email gives 503, so the person knows that nothing will arrive.
    await this.mail.sendTo(confirmEmailMail(email, user.name, `${base}/confirm-email-change?token=${token}`));
    return null;
  }

  // says whether an email change link still works. it only reads, so the link stays usable.
  async checkEmailChangeLink(token: string): Promise<null> {
    const link = await this.prisma.emailChangeToken.findFirst({
      where: { tokenHash: hashOneTimeToken(token), usedAt: null, expiresAt: { gt: new Date() }, user: { status: UserStatus.active, deletedAt: null } },
      select: { userId: true },
    });
    if (!link) {
      throw new BadRequestException(LINK_NOT_VALID_MESSAGE);
    }
    return null;
  }

  // step 2: the link from the new address was used, so the address changes now.
  async confirmEmailChange(token: string): Promise<null> {
    const tokenHash = hashOneTimeToken(token);
    let userId: number;

    try {
      userId = await this.prisma.$transaction(async (tx) => {
        const now = new Date();
        // safety: checking and using the link is one query, so it works only once.
        const { count } = await tx.emailChangeToken.updateMany({
          where: { tokenHash, usedAt: null, expiresAt: { gt: now }, user: { status: UserStatus.active, deletedAt: null } },
          data: { usedAt: now },
        });
        if (count === 0) {
          throw new BadRequestException(LINK_NOT_VALID_MESSAGE);
        }

        const row = await tx.emailChangeToken.findUniqueOrThrow({
          where: { tokenHash },
          select: { userId: true, newEmail: true },
        });
        await tx.user.update({ where: { id: row.userId }, data: { email: row.newEmail } });
        // safety: every login ends. reset links sent to the old address stop working.
        await tx.refreshToken.deleteMany({ where: { userId: row.userId } });
        await tx.passwordResetToken.updateMany({ where: { userId: row.userId, usedAt: null }, data: { usedAt: now } });
        return row.userId;
      });
    } catch (error) {
      // "P2002" means that another account took the address while the link was waiting.
      if ((error as { code?: unknown }).code === 'P2002') {
        throw new ConflictException(EMAIL_TAKEN_MESSAGE);
      }
      throw error;
    }

    this.rooms.disconnectUser(userId);
    return null;
  }

  // gives the account when the current password is right.
  private async checkCurrentPassword(userId: number, currentPassword: string) {
    const user = await this.users.findSecretsById(userId);
    // the account can disappear between the login check and this line.
    if (!user) {
      throw new UnauthorizedException(UNAUTHENTICATED_MESSAGE);
    }
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new BadRequestException(WRONG_CURRENT_PASSWORD_MESSAGE);
    }
    return user;
  }
}
