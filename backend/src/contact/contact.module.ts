// borrows "Module", the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// borrows the module that can send email.
import { MailModule } from '../mail/mail.module';
// borrows the route holder and the class that does the work.
import { ContactController } from './contact.controller';
import { ContactService } from './contact.service';

// "@Module()" lists the parts of the contact feature. the database module is global, so it is not listed.
@Module({
  imports: [MailModule],
  controllers: [ContactController],
  providers: [ContactService],
})
// the contact module.
export class ContactModule {}
