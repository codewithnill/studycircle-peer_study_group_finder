// borrows the 401 error that the service is expected to throw.
import { UnauthorizedException } from '@nestjs/common';
// borrows the two service types, because fakes stand in for them.
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
// borrows the service under test.
import { ContactService } from './contact.service';

// "describe" groups the tests of the contact rules.
describe('ContactService', () => {
  // pretend functions that remember their calls.
  const findUnique = jest.fn();
  const sendToTeam = jest.fn();
  // the service under test, built on the fakes.
  const service = new ContactService(
    { user: { findUnique } } as unknown as PrismaService,
    { sendToTeam } as unknown as MailService,
  );
  // one normal message from a visitor.
  const dto = { name: 'Rafi', email: 'rafi@example.com', subject: 'Question', message: 'How do groups work?' };

  // clean fakes before every test.
  beforeEach(() => {
    jest.clearAllMocks();
    findUnique.mockResolvedValue({ name: 'Anika Rahman', email: 'anika@example.com' });
    sendToTeam.mockResolvedValue(undefined);
  });

  it('sends a visitor message with the typed email in reply-to', async () => {
    await expect(service.sendFromVisitor(dto)).resolves.toBeNull();
    expect(sendToTeam).toHaveBeenCalledWith(
      expect.objectContaining({
        replyTo: { name: 'Rafi', address: 'rafi@example.com' },
        subject: '[Contact] Question',
      }),
    );
  });

  it('takes a student name and email from the database', async () => {
    await service.sendFromMember(7, { subject: 'Question', message: 'How do groups work?' });
    expect(findUnique).toHaveBeenCalledWith({ where: { id: 7 }, select: { name: true, email: true } });
    expect(sendToTeam).toHaveBeenCalledWith(
      expect.objectContaining({ replyTo: { name: 'Anika Rahman', address: 'anika@example.com' } }),
    );
  });

  it('removes new lines from a saved account name', async () => {
    findUnique.mockResolvedValue({ name: 'Anika\r\nBcc: x@example.com', email: 'anika@example.com' });
    await service.sendFromMember(7, { subject: 'Question', message: 'How do groups work?' });
    expect(sendToTeam).toHaveBeenCalledWith(
      expect.objectContaining({ replyTo: { name: 'Anika Bcc: x@example.com', address: 'anika@example.com' } }),
    );
  });

  it('escapes the message in the html', async () => {
    await service.sendFromVisitor({ ...dto, message: '<script>alert(1)</script>' });
    expect(sendToTeam).toHaveBeenCalledWith(
      expect.objectContaining({ html: expect.stringContaining('&lt;script&gt;alert(1)&lt;/script&gt;') }),
    );
  });

  it('sends nothing when the honeypot is filled', async () => {
    await expect(service.sendFromVisitor({ ...dto, fax: '123' })).resolves.toBeNull();
    await expect(service.sendFromMember(7, { ...dto, fax: '123' })).resolves.toBeNull();
    expect(sendToTeam).not.toHaveBeenCalled();
  });

  it('gives 401 when the account is gone', async () => {
    findUnique.mockResolvedValue(null);
    await expect(service.sendFromMember(7, dto)).rejects.toThrow(UnauthorizedException);
    expect(sendToTeam).not.toHaveBeenCalled();
  });
});
