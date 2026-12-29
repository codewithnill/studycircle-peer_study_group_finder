// borrows the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// borrows supertest, which sends http requests to the app.
import request from 'supertest';
import type { App } from 'supertest/types';
// borrows the database client type.
import { PrismaClient } from '../src/generated/prisma/client';
// borrows the test helpers.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
import { createTestApp } from './support/create-test-app';

// safety: a made-up account for the empty test database only.
const EMAIL = 'anika@example.com';
const PASSWORD = 'Correct-horse-9';
const DAY_MS = 24 * 60 * 60 * 1000;

// these tests check the "remember me" choice from the outside.
describe('remember me (e2e)', () => {
  let prisma: PrismaClient;
  let app: INestApplication<App>;

  beforeAll(() => {
    prisma = createTestPrisma();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // an empty database, a fresh app, and one account for every test.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    app = await createTestApp();
    await post('register', { name: 'Anika Rahman', email: EMAIL, password: PASSWORD }).expect(201);
  });

  afterEach(async () => {
    await app.close();
  });

  // sends one call to an auth route.
  function post(path: string, body: object, cookies: string[] = []) {
    const call = request(app.getHttpServer()).post(`/api/v1/auth/${path}`);
    if (cookies.length > 0) call.set('Cookie', cookies.join('; '));
    return call.send(body);
  }

  // the full "set-cookie" lines of the two login cookies.
  const setCookies = (reply: request.Response) => reply.headers['set-cookie'] as unknown as string[];
  // only the "name=value" parts, the way a browser sends them back.
  const pairs = (reply: request.Response) => setCookies(reply).map((line) => line.split(';')[0]);
  // true when the cookie stays after the browser is closed.
  const stays = (line: string) => /Max-Age|Expires/i.test(line);

  // says how long the newest saved token still works.
  async function daysLeft(): Promise<number> {
    const row = await prisma.refreshToken.findFirstOrThrow({ orderBy: { id: 'desc' } });
    return Math.round((row.expiresAt.getTime() - Date.now()) / DAY_MS);
  }

  it('gives cookies that end with the browser when the box is not ticked', async () => {
    for (const extra of [{}, { remember_me: false }]) {
      const reply = await post('login', { email: EMAIL, password: PASSWORD, ...extra }).expect(200);
      expect(setCookies(reply).map(stays)).toEqual([false, false]);
      expect(await daysLeft()).toBe(1);
    }
  });

  it('gives cookies for 7 days when the box is ticked, also after a refresh', async () => {
    const login = await post('login', { email: EMAIL, password: PASSWORD, remember_me: true }).expect(200);
    expect(setCookies(login).map(stays)).toEqual([true, true]);

    const refreshed = await post('refresh', {}, pairs(login)).expect(200);
    expect(setCookies(refreshed).map(stays)).toEqual([true, true]);
    expect(await daysLeft()).toBe(7);
  });

  it('keeps "not remembered" after a refresh', async () => {
    const login = await post('login', { email: EMAIL, password: PASSWORD }).expect(200);
    const refreshed = await post('refresh', {}, pairs(login)).expect(200);
    expect(setCookies(refreshed).map(stays)).toEqual([false, false]);
    expect(await daysLeft()).toBe(1);
  });

  it('keeps the choice of this device after a password change', async () => {
    for (const [rememberMe, from, to] of [
      [true, PASSWORD, 'Better-staple-7'],
      [false, 'Better-staple-7', PASSWORD],
    ] as const) {
      const login = await post('login', { email: EMAIL, password: from, remember_me: rememberMe }).expect(200);
      const changed = await post('change-password', { current_password: from, new_password: to }, pairs(login)).expect(200);
      expect(setCookies(changed).map(stays)).toEqual([rememberMe, rememberMe]);
    }
  });

  it('refuses a value that is not true or false', async () => {
    const reply = await post('login', { email: EMAIL, password: PASSWORD, remember_me: 'yes' }).expect(400);
    expect(reply.body.errors[0].field).toBe('remember_me');
  });
});
