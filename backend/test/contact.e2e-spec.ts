// borrows the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// borrows the nestjs testing tool, which can swap one part of the app for a fake.
import { Test } from '@nestjs/testing';
// borrows supertest. it sends http requests to the app in memory.
import request from 'supertest';
import type { App } from 'supertest/types';
// borrows the root module and the shared app setup.
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
// borrows the database client type and the fixed role words.
import { PrismaClient, Role } from '../src/generated/prisma/client';
// borrows the name of the mail transport, so a fake can take its place.
import { MAIL_TRANSPORT } from '../src/mail/mail.constants';
// borrows the test helpers.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// safety: a made-up password for the empty test database only.
const PASSWORD = 'Correct-horse-9';

// these tests check the two contact routes from the outside.
describe('contact (e2e)', () => {
  let prisma: PrismaClient;
  let app: INestApplication<App>;
  let student: LoggedInAccount;
  let admin: LoggedInAccount;
  // the fake send function. safety: with it in place, no test can send a real email.
  const sendMail = jest.fn();
  // one normal message.
  const text = { subject: 'Question', message: 'How do study groups work?' };
  const visitor = { name: 'Rafi', email: 'rafi@example.com', ...text };

  // sends one call. "as" is the logged-in account, and it is left out for a visitor.
  function post(path: string, body: object, as?: LoggedInAccount) {
    const call = request(app.getHttpServer()).post(`/api/v1${path}`);
    if (as) call.set('Cookie', as.cookie);
    return call.send(body);
  }

  // builds a new app before every test, so each test starts with an empty rate limit counter.
  beforeEach(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      // swaps the real gmail transport for the fake.
      .overrideProvider(MAIL_TRANSPORT)
      .useValue({ sendMail })
      .compile();
    app = module.createNestApplication<INestApplication<App>>();
    configureApp(app);
    await app.init();

    prisma = createTestPrisma();
    await cleanDatabase(prisma);
    student = await registerAndLogin(app, { name: 'Anika Rahman', email: 'anika@example.com', password: PASSWORD });
    admin = await registerAndLogin(app, { name: 'Admin Person', email: 'admin@example.com', password: PASSWORD });
    await prisma.user.update({ where: { id: admin.id }, data: { role: Role.admin } });
    sendMail.mockReset();
    sendMail.mockResolvedValue({});
  });

  // closes both connections after every test.
  afterEach(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  // the service reads MAIL_USER, which the test settings leave empty, so a made-up address is set here.
  beforeAll(() => {
    process.env['MAIL_USER'] = 'team@example.com';
  });

  it('sends a visitor message with no login', async () => {
    const res = await post('/contact', visitor).expect(200);
    expect(res.body).toEqual({ data: null });
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: { name: 'StudyCircle', address: 'team@example.com' },
        to: 'team@example.com',
        replyTo: { name: 'Rafi', address: 'rafi@example.com' },
        subject: '[Contact] Question',
      }),
    );
  });

  it('names the bad fields', async () => {
    const res = await post('/contact', { name: '', email: 'nope', subject: '', message: '' }).expect(400);
    const fields = (res.body.errors as { field: string }[]).map((item) => item.field);
    expect(new Set(fields)).toEqual(new Set(['name', 'email', 'subject', 'message']));
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('answers success to a filled honeypot and sends nothing', async () => {
    await post('/contact', { ...visitor, fax: '123' }).expect(200);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('takes a student name and email from the login', async () => {
    await post('/contact/me', text, student).expect(200);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ replyTo: { name: 'Anika Rahman', address: 'anika@example.com' } }),
    );
  });

  it('refuses a name or email sent by a student', async () => {
    await post('/contact/me', { ...text, email: 'other@example.com' }, student).expect(400);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('gives 401 without a login and 403 to the admin', async () => {
    await post('/contact/me', text).expect(401);
    await post('/contact/me', text, admin).expect(403);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('gives 503 with the general message when sending fails', async () => {
    sendMail.mockRejectedValue(new Error('secret details'));
    const res = await post('/contact', visitor).expect(503);
    expect(res.body).toEqual({ status_code: 503, message: 'Something went wrong on our side', errors: [] });
  });

  it('gives 429 on the fourth send', async () => {
    for (let i = 0; i < 3; i += 1) {
      await post('/contact', visitor).expect(200);
    }
    await post('/contact', visitor).expect(429);
    expect(sendMail).toHaveBeenCalledTimes(3);
  });
});
