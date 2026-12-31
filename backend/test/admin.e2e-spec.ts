// imports the type of a built nestjs app, so the variable below has a clear type.
import type { INestApplication } from '@nestjs/common';
// imports supertest. it sends http requests to the app in memory and checks the replies.
import request from 'supertest';
// imports the server type that supertest expects.
import type { App } from 'supertest/types';
// imports the type of the prisma client. the test uses it to turn an account into an admin.
import {
  GroupMemberRole,
  GroupStatus,
  Mode,
  PrismaClient,
  Role,
  SessionStatus,
} from '../src/generated/prisma/client';
// imports the helpers that build the test database client and empty every table.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// imports the helper that builds the test app with the same setup as the real server.
import { createTestApp } from './support/create-test-app';
// imports the helper that registers and logs in a test account through the real routes.
import { registerAndLogin } from './support/login-helper';

// the addresses of the admin routes.
const DASHBOARD_PATH = '/api/v1/admin/dashboard';
const USERS_PATH = '/api/v1/admin/users';
const GROUPS_PATH = '/api/v1/admin/groups';
const ADMIN_PATHS = [DASHBOARD_PATH, USERS_PATH, GROUPS_PATH];

// the number of milliseconds in one day.
const DAY_MS = 24 * 60 * 60 * 1000;

// the test accounts.
// safety: these are made-up passwords for the empty test database only.
const STUDENT = { name: 'Admin Test Student', email: 'student@example.com', password: 'Correct-horse-9' };
const ADMIN = { name: 'Admin Test Admin', email: 'boss@example.com', password: 'Correct-horse-9' };

