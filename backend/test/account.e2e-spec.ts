// borrows the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// borrows the nestjs testing tool, which can swap one part of the app for a fake.
import { Test } from '@nestjs/testing';
// borrows supertest, which sends http requests to the app in memory.
import request from 'supertest';
import type { App } from 'supertest/types';
// borrows the root module and the shared app setup.
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
// borrows the database client type.
import { PrismaClient } from '../src/generated/prisma/client';
// borrows the name of the mail transport, so a fake can take its place.
import { MAIL_TRANSPORT } from '../src/mail/mail.constants';
// borrows the test helpers.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// safety: made-up passwords for the empty test database only.
const PASSWORD = 'Correct-horse-9';
const NEW_PASSWORD = 'Better-staple-7';
const EMAIL = 'anika@example.com';

// these tests check forgot password, password change, and email change from the outside.
describe('account (e2e)', () => {
  let prisma: PrismaClient;
  let app: INestApplication<App>;
  let student: LoggedInAccount;
  // the fake send function. safety: with it in place, no test can send a real email.
  const sendMail = jest.fn();
  // the mail address of the platform, set only for these tests.
  let oldMailUser: string | undefined;
  let oldMailPassword: string | undefined;

  beforeAll(() => {
    oldMailUser = process.env['MAIL_USER'];
    oldMailPassword = process.env['MAIL_APP_PASSWORD'];
    process.env['MAIL_USER'] = 'team@example.com';
    process.env['MAIL_APP_PASSWORD'] = 'not-a-real-password';
  });

  afterAll(() => {
    process.env['MAIL_USER'] = oldMailUser;
    process.env['MAIL_APP_PASSWORD'] = oldMailPassword;
  });

  // a new app for every test, so each test starts with an empty rate limit counter.
  beforeEach(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MAIL_TRANSPORT)
      .useValue({ sendMail })
      .compile();
    app = module.createNestApplication<INestApplication<App>>();
    configureApp(app);
    await app.init();
    prisma = createTestPrisma();
    await cleanDatabase(prisma);
    sendMail.mockReset();
    sendMail.mockResolvedValue({});
    student = await registerAndLogin(app, { name: 'Anika Rahman', email: EMAIL, password: PASSWORD });
  });

  afterEach(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  // sends one call. "cookie" is left out for a person who is not logged in.
  function post(path: string, body: object, cookie?: string) {
    const call = request(app.getHttpServer()).post(`/api/v1/auth/${path}`);
    if (cookie) call.set('Cookie', cookie);
    return call.send(body);
  }

  // logs in and gives the reply.
  const login = (email: string, password: string) => post('login', { email, password });

  // reads one cookie ("name=value") from a reply.
  function cookieOf(reply: request.Response, name: string): string {
    const lines = reply.headers['set-cookie'] as unknown as string[];
    return lines.find((line) => line.startsWith(`${name}=`))!.split(';')[0];
  }

  // waits for the email to one address, because "forgot password" sends after the reply. gives the token in its link.
  async function mailedToken(to: string): Promise<string> {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const call = sendMail.mock.calls.find(([mail]) => mail.to === to && String(mail.text).includes('token='));
      if (call) {
        return /token=([\w-]+)/.exec(call[0].text as string)![1];
      }
      await new Promise((done) => setTimeout(done, 20));
    }
    throw new Error('no email with a link arrived.');
  }

  describe('forgot and reset password', () => {
    it('answers the same for a known and an unknown email', async () => {
      const known = await post('forgot-password', { email: ' Anika@Example.com ' }).expect(200);
      const unknown = await post('forgot-password', { email: 'nobody@example.com' }).expect(200);
      expect(known.body).toEqual({ data: null });
      expect(unknown.body).toEqual({ data: null });
      await mailedToken(EMAIL);
      expect(sendMail).toHaveBeenCalledTimes(1);
    });

    it('saves only a hash of the token', async () => {
      await post('forgot-password', { email: EMAIL }).expect(200);
      const token = await mailedToken(EMAIL);
      const row = await prisma.passwordResetToken.findFirstOrThrow();
      expect(row.tokenHash).not.toBe(token);
      expect(row.tokenHash).toHaveLength(64);
    });

    it('sets the new password once, and ends every old login', async () => {
      const first = await login(EMAIL, PASSWORD).expect(200);
      await post('forgot-password', { email: EMAIL }).expect(200);
      const token = await mailedToken(EMAIL);

      await post('reset-password', { token, password: NEW_PASSWORD }).expect(200);
      await post('refresh', {}, cookieOf(first, 'refresh_token')).expect(401);
      await login(EMAIL, PASSWORD).expect(401);
      const fresh = await login(EMAIL, NEW_PASSWORD).expect(200);
      // the old browser tried again above and after this login. the new login must survive it.
      await post('refresh', {}, cookieOf(first, 'refresh_token')).expect(401);
      await post('refresh', {}, cookieOf(fresh, 'refresh_token')).expect(200);
      await post('reset-password', { token, password: PASSWORD }).expect(400);
    });

    it('refuses an expired link and a replaced link', async () => {
      await post('forgot-password', { email: EMAIL }).expect(200);
      const first = await mailedToken(EMAIL);
      sendMail.mockClear();
      await post('forgot-password', { email: EMAIL }).expect(200);
      const second = await mailedToken(EMAIL);
      await post('reset-password', { token: first, password: NEW_PASSWORD }).expect(400);

      await prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      await post('reset-password', { token: second, password: NEW_PASSWORD }).expect(400);
      await login(EMAIL, PASSWORD).expect(200);
    });

    it('uses the password rules of register', async () => {
      const reply = await post('reset-password', { token: 'x', password: 'short' }).expect(400);
      expect(reply.body.errors.map((e: { field: string }) => e.field)).toContain('password');
    });

    it('sends nothing to a suspended account', async () => {
      await prisma.user.update({ where: { id: student.id }, data: { status: 'suspended' } });
      await post('forgot-password', { email: EMAIL }).expect(200);
      await new Promise((done) => setTimeout(done, 200));
      expect(sendMail).not.toHaveBeenCalled();
    });

    it('stops the fourth request', async () => {
      for (let i = 0; i < 3; i += 1) await post('forgot-password', { email: 'nobody@example.com' }).expect(200);
      await post('forgot-password', { email: 'nobody@example.com' }).expect(429);
    });

    it('stops the sixth reset try', async () => {
      const body = { token: 'x', password: NEW_PASSWORD };
      for (let i = 0; i < 5; i += 1) await post('reset-password', body).expect(400);
      await post('reset-password', body).expect(429);
    });
  });

  describe('change password', () => {
    const body = { current_password: PASSWORD, new_password: NEW_PASSWORD };

    it('needs a login and the right current password', async () => {
      await post('change-password', body).expect(401);
      const reply = await post('change-password', { ...body, current_password: 'Wrong-horse-9' }, student.cookie).expect(400);
      expect(reply.body.message).toBe('The current password is not correct');
    });

    it('refuses the same password and a weak password', async () => {
      await post('change-password', { current_password: PASSWORD, new_password: PASSWORD }, student.cookie).expect(400);
      const reply = await post('change-password', { current_password: PASSWORD, new_password: 'weakpassword' }, student.cookie).expect(400);
      expect(reply.body.errors[0].field).toBe('new_password');
      expect(reply.body.errors[0].message.startsWith('new_password ')).toBe(true);
    });

    it('keeps this device logged in and ends the others', async () => {
      const other = await login(EMAIL, PASSWORD).expect(200);
      const reply = await post('change-password', body, student.cookie).expect(200);
      await post('refresh', {}, cookieOf(other, 'refresh_token')).expect(401);
      await post('refresh', {}, cookieOf(reply, 'refresh_token')).expect(200);
      await login(EMAIL, NEW_PASSWORD).expect(200);
    });

    it('cancels a waiting reset link', async () => {
      await post('forgot-password', { email: EMAIL }).expect(200);
      const token = await mailedToken(EMAIL);
      await post('change-password', body, student.cookie).expect(200);
      await post('reset-password', { token, password: PASSWORD }).expect(400);
    });
  });

  describe('change email', () => {
    const NEW_EMAIL = 'anika.new@example.com';
    const body = { new_email: NEW_EMAIL, current_password: PASSWORD };

    it('changes nothing until the link is used, and writes to both addresses', async () => {
      await post('change-email', body, student.cookie).expect(200);
      expect(sendMail.mock.calls.map(([mail]) => mail.to)).toEqual([EMAIL, NEW_EMAIL]);
      await login(EMAIL, PASSWORD).expect(200);
      await login(NEW_EMAIL, PASSWORD).expect(401);
    });

    it('changes the address once and ends every login', async () => {
      const other = await login(EMAIL, PASSWORD).expect(200);
      await post('change-email', body, student.cookie).expect(200);
      const token = await mailedToken(NEW_EMAIL);

      await post('confirm-email-change', { token }).expect(200);
      await post('refresh', {}, cookieOf(other, 'refresh_token')).expect(401);
      await login(EMAIL, PASSWORD).expect(401);
      await login(NEW_EMAIL, PASSWORD).expect(200);
      await post('confirm-email-change', { token }).expect(400);
    });

    it('refuses a wrong password, the same address, and a taken address', async () => {
      await registerAndLogin(app, { name: 'Rafi Islam', email: 'rafi@example.com', password: PASSWORD });
      await post('change-email', { ...body, current_password: 'Wrong-horse-9' }, student.cookie).expect(400);
      await post('change-email', { ...body, new_email: EMAIL.toUpperCase() }, student.cookie).expect(400);
      await post('change-email', { ...body, new_email: 'rafi@example.com' }, student.cookie).expect(409);
    });

    it('gives 409 when the address was taken while the link waited', async () => {
      await post('change-email', body, student.cookie).expect(200);
      const token = await mailedToken(NEW_EMAIL);
      await registerAndLogin(app, { name: 'Rafi Islam', email: NEW_EMAIL, password: PASSWORD });
      await post('confirm-email-change', { token }).expect(409);
      await login(EMAIL, PASSWORD).expect(200);
    });

    it('is cancelled by a password change', async () => {
      await post('change-email', body, student.cookie).expect(200);
      const token = await mailedToken(NEW_EMAIL);
      await post('change-password', { current_password: PASSWORD, new_password: NEW_PASSWORD }, student.cookie).expect(200);
      await post('confirm-email-change', { token }).expect(400);
    });

    it('gives 503 when the confirm email cannot be sent', async () => {
      sendMail.mockRejectedValue(new Error('down'));
      await post('change-email', body, student.cookie).expect(503);
    });
  });
});
