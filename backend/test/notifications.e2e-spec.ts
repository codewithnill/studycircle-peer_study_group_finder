// imports the type of a built nestjs app, so the variable below has a clear type.
import type { INestApplication } from '@nestjs/common';
// imports supertest. it sends http requests to the app in memory and checks the replies.
import request from 'supertest';
// imports the server type that supertest expects.
import type { App } from 'supertest/types';
// imports the prisma client type and the fixed words the test needs.
// safety: the fixed words come from the generated client and are never typed by hand.
import { GroupMemberRole, GroupMemberStatus, Mode, PrismaClient } from '../src/generated/prisma/client';
// imports the helpers that build the test database client and empty every table.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// imports the helper that builds the test app with the same setup as the real server.
import { createTestApp } from './support/create-test-app';
// imports the helper that registers and logs in a test account through the real routes.
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// the exact messages the frontend relies on, written out on purpose.
const UNAUTHENTICATED_MESSAGE = 'Please log in to continue';
const NOTIFICATION_NOT_FOUND_MESSAGE = 'This notification does not exist';
const TOO_MANY_REQUESTS_MESSAGE = 'Too many requests. Please try again later';

// the test accounts. safety: these are made-up passwords for the empty test database only.
const LEADER = { name: 'Group Leader', email: 'leader@example.com', password: 'Correct-horse-9' };
const MEMBER = { name: 'Group Member', email: 'member@example.com', password: 'Correct-horse-9' };

// the exact keys of one notification, sorted a to z.
// safety: no user_id and no raw payload object, so nothing extra stored in the json can be sent.
const NOTIFICATION_KEYS = [
  'created_at',
  'group_id',
  'group_title',
  'id',
  'is_read',
  'message',
  'read_at',
  'related_id',
  'type',
];

// builds the three-key error body, so each check reads in one short line.
function errorBody(statusCode: number, message: string) {
  return { status_code: statusCode, message, errors: [] };
}