// these tests check who may enter the admin routes, and what the routes give back.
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

  // creates one subject and one group that is led by the given person.
  async function createGroup(leaderId: number, extra: { title?: string; topic?: string; status?: GroupStatus } = {}) {
    // a new subject each time, with a name that cannot repeat.
    const subject = await prisma.subject.create({ data: { name: `Subject ${extra.title ?? 'One'}` } });
    return prisma.group.create({
      data: {
        subjectId: subject.id,
        leaderId,
        title: extra.title ?? 'Graph Club',
        topic: extra.topic,
        description: 'A test group',
        mode: Mode.online,
        maxSize: 5,
        status: extra.status ?? GroupStatus.active,
        members: { create: { userId: leaderId, role: GroupMemberRole.leader } },
      },
    });
  }

  // safety: a logged-out person must not get in.
  it('gives 401 to a logged-out person on every admin route', async () => {
    for (const path of ADMIN_PATHS) {
      const res = await request(app.getHttpServer()).get(path).expect(401);
      expect(res.body).toEqual({ status_code: 401, message: 'Please log in to continue', errors: [] });
    }
  });

  // safety: a logged-in student must not get in.
  it('gives 403 to a student on every admin route', async () => {
    const { cookie } = await registerAndLogin(app, STUDENT);

    for (const path of ADMIN_PATHS) {
      const res = await request(app.getHttpServer()).get(path).set('Cookie', cookie).expect(403);
      expect(res.body).toEqual({
        status_code: 403,
        message: 'You do not have permission to do this',
        errors: [],
      });
    }
  });

  // the dashboard counts only what the rules allow.
  it('gives the dashboard numbers to the admin', async () => {
    const student = await registerAndLogin(app, STUDENT);
    const cookie = await loginAsAdmin();
    const group = await createGroup(student.id);
    await createGroup(student.id, { title: 'Old Club', status: GroupStatus.closed });

    // one session now, one far before this week, one far after it, and one cancelled.
    const base = { groupId: group.id, createdBy: student.id, title: 'Practice', mode: Mode.online };
    await prisma.studySession.createMany({
      data: [
        { ...base, scheduledAt: new Date() },
        { ...base, scheduledAt: new Date(Date.now() - 8 * DAY_MS) },
        { ...base, scheduledAt: new Date(Date.now() + 8 * DAY_MS) },
        { ...base, scheduledAt: new Date(), status: SessionStatus.cancelled },
      ],
    });
    await prisma.report.create({
      data: { reportedBy: student.id, targetType: 'group', targetId: BigInt(group.id), reason: 'spam' },
    });

    const res = await request(app.getHttpServer()).get(DASHBOARD_PATH).set('Cookie', cookie).expect(200);

    expect(res.body).toEqual({
      data: { total_users: 1, active_groups: 1, sessions_this_week: 1, open_reports: 1 },
    });
  });

  // the users table shows safe fields only, and its filters work.
  it('lists users with filters, pages and safe fields only', async () => {
    const student = await registerAndLogin(app, STUDENT);
    const cookie = await loginAsAdmin();
    // a deleted account. it must never appear.
    await prisma.user.create({
      data: { name: 'Gone', email: 'gone@example.com', passwordHash: 'x', deletedAt: new Date() },
    });

    const all = await request(app.getHttpServer()).get(USERS_PATH).set('Cookie', cookie).expect(200);
    expect(all.body.meta).toEqual({ page: 1, limit: 10, total: 2, total_pages: 1 });

    const found = await request(app.getHttpServer())
      .get(`${USERS_PATH}?q=STUDENT@&role=student&status=active`)
      .set('Cookie', cookie)
      .expect(200);
    expect(found.body.data).toEqual([
      {
        id: student.id,
        name: STUDENT.name,
        email: STUDENT.email,
        role: 'student',
        status: 'active',
        department: null,
        academic_year: null,
        created_at: expect.any(String),
      },
    ]);

    const second = await request(app.getHttpServer())
      .get(`${USERS_PATH}?limit=1&page=2`)
      .set('Cookie', cookie)
      .expect(200);
    expect(second.body.data).toHaveLength(1);
    expect(second.body.meta).toEqual({ page: 2, limit: 1, total: 2, total_pages: 2 });

    const none = await request(app.getHttpServer())
      .get(`${USERS_PATH}?status=suspended`)
      .set('Cookie', cookie)
      .expect(200);
    expect(none.body.data).toEqual([]);
  });

  // the search of the groups table looks at the title, the topic and the leader name.
  it('searches groups by title, topic and leader name', async () => {
    const student = await registerAndLogin(app, STUDENT);
    const cookie = await loginAsAdmin();
    const club = await createGroup(student.id);
    const trees = await createGroup(student.id, { title: 'Weekend Circle', topic: 'Binary trees' });

    // the ids that one search word finds, smallest first.
    async function search(query: string): Promise<number[]> {
      const res = await request(app.getHttpServer()).get(`${GROUPS_PATH}?${query}`).set('Cookie', cookie).expect(200);
      return res.body.data.map((row: { id: number }) => row.id).sort((a: number, b: number) => a - b);
    }

    // part of a title, with other capital letters.
    expect(await search('q=GRAPH')).toEqual([club.id]);
    // part of a topic.
    expect(await search('q=binary')).toEqual([trees.id]);
    // part of the leader's name finds both groups.
    expect(await search('q=test%20student')).toEqual([club.id, trees.id].sort((a, b) => a - b));
    // a word that is nowhere finds nothing, and an empty box means no search.
    expect(await search('q=zebra')).toEqual([]);
    expect(await search('q=')).toHaveLength(2);
    // the search works together with a filter.
    expect(await search('q=binary&status=closed')).toEqual([]);

    // safety: a very long search text is refused.
    await request(app.getHttpServer())
      .get(`${GROUPS_PATH}?q=${'a'.repeat(256)}`)
      .set('Cookie', cookie)
      .expect(400);
  });

  // the groups table shows removed groups too, hides deleted ones, and filters.
  it('lists groups with filters', async () => {
    const student = await registerAndLogin(app, STUDENT);
    const cookie = await loginAsAdmin();
    const open = await createGroup(student.id);
    const removed = await createGroup(student.id, { title: 'Bad Club', status: GroupStatus.removed });
    const deleted = await createGroup(student.id, { title: 'Gone Club' });
    await prisma.group.update({ where: { id: deleted.id }, data: { deletedAt: new Date() } });

    const all = await request(app.getHttpServer()).get(GROUPS_PATH).set('Cookie', cookie).expect(200);
    expect(all.body.meta.total).toBe(2);

    const onlyRemoved = await request(app.getHttpServer())
      .get(`${GROUPS_PATH}?status=removed`)
      .set('Cookie', cookie)
      .expect(200);
    expect(onlyRemoved.body.data.map((row: { id: number }) => row.id)).toEqual([removed.id]);

    const bySubject = await request(app.getHttpServer())
      .get(`${GROUPS_PATH}?subject_id=${open.subjectId}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(bySubject.body.data).toHaveLength(1);
    expect(bySubject.body.data[0]).toMatchObject({
      id: open.id,
      title: 'Graph Club',
      status: 'active',
      is_flagged: false,
      exam_date: null,
      member_count: 1,
      leader: { id: student.id, name: STUDENT.name },
    });
  });

  // a wrong filter value or an unknown key is refused.
  it('gives 400 for bad filters', async () => {
    const cookie = await loginAsAdmin();

    for (const path of [
      `${USERS_PATH}?role=boss`,
      `${USERS_PATH}?password=1`,
      `${GROUPS_PATH}?status=deleted`,
      `${GROUPS_PATH}?subject_id=abc`,
    ]) {
      await request(app.getHttpServer()).get(path).set('Cookie', cookie).expect(400);
    }
  });

  // safety: the 61st call inside one minute is refused.
  it('limits admin reads to 60 per minute', async () => {
    const cookie = await loginAsAdmin();

    for (let i = 0; i < 60; i += 1) {
      await request(app.getHttpServer()).get(DASHBOARD_PATH).set('Cookie', cookie).expect(200);
    }
    await request(app.getHttpServer()).get(DASHBOARD_PATH).set('Cookie', cookie).expect(429);
  });
});
