// borrows "Injectable" (nestjs may create this class), "Inject" (ask for something by its name),
// "Logger" (write to the server log), and the 503 error ("this service cannot work right now").
import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
// borrows the reader of backend/.env.
import { ConfigService } from '@nestjs/config';
// borrows only the type of a mail transport, to describe it. "import type" adds no running code.
import type { SendMailOptions, Transporter } from 'nodemailer';
// borrows the name of the transport.
import { MAIL_TRANSPORT } from './mail.constants';

// what a caller gives to send one email to the team.
export interface TeamMail {
  // where a "reply" goes: the person who wrote the message.
  replyTo: { name: string; address: string };
  subject: string;
  // the message as plain text, and the same message as html. the mail app picks one.
  text: string;
  html: string;
}

// what a caller gives to send one email to a person.
export interface PersonMail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// sends email. it knows nothing about the contact form, so other features can use it later.
export class MailService {
  // writes warnings to the server log. the client never sees them.
  private readonly logger = new Logger(MailService.name);

  // @Inject() asks nestjs for the transport by name. it is null when the mail settings are missing.
  constructor(
    @Inject(MAIL_TRANSPORT) private readonly transport: Transporter | null,
    private readonly config: ConfigService,
  ) {}

  // sends one email from the platform address to the platform address.
  async sendToTeam(mail: TeamMail): Promise<void> {
    await this.deliver((teamAddress) => ({
      to: teamAddress,
      // the person's address goes only here, so "reply" still reaches them.
      replyTo: mail.replyTo,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    }));
  }

  // sends one email from the platform address to one person, for example a password reset link.
  // safety: "to" must come from the database or from a checked input field, never from free text.
  async sendTo(mail: PersonMail): Promise<void> {
    await this.deliver(() => ({ to: mail.to, subject: mail.subject, text: mail.text, html: mail.html }));
  }

  // the shared part of both sends: the settings check, the sender, and the error handling.
  // "build" receives the platform address and gives back the rest of the email.
  private async deliver(build: (teamAddress: string) => SendMailOptions): Promise<void> {
    // the platform address. it is always the sender.
    const teamAddress = this.config.get<string>('MAIL_USER');

    // no settings means no email can be sent. the app still runs, and only mail features are off.
    if (!this.transport || !teamAddress) {
      this.logger.warn('mail is not set up. add MAIL_USER and MAIL_APP_PASSWORD to backend/.env.');
      throw new ServiceUnavailableException();
    }

    try {
      await this.transport.sendMail({
        // safety: the sender is always the platform address, never a person's address.
        // sending "as" someone else is faking an email, and mail servers treat it as spam.
        from: { name: 'StudyCircle', address: teamAddress },
        ...build(teamAddress),
      });
    } catch (error: unknown) {
      // safety: only the short error code is logged (like EAUTH). the full error can hold the login and the message.
      const code = (error as { code?: unknown }).code;
      this.logger.error(`sending an email failed: ${typeof code === 'string' ? code : 'unknown error'}`);
      // the client gets the general server message, with no mail details.
      throw new ServiceUnavailableException();
    }
  }
}
