// imports the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// imports supertest. it sends http requests to the app in memory.
import request from 'supertest';
// imports the server type that supertest expects.
import type { App } from 'supertest/types';
// imports the prisma client type and the fixed role words.
import { PrismaClient, Role } from '../src/generated/prisma/client';
// imports the test database helpers.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// imports the helper that builds the test app.
import { createTestApp } from './support/create-test-app';
// imports the helper that registers and logs in an account.
import { registerAndLogin } from './support/login-helper';

// the two admin addresses.
const SUBJECTS = '/api/v1/admin/subjects';
const LEVELS = '/api/v1/admin/levels';

// the test accounts.
// safety: these are made-up passwords for the empty test database only.
const STUDENT = { name: 'Lookup Student', email: 'student@example.com', password: 'Correct-horse-9' };
const ADMIN = { name: 'Lookup Admin', email: 'boss@example.com', password: 'Correct-horse-9' };

// these tests check adding, editing and hiding subjects and levels.
describe('admin subjects and levels (e2e)', () => {
  let prisma: PrismaClient;
  let app: INestApplication<App>;

  beforeAll(() => {
    prisma = createTestPrisma();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // every test starts with empty tables and a fresh app.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  // makes an admin account and gives back its login cookie.
  async function loginAsAdmin(): Promise<string> {
    const account = await registerAndLogin(app, ADMIN);
    await prisma.user.update({ where: { id: account.id }, data: { role: Role.admin } });
    // logs in again, so the token carries the admin role.
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: ADMIN.email, password: ADMIN.password })
      .expect(200);
    const lines = login.headers['set-cookie'] as unknown as string[];
    const line = lines.find((item) => item.startsWith('access_token='));
    if (!line) {
      throw new Error('login did not set the access cookie.');
    }
    return line.split(';')[0];
  }

  // gives the six admin calls, so each access test covers all of them.
  function allCalls() {
    const server = app.getHttpServer();
    return [
      () => request(server).get(SUBJECTS),
      () => request(server).post(SUBJECTS).send({ name: 'Algebra' }),
      () => request(server).patch(`${SUBJECTS}/1`).send({ is_active: false }),
      () => request(server).get(LEVELS),
      () => request(server).post(LEVELS).send({ name: 'Expert', description: 'Very skilled' }),
      () => request(server).patch(`${LEVELS}/1`).send({ is_active: false }),
    ];
  }

  // safety: a logged-out person gets 401 on every route.
  it('gives 401 to a logged-out person', async () => {
    for (const call of allCalls()) {
      await call().expect(401);
    }
  });

  // safety: a student gets 403, and nothing is saved.
  it('gives 403 to a student and saves nothing', async () => {
    const { cookie } = await registerAndLogin(app, STUDENT);

    for (const call of allCalls()) {
      await call().set('Cookie', cookie).expect(403);
    }
    expect(await prisma.subject.count()).toBe(0);
    expect(await prisma.level.count()).toBe(0);
    expect(await prisma.adminAction.count()).toBe(0);
  });

  // adding, editing, hiding and showing a subject, with one log row for each change.
  it('lets the admin add, edit, hide and show a subject', async () => {
    const cookie = await loginAsAdmin();
    const server = app.getHttpServer();

    const created = await request(server)
      .post(SUBJECTS)
      .set('Cookie', cookie)
      .send({ name: '  Algebra ', course_code: 'MAT101' })
      .expect(201);
    expect(created.body.data).toMatchObject({
      name: 'Algebra',
      category: null,
      course_code: 'MAT101',
      is_active: true,
    });
    const path = `${SUBJECTS}/${created.body.data.id}`;

    await request(server).patch(path).set('Cookie', cookie).send({ category: 'Math' }).expect(200);
    await request(server).patch(path).set('Cookie', cookie).send({ is_active: false }).expect(200);

    // the admin list still shows the hidden subject.
    const list = await request(server).get(SUBJECTS).set('Cookie', cookie).expect(200);
    expect(list.body.data[0]).toMatchObject({ name: 'Algebra', is_active: false });
    expect(list.body.meta).toEqual({ page: 1, limit: 10, total: 1, total_pages: 1 });

    // the normal dropdown list does not.
    const open = await request(server).get('/api/v1/subjects').set('Cookie', cookie).expect(200);
    expect(open.body.data).toEqual([]);

    await request(server).patch(path).set('Cookie', cookie).send({ is_active: true }).expect(200);

    const log = await prisma.adminAction.findMany({ orderBy: { id: 'asc' } });
    expect(log.map((row) => row.action)).toEqual([
      'created_subject',
      'updated_subject',
      'deactivated_subject',
      'updated_subject',
    ]);
    expect(log.every((row) => row.targetType === 'subject')).toBe(true);
  });

  // the same steps for a level.
  it('lets the admin add, edit and hide a level', async () => {
    const cookie = await loginAsAdmin();
    const server = app.getHttpServer();

    const created = await request(server)
      .post(LEVELS)
      .set('Cookie', cookie)
      .send({ name: 'Expert', description: 'Very skilled', sort_order: 4 })
      .expect(201);
    const path = `${LEVELS}/${created.body.data.id}`;

    await request(server).patch(path).set('Cookie', cookie).send({ sort_order: 5 }).expect(200);
    const hidden = await request(server)
      .patch(path)
      .set('Cookie', cookie)
      .send({ is_active: false })
      .expect(200);
    expect(hidden.body.data).toMatchObject({ sort_order: 5, is_active: false });

    const log = await prisma.adminAction.findMany({ orderBy: { id: 'asc' } });
    expect(log.map((row) => row.action)).toEqual(['created_level', 'updated_level', 'deactivated_level']);
  });

  // safety: hiding never breaks an old group, but no new group can pick a hidden subject.
  it('keeps old groups and blocks new ones after hiding', async () => {
    const cookie = await loginAsAdmin();
    const server = app.getHttpServer();
    const subject = await prisma.subject.create({ data: { name: 'Physics' } });
    const group = {
      title: 'Force Club',
      subject_id: subject.id,
      description: 'Study forces',
      mode: 'online',
      max_size: 5,
    };

    const old = await request(server).post('/api/v1/groups').set('Cookie', cookie).send(group).expect(201);
    await request(server)
      .patch(`${SUBJECTS}/${subject.id}`)
      .set('Cookie', cookie)
      .send({ is_active: false })
      .expect(200);

    const page = await request(server)
      .get(`/api/v1/groups/${old.body.data.id}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(page.body.data.subject).toEqual({ id: subject.id, name: 'Physics' });

    const refused = await request(server).post('/api/v1/groups').set('Cookie', cookie).send(group).expect(404);
    expect(refused.body.message).toBe('This subject does not exist');
  });

  // wrong input gets the right error.
  it('refuses duplicates, bad input and unknown ids', async () => {
    const cookie = await loginAsAdmin();
    const server = app.getHttpServer();
    const physics = await prisma.subject.create({ data: { name: 'Physics' } });

    await request(server).post(SUBJECTS).set('Cookie', cookie).send({ name: 'physics' }).expect(409);
    await request(server).post(SUBJECTS).set('Cookie', cookie).send({ name: ' ' }).expect(400);
    await request(server).post(SUBJECTS).set('Cookie', cookie).send({ name: 'A', is_active: false }).expect(400);
    await request(server).patch(`${SUBJECTS}/${physics.id}`).set('Cookie', cookie).send({}).expect(400);
    await request(server).patch(`${SUBJECTS}/999`).set('Cookie', cookie).send({ name: 'X' }).expect(404);
    await request(server).patch(`${LEVELS}/abc`).set('Cookie', cookie).send({ name: 'X' }).expect(404);
    // there is no delete route at all.
    await request(server).delete(`${SUBJECTS}/${physics.id}`).set('Cookie', cookie).expect(404);
  });

  // safety: the 21st change inside one minute is refused.
  it('limits admin changes to 20 per minute', async () => {
    const cookie = await loginAsAdmin();
    const call = () =>
      request(app.getHttpServer()).patch(`${SUBJECTS}/999`).set('Cookie', cookie).send({ name: 'X' });

    for (let i = 0; i < 20; i += 1) {
      await call().expect(404);
    }
    await call().expect(429);
  });
});
