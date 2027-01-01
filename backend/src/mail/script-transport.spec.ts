// borrows the function under test.
import { createScriptTransport } from './script-transport';

// tests of the mail script sender. "fetch" is replaced, so no email is ever sent.
describe('createScriptTransport', () => {
  const transport = createScriptTransport('https://script.google.com/macros/s/demo/exec', 'made-up-secret');
  const mail = { to: 'anika@example.com', subject: 'Hi', text: 'Hi', html: '<p>Hi</p>' };
  let fetchMock: jest.SpyInstance;

  beforeEach(() => {
    fetchMock = jest.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  it('posts the email with the secret', async () => {
    fetchMock.mockResolvedValue(new Response('{"ok":true}'));
    await transport.sendMail({ ...mail, replyTo: { name: 'Rafi', address: 'rafi@example.com' } });
    const options = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(options.body as string)).toEqual({
      ...mail,
      secret: 'made-up-secret',
      replyTo: 'rafi@example.com',
    });
  });

  it('fails when the script says no', async () => {
    fetchMock.mockResolvedValue(new Response('{"ok":false}'));
    await expect(transport.sendMail(mail)).rejects.toMatchObject({ code: 'EMAILSCRIPT' });
  });
});
