// borrows "Module", the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// borrows the chat module (to close connections), the mail module, and the users module.
import { ChatModule } from '../chat/chat.module';
import { MailModule } from '../mail/mail.module';
import { UsersModule } from '../users/users.module';
// borrows the auth module, which gives the token service.
import { AuthModule } from './auth.module';
// borrows the parts of this module.
import { AccountController } from './account.controller';
import { AccountSecurityService } from './account-security.service';
import { PasswordResetService } from './password-reset.service';

// "@Module()" lists what this module needs and creates.
// why it is not inside AuthModule: the chat module already imports AuthModule,
// so AuthModule cannot import the chat module back (a circle).
@Module({
  imports: [AuthModule, UsersModule, MailModule, ChatModule],
  controllers: [AccountController],
  providers: [AccountSecurityService, PasswordResetService],
})
// forgot password, password change, and email change.
export class AccountModule {}