// these tests check the four bell routes from the outside, the same way the frontend will call them.
describe('notification routes (e2e)', () => {
  // the test database client. it sets up states and reads rows back.
  let prisma: PrismaClient;
  // a fresh app for every test. a fresh app also means fresh rate limit counts.
  let app: INestApplication<App>;

  // saves one notification straight in the test database, and gives back its id.
  // "minutesAgo" sets the time, so the order tests do not depend on how fast the computer is.
  async function seedNotification(userId: number, minutesAgo: number, extra: Record<string, unknown> = {}) {
    const row = await prisma.notification.create({
      data: {
        userId,
        type: 'join_request_approved',
        payload: {
          group_id: 12,
          group_title: 'Graph Theory Prep',
          message: `Note from ${minutesAgo} minutes ago`,
          related_id: 40,
          ...extra,
        },
        createdAt: new Date(Date.now() - minutesAgo * 60 * 1000),
      },
      select: { id: true },
    });
    return row.id;
  }

  // the four routes, called through the real app as the given person.
  function listMine(account: LoggedInAccount, query = '') {
    return request(app.getHttpServer()).get(`/api/v1/users/me/notifications${query}`).set('Cookie', account.cookie);
  }

  function unreadCount(account: LoggedInAccount) {
    return request(app.getHttpServer()).get('/api/v1/users/me/notifications/unread-count').set('Cookie', account.cookie);
  }

  function markRead(account: LoggedInAccount, id: number | string) {
    return request(app.getHttpServer()).post(`/api/v1/notifications/${id}/read`).set('Cookie', account.cookie);
  }

  function markAllRead(account: LoggedInAccount) {
    return request(app.getHttpServer()).post('/api/v1/users/me/notifications/read-all').set('Cookie', account.cookie);
  }

  // runs once before all tests. builds the test database client. the guard runs inside the helper.
  beforeAll(() => {
    prisma = createTestPrisma();
  });

  // runs once after all tests. closes the connection, so jest can exit cleanly.
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // runs before each test: empty every table and build a fresh app.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    app = await createTestApp();
  });

  // runs after each test. closes the app and its own database connection.
  afterEach(async () => {
    await app.close();
  });

  // safety: all four routes need a login.
  it('gives 401 on all four routes without a cookie', async () => {
    const server = app.getHttpServer();
    const replies = [
      await request(server).get('/api/v1/users/me/notifications'),
      await request(server).get('/api/v1/users/me/notifications/unread-count'),
      await request(server).post('/api/v1/notifications/1/read'),
      await request(server).post('/api/v1/users/me/notifications/read-all'),
    ];
    for (const res of replies) {
      expect(res.status).toBe(401);
      expect(res.body).toEqual(errorBody(401, UNAUTHENTICATED_MESSAGE));
    }
  });

  // the whole journey from a real action: a new session lands in the member's bell list.
  it('shows a notification saved by a real action, with the badge count', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    const subject = await prisma.subject.create({ data: { name: 'Data Structures' } });
    const group = await prisma.group.create({
      data: {
        title: 'Graph Theory Prep',
        subjectId: subject.id,
        leaderId: leader.id,
        description: 'Made by the test.',
        mode: Mode.online,
        maxSize: 5,
      },
    });
    await prisma.groupMember.createMany({
      data: [
        { groupId: group.id, userId: leader.id, role: GroupMemberRole.leader, status: GroupMemberStatus.active },
        { groupId: group.id, userId: member.id, role: GroupMemberRole.member, status: GroupMemberStatus.active },
      ],
    });

    // the leader plans a session through the real route.
    const session = await request(app.getHttpServer())
      .post(`/api/v1/groups/${group.id}/sessions`)
      .set('Cookie', leader.cookie)
      .send({
        title: 'Linked list practice',
        scheduled_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        duration_minutes: 90,
        mode: 'online',
        meeting_link: 'https://meet.example.com/abc-defg',
      })
      .expect(201);

    // the member's badge shows 1, and the bell list shows the flat reply shape.
    expect((await unreadCount(member).expect(200)).body.data).toEqual({ unread_count: 1 });
    const res = await listMine(member).expect(200);
    expect(Object.keys(res.body.data[0]).sort()).toEqual(NOTIFICATION_KEYS);
    expect(res.body.data[0]).toMatchObject({
      type: 'session_created',
      group_id: group.id,
      group_title: 'Graph Theory Prep',
      message: 'New session in Graph Theory Prep: Linked list practice',
      related_id: session.body.data.id,
      is_read: false,
      read_at: null,
    });
    // the leader did the action, so the leader's bell stays empty.
    expect((await unreadCount(leader).expect(200)).body.data).toEqual({ unread_count: 0 });
  });

  // the list: only the person's own rows, the newest first, with pages, and the unread filter.
  it('lists only the own notifications, newest first, with pages and the unread filter', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    const oldest = await seedNotification(member.id, 30);
    const middle = await seedNotification(member.id, 20);
    const newest = await seedNotification(member.id, 10, { secret: 'never sent' });
    // someone else's row never shows.
    await seedNotification(leader.id, 5);
    // one row is already read.
    await prisma.notification.update({ where: { id: middle }, data: { readAt: new Date() } });

    const all = await listMine(member).expect(200);
    expect((all.body.data as { id: number }[]).map((note) => note.id)).toEqual([newest, middle, oldest]);
    expect(all.body.meta).toEqual({ page: 1, limit: 10, total: 3, total_pages: 1 });
    // safety: an extra key stored in the json never reaches the reply.
    expect(JSON.stringify(all.body).includes('never sent')).toBe(false);

    const unread = await listMine(member, '?unread=true').expect(200);
    expect((unread.body.data as { id: number }[]).map((note) => note.id)).toEqual([newest, oldest]);

    const page2 = await listMine(member, '?page=2&limit=2').expect(200);
    expect((page2.body.data as { id: number }[]).map((note) => note.id)).toEqual([oldest]);
    expect(page2.body.meta).toEqual({ page: 2, limit: 2, total: 3, total_pages: 2 });

    // a bad filter word and an unknown query key give 400.
    await listMine(member, '?unread=yes').expect(400);
    await listMine(member, '?user_id=1').expect(400);
  });

  // mark one: twice is fine and keeps the first time. another person's id and a bad id give the same 404.
  it('marks one as read, keeps the first read time, and hides other people’s rows', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    const mine = await seedNotification(member.id, 10);
    const theirs = await seedNotification(leader.id, 10);

    const first = await markRead(member, mine).expect(200);
    expect(first.body.data).toMatchObject({ id: mine, is_read: true });
    expect(first.body.data.read_at).not.toBeNull();

    const second = await markRead(member, mine).expect(200);
    expect(second.body.data.read_at).toBe(first.body.data.read_at);
    expect((await unreadCount(member).expect(200)).body.data).toEqual({ unread_count: 0 });

    // safety: another person's notification gets the same 404 as an unknown id, and stays unread.
    for (const id of [theirs, 99999, 'abc']) {
      expect((await markRead(member, id).expect(404)).body).toEqual(errorBody(404, NOTIFICATION_NOT_FOUND_MESSAGE));
    }
    expect((await prisma.notification.findUniqueOrThrow({ where: { id: theirs } })).readAt).toBeNull();
  });

  // mark all: only the person's own unread rows change, and the count comes back.
  it('marks all own unread notifications as read and leaves other people’s rows alone', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    await seedNotification(member.id, 30);
    await seedNotification(member.id, 20);
    const theirs = await seedNotification(leader.id, 10);

    expect((await markAllRead(member).expect(200)).body.data).toEqual({ updated_count: 2 });
    expect((await unreadCount(member).expect(200)).body.data).toEqual({ unread_count: 0 });
    // a second call finds nothing left to change.
    expect((await markAllRead(member).expect(200)).body.data).toEqual({ updated_count: 0 });
    // the other person's row is untouched.
    expect((await prisma.notification.findUniqueOrThrow({ where: { id: theirs } })).readAt).toBeNull();
  });

  // the rate limit: 10 "mark all" calls per minute from one address. the 11th gets 429 with the plain sentence.
  it('allows 10 "mark all" calls per minute and refuses the 11th with 429', async () => {
    const member = await registerAndLogin(app, MEMBER);

    for (let i = 0; i < 10; i += 1) {
      await markAllRead(member).expect(200);
    }

    const limited = await markAllRead(member).expect(429);
    expect(limited.body).toEqual(errorBody(429, TOO_MANY_REQUESTS_MESSAGE));
    expect(limited.headers['retry-after']).toBeDefined();
  });
});
