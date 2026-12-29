// borrows the 503 error that the service is expected to throw.
import { ServiceUnavailableException } from '@nestjs/common';
// borrows the type of the settings reader, because a fake stands in for it.
import { ConfigService } from '@nestjs/config';
// borrows the type of a mail transport, for the fake.
import type { Transporter } from 'nodemailer';
// borrows the service under test.
import { MailService } from './mail.service';

// "describe" groups the tests of the mail service. no real email is ever sent here.
describe('MailService', () => {
  // the fake settings: only the platform address is read by the service.
  const config = { get: () => 'team@example.com' } as unknown as ConfigService;
  // a pretend send function that remembers its calls.
  const sendMail = jest.fn();
  const transport = { sendMail } as unknown as Transporter;
  // one normal email.
  const mail = {
    replyTo: { name: 'Anika', address: 'anika@example.com' },
    subject: 'Hello',
    text: 'Hi',
    html: '<p>Hi</p>',
  };

  // forgets old calls before every test.
  beforeEach(() => {
    sendMail.mockReset();
    sendMail.mockResolvedValue({});
  });

  it('sends from the platform address, with the person only in reply-to', async () => {
    await new MailService(transport, config).sendToTeam(mail);
    expect(sendMail).toHaveBeenCalledWith({
      from: { name: 'StudyCircle', address: 'team@example.com' },
      to: 'team@example.com',
      replyTo: mail.replyTo,
      subject: 'Hello',
      text: 'Hi',
      html: '<p>Hi</p>',
    });
  });

  it('gives 503 when mail is not set up', async () => {
    await expect(new MailService(null, config).sendToTeam(mail)).rejects.toThrow(ServiceUnavailableException);
  });

  it('gives 503 when the mail server refuses', async () => {
    sendMail.mockRejectedValue(Object.assign(new Error('secret details'), { code: 'EAUTH' }));
    await expect(new MailService(transport, config).sendToTeam(mail)).rejects.toThrow(ServiceUnavailableException);
  });

  it('sends to one person from the platform address, with no reply-to', async () => {
    await new MailService(transport, config).sendTo({ to: 'anika@example.com', subject: 'Reset', text: 'Hi', html: '<p>Hi</p>' });
    expect(sendMail).toHaveBeenCalledWith({
      from: { name: 'StudyCircle', address: 'team@example.com' },
      to: 'anika@example.com',
      subject: 'Reset',
      text: 'Hi',
      html: '<p>Hi</p>',
    });
  });
});
