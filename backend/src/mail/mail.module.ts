// borrows "Module", the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// borrows the reader of backend/.env.
import { ConfigService } from '@nestjs/config';
// borrows the function of the nodemailer library that builds a mail transport.
import { createTransport } from 'nodemailer';
// borrows the shared name and time limits.
import { MAIL_CONNECT_TIMEOUT_MS, MAIL_SOCKET_TIMEOUT_MS, MAIL_TRANSPORT } from './mail.constants';
// borrows the service that sends.
import { MailService } from './mail.service';
// borrows the sender that uses a google script over https.
import { createScriptTransport } from './script-transport';

// "@Module()" lists what this module creates and what other modules may use.
@Module({
  providers: [
    {
      // builds the transport once, when the app starts. building it does not connect to gmail yet.
      provide: MAIL_TRANSPORT,
      // "inject" lists what the function below needs.
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        // a host that blocks the mail ports uses the google script instead of smtp.
        const scriptUrl = config.get<string>('MAIL_SCRIPT_URL');
        const scriptSecret = config.get<string>('MAIL_SCRIPT_SECRET');
        if (scriptUrl && scriptSecret) {
          return createScriptTransport(scriptUrl, scriptSecret);
        }
        const user = config.get<string>('MAIL_USER');
        // google shows an app password in four groups with spaces. the spaces are not part of it.
        const pass = config.get<string>('MAIL_APP_PASSWORD')?.replace(/\s+/g, '');
        // a missing value gives null, and the mail service then answers 503.
        if (!user || !pass) {
          return null;
        }
        return createTransport({
          // gmail's sending server. port 465 encrypts the connection from the first byte.
          host: 'smtp.gmail.com',
          port: 465,
          secure: true,
          // safety: the app password comes only from backend/.env. it is never written in code.
          auth: { user, pass },
          connectionTimeout: MAIL_CONNECT_TIMEOUT_MS,
          greetingTimeout: MAIL_CONNECT_TIMEOUT_MS,
          socketTimeout: MAIL_SOCKET_TIMEOUT_MS,
        });
      },
    },
    MailService,
  ],
  // other modules that import this one can use the mail service.
  exports: [MailService],
})
// the mail module. it holds everything about sending email.
export class MailModule {}
