// borrows "Injectable" (nestjs may create this class) and the 401 error.
import { Injectable, UnauthorizedException } from '@nestjs/common';
// borrows the shared "please log in" sentence.
import { UNAUTHENTICATED_MESSAGE } from '../auth/guards/jwt-auth.guard';
// borrows the service that sends email.
import { MailService } from '../mail/mail.service';
// borrows the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// borrows the helpers that clean text.
import { escapeHtml, toOneLine } from './contact-text';
// borrows the two input shapes.
import { SendContactDto } from './dto/send-contact.dto';
import { SendMemberContactDto } from './dto/send-member-contact.dto';

// who wrote a message, and how sure the server is about it.
interface Sender {
  name: string;
  email: string;
  // a line for the team, for example "visitor (not checked)".
  kind: string;
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// turns a contact form into an email. this solves a real problem: a student who cannot find or manage
// a study group has a direct way to reach the team.
export class ContactService {
  // the constructor receives the database and the mail service.
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  // a message from a visitor. the name and email are what the visitor typed.
  async sendFromVisitor(dto: SendContactDto): Promise<null> {
    // a filled honeypot means a bot. the reply looks like success, so the bot learns nothing.
    if (dto.fax) {
      return null;
    }
    await this.send({ name: dto.name, email: dto.email, kind: 'visitor (name and email not checked)' }, dto);
    return null;
  }

  // a message from a logged-in student.
  async sendFromMember(userId: number, dto: SendMemberContactDto): Promise<null> {
    if (dto.fax) {
      return null;
    }
    // safety: the id comes from the login cookie, and the name and email come from the database.
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    });
    // the account can disappear between the login check and this line.
    if (!user) {
      throw new UnauthorizedException(UNAUTHENTICATED_MESSAGE);
    }
    await this.send({ name: user.name, email: user.email, kind: `logged-in student, account ${userId}` }, dto);
    return null;
  }

  // builds the email and hands it to the mail service.
  private async send(sender: Sender, dto: SendMemberContactDto): Promise<void> {
    // safety: a saved account name is cleaned too, because it also goes into a header.
    const name = toOneLine(sender.name);
    // every new line is written the same way.
    const message = dto.message.replace(/\r\n?/g, '\n');
    const lines = [`From: ${name} <${sender.email}>`, `Sender: ${sender.kind}`];

    await this.mail.sendToTeam({
      replyTo: { name, address: sender.email },
      subject: `[Contact] ${dto.subject}`,
      text: `${lines.join('\n')}\n\n${message}`,
      // safety: every typed value is escaped before it goes into the html.
      // "pre-wrap" keeps the new lines of the message.
      html: `<p>${lines.map(escapeHtml).join('<br>')}</p><hr><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
    });
  }
}
