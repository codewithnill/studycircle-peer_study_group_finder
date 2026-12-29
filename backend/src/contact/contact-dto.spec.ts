// borrows the tool that turns a plain object into a class object and runs the @Transform() rules.
import { plainToInstance } from 'class-transformer';
// borrows the tool that runs the check decorators.
import { validate } from 'class-validator';
// borrows the input shape under test.
import { SendContactDto } from './dto/send-contact.dto';

// "describe" groups the tests of the input rules.
describe('contact input rules', () => {
  // one good body.
  const good = { name: 'Rafi', email: 'rafi@example.com', subject: 'Question', message: 'How do groups work?' };

  // gives the names of the fields that broke a rule.
  async function wrongFields(body: object): Promise<string[]> {
    const errors = await validate(plainToInstance(SendContactDto, body));
    return errors.map((error) => error.property).sort();
  }

  it('accepts a good body', async () => {
    await expect(wrongFields(good)).resolves.toEqual([]);
  });

  it('turns new lines in the name and subject into spaces', () => {
    const dto = plainToInstance(SendContactDto, { ...good, name: 'Ra\nfi', subject: 'Hi\r\nBcc: x@example.com' });
    expect(dto.name).toBe('Ra fi');
    expect(dto.subject).toBe('Hi Bcc: x@example.com');
  });

  it('refuses short values and a bad email', async () => {
    await expect(wrongFields({ name: 'R', email: 'nope', subject: 'a', message: 'short' })).resolves.toEqual([
      'email',
      'message',
      'name',
      'subject',
    ]);
  });

  it('refuses a message over 1000 characters', async () => {
    await expect(wrongFields({ ...good, message: 'a'.repeat(1001) })).resolves.toEqual(['message']);
  });
});
