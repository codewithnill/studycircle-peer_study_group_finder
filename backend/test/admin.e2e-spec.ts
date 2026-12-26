// imports the type of a built nestjs app, so the variable below has a clear type.
import type { INestApplication } from '@nestjs/common';
// imports supertest. it sends http requests to the app in memory and checks the replies.
import request from 'supertest';
// imports the server type that supertest expects.
import type { App } from 'supertest/types';
// imports the type of the prisma client. the test uses it to turn an account into an admin.
import { PrismaClient, Role } from '../src/generated/prisma/client';
// imports the helpers that build the test database client and empty every table.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// imports the helper that builds the test app with the same setup as the real server.
import { createTestApp } from './support/create-test-app';
// imports the helper that registers and logs in a test account through the real routes.
import { registerAndLogin } from './support/login-helper';

// the address of the first admin-only route.
const DASHBOARD_PATH = '/api/v1/admin/dashboard';

// the test accounts.
// safety: these are made-up passwords for the empty test database only.
const STUDENT = { name: 'Admin Test Student', email: 'student@example.com', password: 'Correct-horse-9' };
const ADMIN = { name: 'Admin Test Admin', email: 'boss@example.com', password: 'Correct-horse-9' };

// these tests check who may enter the admin routes.
describe('admin routes (e2e)', () => {
  // the test database client.
  let prisma: PrismaClient;
  // a fresh app for every test.
  let app: INestApplication<App>;

  // runs once before all tests. builds the test database client.
  beforeAll(() => {
    prisma = createTestPrisma();
  });

  // runs once after all tests. closes the connection, so jest can exit cleanly.
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // runs before each test: empty every table, then build a fresh app.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    app = await createTestApp();
  });

  // runs after each test. closes the app.
  afterEach(async () => {
    await app.close();
  });

  // makes an admin account and gives back its login cookie.
  // the register route can only create students, so the role is changed in the database.
  async function loginAsAdmin(): Promise<string> {
    // creates a normal account first.
    const account = await registerAndLogin(app, ADMIN);
    // changes the role to admin.
    await prisma.user.update({ where: { id: account.id }, data: { role: Role.admin } });
    // logs in again, so the new login token carries the admin role.
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: ADMIN.email, password: ADMIN.password })
      .expect(200);
    // the header is a list of cookies. only the "name=value" part of the access cookie is sent back.
    const lines = login.headers['set-cookie'] as unknown as string[];
    const line = lines.find((item) => item.startsWith('access_token='));
    // stops with a clear sentence when the cookie is missing.
    if (!line) {
      throw new Error('login did not set the access cookie.');
    }
    return line.split(';')[0];
  }

  // safety: a logged-out person must not get in.
  it('gives 401 to a logged-out person', async () => {
    const res = await request(app.getHttpServer()).get(DASHBOARD_PATH).expect(401);

    expect(res.body).toEqual({ status_code: 401, message: 'Please log in to continue', errors: [] });
  });

  // safety: a logged-in student must not get in.
  it('gives 403 to a student', async () => {
    const { cookie } = await registerAndLogin(app, STUDENT);

    const res = await request(app.getHttpServer())
      .get(DASHBOARD_PATH)
      .set('Cookie', cookie)
      .expect(403);

    expect(res.body).toEqual({
      status_code: 403,
      message: 'You do not have permission to do this',
      errors: [],
    });
  });

  // the admin gets in.
  it('gives 200 to the admin', async () => {
    const cookie = await loginAsAdmin();

    const res = await request(app.getHttpServer())
      .get(DASHBOARD_PATH)
      .set('Cookie', cookie)
      .expect(200);

    expect(res.body).toEqual({ data: { area: 'admin' } });
  });
});
