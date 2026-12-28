// imports the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// imports supertest, which sends http requests to the app, and the server type it expects.
import request from 'supertest';
import type { App } from 'supertest/types';
// imports the database client type and the fixed words.
import {
  GroupMemberRole,
  GroupStatus,
  JoinRequestStatus,
  Mode,
  PrismaClient,
  Role,
  SessionStatus,
} from '../src/generated/prisma/client';
// imports the test helpers.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
import { createTestApp } from './support/create-test-app';
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// safety: made-up passwords for the empty test database only.
const PASSWORD = 'Correct-horse-9';
// one day in milliseconds.
const DAY = 86_400_000;

// these tests check reviews and the impact numbers from the outside.
describe('reviews and impact numbers (e2e)', () => {
  let prisma: PrismaClient;
  let app: INestApplication<App>;
  // the accounts, the group, and one completed session of yesterday.
  let admin: LoggedInAccount;
  let leader: LoggedInAccount;
  let member: LoggedInAccount;
  let second: LoggedInAccount;
  let outsider: LoggedInAccount;
  let groupId: number;
  let sessionId: number;

  // one database connection for the whole file.
  beforeAll(() => {
    prisma = createTestPrisma();
  });

  // closes that connection at the end.
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // a clean database and a fresh app for every test.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    app = await createTestApp();
    // makes one account with the given short name.
    const make = (name: string) =>
      registerAndLogin(app, { name, email: `${name.toLowerCase()}@example.com`, password: PASSWORD });
    admin = await make('Boss');
    await prisma.user.update({ where: { id: admin.id }, data: { role: Role.admin } });
    leader = await make('Lead');
    member = await make('Memo');
    second = await make('Seco');
    outsider = await make('Outa');

    const subject = await prisma.subject.create({ data: { name: 'Graphs' } });
    // everyone joined a week ago, before the session.
    const joinedAt = new Date(Date.now() - 7 * DAY);
    const group = await prisma.group.create({
      data: {
        subjectId: subject.id,
        leaderId: leader.id,
        title: 'Graph Club',
        description: 'A test group',
        mode: Mode.online,
        maxSize: 5,
        members: {
          create: [
            { userId: leader.id, role: GroupMemberRole.leader, joinedAt },
            { userId: member.id, joinedAt },
            { userId: second.id, joinedAt },
          ],
        },
      },
    });
    groupId = group.id;
    sessionId = await makeSession(SessionStatus.completed);
  });

  // closes the app after every test.
  afterEach(async () => {
    await app.close();
  });

  // adds a session of yesterday with the given status.
  async function makeSession(status: SessionStatus): Promise<number> {
    const session = await prisma.studySession.create({
      data: {
        groupId,
        createdBy: leader.id,
        title: 'Meet',
        scheduledAt: new Date(Date.now() - DAY),
        mode: Mode.online,
        status,
      },
    });
    return session.id;
  }

  // sends a request as one account. a null account means logged out.
  function call(method: 'get' | 'post' | 'patch', path: string, who: LoggedInAccount | null, body?: object) {
    const req = request(app.getHttpServer())[method](`/api/v1${path}`);
    if (who) {
      void req.set('Cookie', who.cookie);
    }
    return body ? req.send(body) : req;
  }

  // writes a review of the completed session.
  function review(who: LoggedInAccount | null, body: object = { rating: 4 }) {
    return call('post', `/sessions/${sessionId}/reviews`, who, body);
  }

  // ---- writing ----

  it('saves a review, once', async () => {
    const res = await review(member, { rating: 5, comment: '  very useful  ' }).expect(201);
    expect(res.body.data).toMatchObject({ rating: 5, comment: 'very useful' });
    await review(member).expect(409);
  });

  it('checks the stars and the comment', async () => {
    for (const body of [{}, { rating: 0 }, { rating: 6 }, { rating: 2.5 }, { rating: '5' }]) {
      await review(member, body).expect(400);
    }
    await review(member, { rating: 3, comment: 'a'.repeat(501) }).expect(400);
  });

  it('refuses a logged-out person, the admin, a stranger, and the leader', async () => {
    await review(null).expect(401);
    await review(admin).expect(403);
    await review(outsider).expect(404);
    await review(leader).expect(403);
  });

  it('refuses a suspended member and a suspended leader', async () => {
    await prisma.user.updateMany({ where: { id: { in: [member.id, leader.id] } }, data: { status: 'suspended' } });
    await review(member).expect(401);
    await call('get', `/sessions/${sessionId}/reviews`, leader).expect(401);
  });

  it('refuses a late joiner and an absent member', async () => {
    await prisma.groupMember.updateMany({ where: { userId: member.id }, data: { joinedAt: new Date() } });
    await review(member).expect(403);
    await prisma.sessionAttendance.create({ data: { sessionId, userId: second.id, attended: false } });
    await review(second).expect(403);
  });

  it('opens only for a completed session, and not in an archived or removed group', async () => {
    const upcoming = await makeSession(SessionStatus.scheduled);
    await call('post', `/sessions/${upcoming}/reviews`, member, { rating: 4 }).expect(409);
    await prisma.group.update({ where: { id: groupId }, data: { status: GroupStatus.closed } });
    await review(member).expect(201);
    await prisma.group.update({ where: { id: groupId }, data: { status: GroupStatus.archived } });
    await review(second).expect(409);
    await prisma.group.update({ where: { id: groupId }, data: { status: GroupStatus.removed } });
    await review(second).expect(404);
  });

  // ---- editing ----

  it('lets only the writer edit', async () => {
    const id = (await review(member, { rating: 2, comment: 'slow' }).expect(201)).body.data.id as number;
    await call('patch', `/reviews/${id}`, second, { rating: 5 }).expect(404);
    await call('patch', `/reviews/${id}`, leader, { rating: 5 }).expect(404);
    await call('patch', `/reviews/${id}`, member, {}).expect(400);
    await call('patch', `/reviews/${id}`, member, { rating: null }).expect(400);
    const res = await call('patch', `/reviews/${id}`, member, { comment: null }).expect(200);
    expect(res.body.data).toMatchObject({ rating: 2, comment: null });
    // a removed member loses access to the review.
    await prisma.groupMember.updateMany({ where: { userId: member.id }, data: { status: 'removed' } });
    await call('patch', `/reviews/${id}`, member, { rating: 3 }).expect(404);
  });

  // ---- reading ----

  it('shows the leader no writer, and a member only their own', async () => {
    await review(member, { rating: 5, comment: 'good' }).expect(201);
    await review(second, { rating: 2 }).expect(201);

    const forLeader = await call('get', `/sessions/${sessionId}/reviews`, leader).expect(200);
    expect(forLeader.body.data).toEqual({
      session_id: sessionId,
      average_rating: 3.5,
      review_count: 2,
      reviews: [
        { rating: 5, comment: 'good' },
        { rating: 2, comment: null },
      ],
    });
    const forMember = await call('get', `/sessions/${sessionId}/reviews`, member).expect(200);
    expect(forMember.body.data.my_review).toMatchObject({ rating: 5 });
    expect(forMember.body.data).not.toHaveProperty('reviews');
    await call('get', `/sessions/${sessionId}/reviews`, outsider).expect(404);
  });

  // ---- admin ----

  it('keeps the impact routes for the admin only', async () => {
    for (const path of ['/admin/impact', `/admin/groups/${groupId}/reviews`]) {
      await call('get', path, null).expect(401);
      await call('get', path, leader).expect(403);
      await call('get', path, admin).expect(200);
    }
    await call('get', '/admin/groups/999999/reviews', admin).expect(404);
  });

  it('counts the impact numbers and the review averages', async () => {
    await review(member, { rating: 4 }).expect(201);
    await makeSession(SessionStatus.completed);
    const start = new Date(Date.now() - 10 * 3_600_000);
    const later = new Date(start.getTime() + 2 * 3_600_000);
    // one approval after 2 hours, one waiting, one cancelled, and one automatic rejection.
    await prisma.joinRequest.createMany({
      data: [
        { groupId, userId: member.id, status: JoinRequestStatus.approved, createdAt: start, reviewedAt: later, reviewedBy: leader.id },
        { groupId, userId: outsider.id, status: JoinRequestStatus.pending },
        { groupId, userId: second.id, status: JoinRequestStatus.cancelled },
        { groupId, userId: admin.id, status: JoinRequestStatus.rejected, reviewedAt: later },
      ],
    });

    const res = await call('get', '/admin/impact', admin).expect(200);
    expect(res.body.data).toEqual({
      first_join: { average_hours: 2, students_counted: 1 },
      reply_rate: { percent: 50, replied: 1, total: 2 },
      repeat_groups: { count: 1, total_groups: 1, percent: 100 },
      reviews: { average_rating: 4, review_count: 1 },
    });
    const group = await call('get', `/admin/groups/${groupId}/reviews`, admin).expect(200);
    expect(group.body.data).toEqual({ group_id: groupId, average_rating: 4, review_count: 1 });
  });
});
