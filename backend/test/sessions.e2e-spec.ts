// imports the type of a built nestjs app, so the variable below has a clear type.
import type { INestApplication } from '@nestjs/common';
// imports supertest. it sends http requests to the app in memory and checks the replies.
import request from 'supertest';
// imports the server type that supertest expects.
import type { App } from 'supertest/types';
// imports the prisma client type, the type tools, and the fixed words the test needs.
// safety: the fixed words come from the generated client and are never typed by hand.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  Mode,
  Prisma,
  PrismaClient,
  SessionStatus,
  UserStatus,
} from '../src/generated/prisma/client';
// imports the helpers that build the test database client and empty every table.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// imports the helper that builds the test app with the same setup as the real server.
import { createTestApp } from './support/create-test-app';
// imports the helper that registers and logs in a test account through the real routes.
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// the exact messages the frontend relies on. they are written out on purpose,
// so a changed message makes this test fail and forces a decision.
const UNAUTHENTICATED_MESSAGE = 'Please log in to continue';
const GROUP_NOT_FOUND_MESSAGE = 'This group does not exist';
const LEADER_ONLY_MESSAGE = 'Only the group leader can do this';
const TOO_MANY_REQUESTS_MESSAGE = 'Too many requests. Please try again later';
const SESSION_NOT_FOUND_MESSAGE = 'This session does not exist';
const START_IN_PAST_MESSAGE = 'The session must start in the future';
const START_TOO_FAR_MESSAGE = 'The session must start within one year';
const LOCATION_REQUIRED_MESSAGE = 'An in-person session needs a location';
const LOCATION_NOT_ALLOWED_MESSAGE = 'An online session cannot have a location';
const LINK_REQUIRED_MESSAGE = 'An online session needs a meeting link';
const NOT_SCHEDULED_MESSAGE = 'This session is no longer scheduled';
const NOT_STARTED_MESSAGE = 'A session can be marked as completed only after it starts';
const ENDED_EDIT_MESSAGE = 'A session that has ended cannot be edited';
const ATTEND_CLOSED_MESSAGE = 'Replies close when the session starts';
const NOT_COMPLETED_MESSAGE = 'Attendance can be marked only after the session is completed';
const GROUP_ARCHIVED_MESSAGE = 'Sessions cannot be changed in an archived group';
const GROUP_CLOSED_MESSAGE = 'New sessions cannot be planned in a closed group';
const ATTENDANCE_DUPLICATE_MESSAGE = 'Each person can appear only once in the list';
const ATTENDANCE_NOT_ALLOWED_MESSAGE = 'Attendance can be marked only for members of this group';

// the test accounts. each test uses at most four, because register and login allow five per minute.
// safety: these are made-up passwords for the empty test database only.
const LEADER = { name: 'Group Leader', email: 'leader@example.com', password: 'Correct-horse-9' };
const MEMBER = { name: 'Group Member', email: 'member@example.com', password: 'Correct-horse-9' };
const SECOND = { name: 'Second Member', email: 'second@example.com', password: 'Correct-horse-9' };
const STRANGER = { name: 'Stranger Student', email: 'stranger@example.com', password: 'Correct-horse-9' };

// the exact keys of one session in a list, sorted a to z.
// safety: no created_by, no email, and no other private field.
const SESSION_VIEW_KEYS = [
  'attending_count',
  'cancel_reason',
  'created_at',
  'description',
  'duration_minutes',
  'ends_at',
  'group_id',
  'group_title',
  'i_am_attending',
  'id',
  'location',
  'meeting_link',
  'mode',
  'scheduled_at',
  'status',
  'title',
  'topic',
  'updated_at',
];

// the session page has the same keys plus the "who is attending" list.
const SESSION_DETAILS_KEYS = [...SESSION_VIEW_KEYS, 'attendees'].sort();

// one hour in milliseconds.
const HOUR_MS = 60 * 60 * 1000;

// a date a number of hours from now. a negative number gives a date in the past.
function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * HOUR_MS);
}

// builds the three-key error body, so each check reads in one short line.
function errorBody(statusCode: number, message: string) {
  return { status_code: statusCode, message, errors: [] };
}

// a correct create body for an online session two days from now, in snake_case like the frontend sends it.
function sessionBody(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Linked list practice',
    scheduled_at: hoursFromNow(48).toISOString(),
    duration_minutes: 90,
    mode: 'online',
    meeting_link: 'https://meet.example.com/abc-defg',
    ...overrides,
  };
}

// these tests check the session routes from the outside, the same way the frontend will call them.
describe('session routes (e2e)', () => {
  // the test database client. it sets up states and reads rows back.
  let prisma: PrismaClient;
  // a fresh app for every test. a fresh app also means fresh rate limit counts.
  let app: INestApplication<App>;
  // an active subject, made fresh for every test.
  let subjectId: number;

  // makes a group and its leader row straight in the test database, and gives back the new group id.
  async function seedGroup(
    leaderId: number,
    data: Partial<Prisma.GroupUncheckedCreateInput> = {},
  ): Promise<number> {
    const group = await prisma.group.create({
      data: {
        title: 'Graph Theory Prep',
        subjectId,
        leaderId,
        description: 'Made by the test.',
        mode: Mode.online,
        maxSize: 5,
        ...data,
      },
      select: { id: true },
    });
    await prisma.groupMember.create({
      data: { groupId: group.id, userId: leaderId, role: GroupMemberRole.leader, status: GroupMemberStatus.active },
    });
    return group.id;
  }

  // adds a person to a group straight in the test database, as an active member.
  async function addMember(groupId: number, userId: number) {
    await prisma.groupMember.create({
      data: { groupId, userId, role: GroupMemberRole.member, status: GroupMemberStatus.active },
    });
  }

  // makes a session straight in the test database, for states the api cannot create (like a past start).
  async function seedSession(
    groupId: number,
    createdBy: number,
    data: Partial<Prisma.StudySessionUncheckedCreateInput> = {},
  ): Promise<number> {
    const session = await prisma.studySession.create({
      data: {
        groupId,
        createdBy,
        title: 'Seeded session',
        scheduledAt: hoursFromNow(24),
        durationMinutes: 60,
        mode: Mode.online,
        meetingLink: 'https://meet.example.com/seeded',
        ...data,
      },
      select: { id: true },
    });
    return session.id;
  }

  // the routes, called through the real app as the given person.
  function createSession(account: LoggedInAccount, groupId: number | string, body: object) {
    return request(app.getHttpServer())
      .post(`/api/v1/groups/${groupId}/sessions`)
      .set('Cookie', account.cookie)
      .send(body);
  }

  function listSessions(account: LoggedInAccount, groupId: number | string, query = '') {
    return request(app.getHttpServer()).get(`/api/v1/groups/${groupId}/sessions${query}`).set('Cookie', account.cookie);
  }

  function myUpcoming(account: LoggedInAccount, query = '') {
    return request(app.getHttpServer()).get(`/api/v1/users/me/sessions/upcoming${query}`).set('Cookie', account.cookie);
  }

  function getSession(account: LoggedInAccount, sessionId: number | string) {
    return request(app.getHttpServer()).get(`/api/v1/sessions/${sessionId}`).set('Cookie', account.cookie);
  }

  function updateSession(account: LoggedInAccount, sessionId: number | string, body: object) {
    return request(app.getHttpServer()).patch(`/api/v1/sessions/${sessionId}`).set('Cookie', account.cookie).send(body);
  }

  function cancelSession(account: LoggedInAccount, sessionId: number | string, body: object = {}) {
    return request(app.getHttpServer())
      .post(`/api/v1/sessions/${sessionId}/cancel`)
      .set('Cookie', account.cookie)
      .send(body);
  }

  function completeSession(account: LoggedInAccount, sessionId: number | string) {
    return request(app.getHttpServer()).post(`/api/v1/sessions/${sessionId}/complete`).set('Cookie', account.cookie);
  }

  function attend(account: LoggedInAccount, sessionId: number | string) {
    return request(app.getHttpServer()).post(`/api/v1/sessions/${sessionId}/attend`).set('Cookie', account.cookie);
  }

  function unattend(account: LoggedInAccount, sessionId: number | string) {
    return request(app.getHttpServer()).delete(`/api/v1/sessions/${sessionId}/attend`).set('Cookie', account.cookie);
  }

  function markAttendance(account: LoggedInAccount, sessionId: number | string, body: object) {
    return request(app.getHttpServer())
      .put(`/api/v1/sessions/${sessionId}/attendance`)
      .set('Cookie', account.cookie)
      .send(body);
  }

  // runs once before all tests. builds the test database client. the guard runs inside the helper.
  beforeAll(() => {
    prisma = createTestPrisma();
  });

  // runs once after all tests. closes the connection, so jest can exit cleanly.
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // runs before each test: empty every table, build a fresh app, and make one active subject.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    app = await createTestApp();
    subjectId = (await prisma.subject.create({ data: { name: 'Data Structures' } })).id;
  });

  // runs after each test. closes the app and its own database connection.
  afterEach(async () => {
    await app.close();
  });

  // safety: all ten routes need a login.
  it('gives 401 on all ten routes without a cookie', async () => {
    const server = app.getHttpServer();
    const replies = [
      await request(server).post('/api/v1/groups/1/sessions').send(sessionBody()),
      await request(server).get('/api/v1/groups/1/sessions'),
      await request(server).get('/api/v1/users/me/sessions/upcoming'),
      await request(server).get('/api/v1/sessions/1'),
      await request(server).patch('/api/v1/sessions/1').send({ title: 'New title' }),
      await request(server).post('/api/v1/sessions/1/cancel'),
      await request(server).post('/api/v1/sessions/1/complete'),
      await request(server).post('/api/v1/sessions/1/attend'),
      await request(server).delete('/api/v1/sessions/1/attend'),
      await request(server).put('/api/v1/sessions/1/attendance').send({ records: [] }),
    ];
    for (const res of replies) {
      expect(res.status).toBe(401);
      expect(res.body).toEqual(errorBody(401, UNAUTHENTICATED_MESSAGE));
    }
  });

  describe('POST /api/v1/groups/:id/sessions', () => {
    // the main path: the leader plans a session, the reply has the safe shape, and the members are told.
    it('lets the leader create a session and tells the other active members', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await addMember(groupId, second.id);
      // a suspended member is skipped by the notification.
      await prisma.user.update({ where: { id: second.id }, data: { status: UserStatus.suspended } });

      const body = sessionBody();
      const res = await createSession(leader, groupId, body).expect(201);

      expect(Object.keys(res.body.data).sort()).toEqual(SESSION_DETAILS_KEYS);
      expect(res.body.data).toMatchObject({
        group_id: groupId,
        group_title: 'Graph Theory Prep',
        title: 'Linked list practice',
        scheduled_at: body.scheduled_at,
        duration_minutes: 90,
        mode: 'online',
        location: null,
        meeting_link: 'https://meet.example.com/abc-defg',
        status: 'scheduled',
        cancel_reason: null,
        attending_count: 0,
        i_am_attending: false,
        attendees: [],
      });
      // the end time is the start plus 90 minutes, worked out by the server.
      expect(new Date(res.body.data.ends_at as string).getTime() - new Date(body.scheduled_at).getTime()).toBe(
        90 * 60 * 1000,
      );

      // the creator is saved from the login cookie.
      const row = await prisma.studySession.findUniqueOrThrow({ where: { id: res.body.data.id as number } });
      expect(row.createdBy).toBe(leader.id);

      // only the active member got the notification: not the leader, and not the suspended member.
      const notes = await prisma.notification.findMany({ where: { type: 'session_created' } });
      expect(notes.map((note) => note.userId)).toEqual([member.id]);
      expect(notes[0].payload).toEqual({
        group_id: groupId,
        group_title: 'Graph Theory Prep',
        message: 'New session in Graph Theory Prep: Linked list practice',
        related_id: res.body.data.id,
      });
    });

    // a time in bangladesh time is stored and sent back in utc, with the same moment.
    it('stores a +06:00 time and sends it back in utc', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      // the same moment two days from now, written on the bangladesh clock.
      const moment = hoursFromNow(48);
      const dhakaText = `${new Date(moment.getTime() + 6 * HOUR_MS).toISOString().slice(0, 19)}+06:00`;

      const res = await createSession(leader, groupId, sessionBody({ scheduled_at: dhakaText })).expect(201);

      expect(res.body.data.scheduled_at).toBe(new Date(dhakaText).toISOString());
      expect(res.body.data.scheduled_at).toMatch(/Z$/);
    });

    // the time rules: no zone gives 400 with the field named, a past start and a start too far ahead give clear 400s.
    it('refuses a time with no zone, a past start, and a start more than one year ahead', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);

      const noZone = await createSession(leader, groupId, sessionBody({ scheduled_at: '2027-01-10T18:00:00' })).expect(400);
      expect(noZone.body.message).toBe('Validation failed');
      expect((noZone.body.errors as { field: string }[]).map((error) => error.field)).toContain('scheduled_at');

      const past = sessionBody({ scheduled_at: hoursFromNow(-1).toISOString() });
      expect((await createSession(leader, groupId, past).expect(400)).body).toEqual(errorBody(400, START_IN_PAST_MESSAGE));

      const far = sessionBody({ scheduled_at: hoursFromNow(24 * 400).toISOString() });
      expect((await createSession(leader, groupId, far).expect(400)).body).toEqual(errorBody(400, START_TOO_FAR_MESSAGE));

      expect(await prisma.studySession.count()).toBe(0);
    });

    // the place and link rules, the https rule, the length rule, and unknown fields.
    it('refuses a wrong place or link, an http link, a bad length, and an unknown field', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);

      expect((await createSession(leader, groupId, sessionBody({ meeting_link: null })).expect(400)).body).toEqual(
        errorBody(400, LINK_REQUIRED_MESSAGE),
      );
      expect((await createSession(leader, groupId, sessionBody({ location: 'Room 2' })).expect(400)).body).toEqual(
        errorBody(400, LOCATION_NOT_ALLOWED_MESSAGE),
      );
      expect(
        (await createSession(leader, groupId, sessionBody({ mode: 'in_person', meeting_link: null })).expect(400)).body,
      ).toEqual(errorBody(400, LOCATION_REQUIRED_MESSAGE));

      // safety: an http link, a javascript link, a bad length, and a "status" field fail the form checks.
      for (const overrides of [
        { meeting_link: 'http://meet.example.com/abc' },
        { meeting_link: 'javascript:alert(1)' },
        { duration_minutes: 10 },
        { status: 'completed' },
      ]) {
        const res = await createSession(leader, groupId, sessionBody(overrides)).expect(400);
        expect(res.body.message).toBe('Validation failed');
      }
      expect(await prisma.studySession.count()).toBe(0);
    });

    // an in-person session with a place works, and the session's mode may differ from the group's mode.
    it('creates an in-person session in an online group', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);

      const res = await createSession(
        leader,
        groupId,
        sessionBody({ mode: 'in_person', meeting_link: null, location: 'Library room 2' }),
      ).expect(201);

      expect(res.body.data).toMatchObject({ mode: 'in_person', location: 'Library room 2', meeting_link: null });
    });

    // safety: a member gets 403, a stranger gets 404, an unknown group and a word as the id give 404.
    it('refuses a member with 403 and a stranger with 404', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);

      expect((await createSession(member, groupId, sessionBody()).expect(403)).body).toEqual(
        errorBody(403, LEADER_ONLY_MESSAGE),
      );
      for (const id of [groupId, 99999, 'abc']) {
        expect((await createSession(stranger, id, sessionBody()).expect(404)).body).toEqual(
          errorBody(404, GROUP_NOT_FOUND_MESSAGE),
        );
      }
      expect(await prisma.studySession.count()).toBe(0);
      expect(await prisma.notification.count()).toBe(0);
    });

    // an archived group refuses new sessions (409), the same rule as the member routes.
    it('refuses a new session in an archived group with 409', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id, { status: GroupStatus.archived });

      expect((await createSession(leader, groupId, sessionBody()).expect(409)).body).toEqual(
        errorBody(409, GROUP_ARCHIVED_MESSAGE),
      );
    });

    // a closed group has finished its goal, so it takes no new sessions.
    it('refuses a new session in a closed group with 409', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id, { status: GroupStatus.closed });

      expect((await createSession(leader, groupId, sessionBody()).expect(409)).body).toEqual(
        errorBody(409, GROUP_CLOSED_MESSAGE),
      );
      expect(await prisma.studySession.count()).toBe(0);
    });

    // the rate limit: 10 creates per minute from one address. the 11th gets 429 with the plain sentence.
    it('allows 10 creates per minute and refuses the 11th with 429', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);

      // each call sends an empty body, so it gives 400, but it still counts toward the limit.
      for (let i = 0; i < 10; i += 1) {
        await createSession(leader, groupId, {}).expect(400);
      }

      const limited = await createSession(leader, groupId, {}).expect(429);
      expect(limited.body).toEqual(errorBody(429, TOO_MANY_REQUESTS_MESSAGE));
      expect(limited.headers['retry-after']).toBeDefined();
    });
  });

  describe('GET /api/v1/sessions/:id and the removed member', () => {
    // safety: a stranger, an unknown session, and a word as the id all get the same 404.
    it('shows a member the session and gives a stranger the same 404 as an unknown id', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const sessionId = await seedSession(groupId, leader.id);

      const res = await getSession(member, sessionId).expect(200);
      expect(res.body.data).toMatchObject({ id: sessionId, group_id: groupId });

      for (const id of [sessionId, 99999, 'abc']) {
        expect((await getSession(stranger, id).expect(404)).body).toEqual(errorBody(404, SESSION_NOT_FOUND_MESSAGE));
      }
      // safety: no email of anyone is in the reply.
      expect(JSON.stringify(res.body).includes('@example.com')).toBe(false);
    });

    // the core rule: a removed member, with their own account, loses access to sessions at once.
    it('takes away every session right from a removed member at once', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const sessionId = await seedSession(groupId, leader.id);

      // before: the member sees the session, says "I will attend", and sees it on the dashboard.
      await getSession(member, sessionId).expect(200);
      await attend(member, sessionId).expect(200);
      expect((await myUpcoming(member).expect(200)).body.meta.total).toBe(1);

      // the leader removes the member through the real member route.
      await request(app.getHttpServer())
        .delete(`/api/v1/groups/${groupId}/members/${member.id}`)
        .set('Cookie', leader.cookie)
        .expect(200);

      // after: every session route refuses the removed member, with their own login.
      expect((await getSession(member, sessionId).expect(404)).body).toEqual(errorBody(404, SESSION_NOT_FOUND_MESSAGE));
      expect((await listSessions(member, groupId).expect(404)).body).toEqual(errorBody(404, GROUP_NOT_FOUND_MESSAGE));
      expect((await attend(member, sessionId).expect(404)).body).toEqual(errorBody(404, SESSION_NOT_FOUND_MESSAGE));
      expect((await unattend(member, sessionId).expect(404)).body).toEqual(errorBody(404, SESSION_NOT_FOUND_MESSAGE));
      expect((await myUpcoming(member).expect(200)).body).toMatchObject({ data: [], meta: { total: 0 } });

      // the leader no longer counts the removed member, but the row stays as history (decision 10).
      const view = await getSession(leader, sessionId).expect(200);
      expect(view.body.data).toMatchObject({ attending_count: 0, attendees: [] });
      expect(await prisma.sessionAttendance.count({ where: { sessionId, userId: member.id } })).toBe(1);
    });
  });

  describe('PATCH /api/v1/sessions/:id', () => {
    // the leader changes one field. the other fields stay as they were.
    it('lets the leader change a field and keeps the rest', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      const sessionId = await seedSession(groupId, leader.id);

      const res = await updateSession(leader, sessionId, { title: 'Trees practice' }).expect(200);

      expect(res.body.data).toMatchObject({ title: 'Trees practice', mode: 'online', duration_minutes: 60 });
    });

    // moving online to a room needs a place and the link cleared in the same request.
    it('checks the place rule against the new mode', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      const sessionId = await seedSession(groupId, leader.id);

      expect((await updateSession(leader, sessionId, { mode: 'in_person' }).expect(400)).body).toEqual(
        errorBody(400, LOCATION_REQUIRED_MESSAGE),
      );
      const moved = await updateSession(leader, sessionId, {
        mode: 'in_person',
        location: 'Library room 2',
        meeting_link: null,
      }).expect(200);
      expect(moved.body.data).toMatchObject({ mode: 'in_person', location: 'Library room 2', meeting_link: null });
    });

    // safety: a direct api call must not change a session that is over. a running session may still be edited.
    it('refuses an edit after the end time with 409, but allows it while the session runs', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      // both last 60 minutes. one ended an hour ago, and one started half an hour ago.
      const endedId = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(-2) });
      const runningId = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(-0.5) });

      expect((await updateSession(leader, endedId, { title: 'New title' }).expect(409)).body).toEqual(
        errorBody(409, ENDED_EDIT_MESSAGE),
      );
      // moving the old session into the future is an edit too.
      await updateSession(leader, endedId, { scheduled_at: hoursFromNow(24).toISOString() }).expect(409);
      expect((await prisma.studySession.findUniqueOrThrow({ where: { id: endedId } })).title).toBe('Seeded session');

      await updateSession(leader, runningId, { title: 'New title' }).expect(200);
    });

    // an empty body, a member, a stranger, a cancelled session, and an archived group are all refused.
    it('refuses an empty body, a member, a stranger, a final session, and an archived group', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const sessionId = await seedSession(groupId, leader.id);
      const cancelledId = await seedSession(groupId, leader.id, { status: SessionStatus.cancelled });
      const archivedGroupId = await seedGroup(leader.id, { status: GroupStatus.archived });
      const archivedSessionId = await seedSession(archivedGroupId, leader.id);

      await updateSession(leader, sessionId, {}).expect(400);
      expect((await updateSession(member, sessionId, { title: 'New title' }).expect(403)).body).toEqual(
        errorBody(403, LEADER_ONLY_MESSAGE),
      );
      expect((await updateSession(stranger, sessionId, { title: 'New title' }).expect(404)).body).toEqual(
        errorBody(404, SESSION_NOT_FOUND_MESSAGE),
      );
      expect((await updateSession(leader, cancelledId, { title: 'New title' }).expect(409)).body).toEqual(
        errorBody(409, NOT_SCHEDULED_MESSAGE),
      );
      expect((await updateSession(leader, archivedSessionId, { title: 'New title' }).expect(409)).body).toEqual(
        errorBody(409, GROUP_ARCHIVED_MESSAGE),
      );
      expect((await prisma.studySession.findUniqueOrThrow({ where: { id: sessionId } })).title).toBe('Seeded session');
    });
  });

  describe('cancel and complete', () => {
    // the leader cancels with a reason. the members are told, and a second cancel is refused.
    it('cancels a session, tells the members, and refuses a second cancel', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const sessionId = await seedSession(groupId, leader.id);

      const res = await cancelSession(leader, sessionId, { cancel_reason: 'The exam moved' }).expect(200);
      expect(res.body.data).toMatchObject({ status: 'cancelled', cancel_reason: 'The exam moved' });

      const notes = await prisma.notification.findMany({ where: { type: 'session_cancelled' } });
      expect(notes.map((note) => note.userId)).toEqual([member.id]);
      expect(notes[0].payload).toMatchObject({
        message: 'A session in Graph Theory Prep was cancelled: Seeded session',
        related_id: sessionId,
      });

      expect((await cancelSession(leader, sessionId).expect(409)).body).toEqual(errorBody(409, NOT_SCHEDULED_MESSAGE));
      expect(await prisma.notification.count({ where: { type: 'session_cancelled' } })).toBe(1);
    });

    // a member cannot cancel or complete, and a stranger gets 404.
    it('refuses a member with 403 and a stranger with 404', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const sessionId = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(-2) });

      expect((await cancelSession(member, sessionId).expect(403)).body).toEqual(errorBody(403, LEADER_ONLY_MESSAGE));
      expect((await completeSession(member, sessionId).expect(403)).body).toEqual(errorBody(403, LEADER_ONLY_MESSAGE));
      expect((await cancelSession(stranger, sessionId).expect(404)).body).toEqual(
        errorBody(404, SESSION_NOT_FOUND_MESSAGE),
      );
      expect((await completeSession(stranger, sessionId).expect(404)).body).toEqual(
        errorBody(404, SESSION_NOT_FOUND_MESSAGE),
      );
      expect((await prisma.studySession.findUniqueOrThrow({ where: { id: sessionId } })).status).toBe(
        SessionStatus.scheduled,
      );
    });

    // "Mark as completed" works only after the start, and only once.
    it('completes a started session and refuses a future one', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      const futureId = await seedSession(groupId, leader.id);
      const startedId = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(-2) });

      expect((await completeSession(leader, futureId).expect(409)).body).toEqual(errorBody(409, NOT_STARTED_MESSAGE));

      const res = await completeSession(leader, startedId).expect(200);
      expect(res.body.data).toMatchObject({ status: 'completed' });
      expect((await completeSession(leader, startedId).expect(409)).body).toEqual(errorBody(409, NOT_SCHEDULED_MESSAGE));
    });
  });

  describe('"I will attend"', () => {
    // pressing it twice and taking it back twice both give the same result, never an error.
    it('saves a reply once, counts it, and takes it back', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const sessionId = await seedSession(groupId, leader.id);

      const first = await attend(member, sessionId).expect(200);
      expect(first.body.data).toEqual({ session_id: sessionId, i_am_attending: true, attending_count: 1 });
      await attend(member, sessionId).expect(200);
      const both = await attend(leader, sessionId).expect(200);
      expect(both.body.data.attending_count).toBe(2);

      // the session page shows who is attending, with only the safe fields.
      const page = await getSession(member, sessionId).expect(200);
      expect(page.body.data).toMatchObject({ attending_count: 2, i_am_attending: true });
      expect(Object.keys(page.body.data.attendees[0]).sort()).toEqual(['attended', 'name', 'user_id']);

      const back = await unattend(member, sessionId).expect(200);
      expect(back.body.data).toEqual({ session_id: sessionId, i_am_attending: false, attending_count: 1 });
      await unattend(member, sessionId).expect(200);
      expect(await prisma.sessionAttendance.count({ where: { sessionId } })).toBe(1);
    });

    // replies close at the start time, and a cancelled session or an archived group takes no replies.
    it('refuses replies after the start, on a cancelled session, and in an archived group', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const startedId = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(-0.1) });
      const cancelledId = await seedSession(groupId, leader.id, { status: SessionStatus.cancelled });
      const archivedGroupId = await seedGroup(leader.id, { status: GroupStatus.archived });
      const archivedSessionId = await seedSession(archivedGroupId, leader.id);

      expect((await attend(member, startedId).expect(409)).body).toEqual(errorBody(409, ATTEND_CLOSED_MESSAGE));
      expect((await unattend(member, startedId).expect(409)).body).toEqual(errorBody(409, ATTEND_CLOSED_MESSAGE));
      expect((await attend(member, cancelledId).expect(409)).body).toEqual(errorBody(409, NOT_SCHEDULED_MESSAGE));
      expect((await attend(leader, archivedSessionId).expect(409)).body).toEqual(errorBody(409, GROUP_ARCHIVED_MESSAGE));
      expect(await prisma.sessionAttendance.count()).toBe(0);
    });
  });

  describe('PUT /api/v1/sessions/:id/attendance', () => {
    // the leader marks who came after "Mark as completed", and the session page shows the marks.
    it('saves the marks on a completed session', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const sessionId = await seedSession(groupId, leader.id, {
        scheduledAt: hoursFromNow(-3),
        status: SessionStatus.completed,
      });

      const res = await markAttendance(leader, sessionId, {
        records: [
          { user_id: member.id, attended: true },
          { user_id: leader.id, attended: false },
        ],
      }).expect(200);

      // the marks as an object of "user id: mark", so the check does not depend on the order of the list.
      const marks = Object.fromEntries(
        (res.body.data.attendees as { user_id: number; attended: boolean }[]).map((item) => [item.user_id, item.attended]),
      );
      expect(marks).toEqual({ [leader.id]: false, [member.id]: true });

      // the leader can fix a mark later by sending it again.
      await markAttendance(leader, sessionId, { records: [{ user_id: leader.id, attended: true }] }).expect(200);
      const row = await prisma.sessionAttendance.findUniqueOrThrow({
        where: { sessionId_userId: { sessionId, userId: leader.id } },
      });
      expect(row.attended).toBe(true);
    });

    // marks need a completed session, no stranger, no person twice, and the leader.
    it('refuses a scheduled session, a stranger in the list, a person twice, and a member', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const scheduledId = await seedSession(groupId, leader.id);
      const completedId = await seedSession(groupId, leader.id, {
        scheduledAt: hoursFromNow(-3),
        status: SessionStatus.completed,
      });
      const oneMark = { records: [{ user_id: member.id, attended: true }] };

      expect((await markAttendance(leader, scheduledId, oneMark).expect(409)).body).toEqual(
        errorBody(409, NOT_COMPLETED_MESSAGE),
      );
      expect(
        (await markAttendance(leader, completedId, { records: [{ user_id: stranger.id, attended: true }] }).expect(400))
          .body,
      ).toEqual(errorBody(400, ATTENDANCE_NOT_ALLOWED_MESSAGE));
      expect(
        (
          await markAttendance(leader, completedId, {
            records: [
              { user_id: member.id, attended: true },
              { user_id: member.id, attended: false },
            ],
          }).expect(400)
        ).body,
      ).toEqual(errorBody(400, ATTENDANCE_DUPLICATE_MESSAGE));
      expect((await markAttendance(member, completedId, oneMark).expect(403)).body).toEqual(
        errorBody(403, LEADER_ONLY_MESSAGE),
      );
      expect((await markAttendance(leader, completedId, { records: [] }).expect(400)).body.message).toBe(
        'Validation failed',
      );
      expect(await prisma.sessionAttendance.count()).toBe(0);
    });
  });

  describe('the two lists', () => {
    // the group list: upcoming means "not ended yet", the soonest first, and cancelled sessions still show.
    // past means "ended", the newest first. paging works with the meta block.
    it('lists upcoming and past sessions in the right order, with pages', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const running = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(-0.25), durationMinutes: 60 });
      const tomorrow = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(24) });
      const later = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(48) });
      const cancelled = await seedSession(groupId, leader.id, {
        scheduledAt: hoursFromNow(72),
        status: SessionStatus.cancelled,
      });
      const ended = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(-48) });
      const older = await seedSession(groupId, leader.id, {
        scheduledAt: hoursFromNow(-96),
        status: SessionStatus.completed,
      });

      const upcoming = await listSessions(member, groupId).expect(200);
      expect((upcoming.body.data as { id: number }[]).map((item) => item.id)).toEqual([
        running,
        tomorrow,
        later,
        cancelled,
      ]);
      expect(upcoming.body.meta).toEqual({ page: 1, limit: 10, total: 4, total_pages: 1 });
      expect(Object.keys(upcoming.body.data[0]).sort()).toEqual(SESSION_VIEW_KEYS);

      const past = await listSessions(member, groupId, '?when=past').expect(200);
      expect((past.body.data as { id: number }[]).map((item) => item.id)).toEqual([ended, older]);

      const page2 = await listSessions(member, groupId, '?page=2&limit=2').expect(200);
      expect((page2.body.data as { id: number }[]).map((item) => item.id)).toEqual([later, cancelled]);
      expect(page2.body.meta).toEqual({ page: 2, limit: 2, total: 4, total_pages: 2 });

      // an unknown "when" word and an unknown query key give 400.
      await listSessions(member, groupId, '?when=later').expect(400);
      await listSessions(member, groupId, '?sort=newest').expect(400);
    });

    // the dashboard: only scheduled sessions that have not ended, from groups where the person is an active member.
    it('shows on the dashboard only the sessions of the live groups of the person', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const running = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(-0.25), durationMinutes: 60 });
      const tomorrow = await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(24) });
      // these four must not show: cancelled, ended, another group, and an archived group.
      await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(12), status: SessionStatus.cancelled });
      await seedSession(groupId, leader.id, { scheduledAt: hoursFromNow(-48) });
      const otherGroupId = await seedGroup(stranger.id, { title: 'Other Group' });
      await seedSession(otherGroupId, stranger.id, { scheduledAt: hoursFromNow(6) });
      const archivedGroupId = await seedGroup(leader.id, { status: GroupStatus.archived });
      await addMember(archivedGroupId, member.id);
      await seedSession(archivedGroupId, leader.id, { scheduledAt: hoursFromNow(6) });

      const res = await myUpcoming(member).expect(200);

      expect((res.body.data as { id: number }[]).map((item) => item.id)).toEqual([running, tomorrow]);
      expect(res.body.data[0]).toMatchObject({ group_id: groupId, group_title: 'Graph Theory Prep' });
      expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 2, total_pages: 1 });

      // the stranger sees only the one session of their own group, never the sessions of the first group.
      const otherRes = await myUpcoming(stranger).expect(200);
      expect((otherRes.body.data as { group_id: number }[]).map((item) => item.group_id)).toEqual([otherGroupId]);
    });
  });
});
