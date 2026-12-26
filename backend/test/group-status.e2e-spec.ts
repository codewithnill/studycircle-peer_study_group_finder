// imports the type of a built nestjs app, so the variable below has a clear type.
import type { INestApplication } from '@nestjs/common';
// imports supertest. it sends http requests to the app in memory and checks the replies.
import request from 'supertest';
// imports the server type that supertest expects.
import type { App } from 'supertest/types';
// imports the prisma client type and the fixed words the test needs.
// safety: the fixed words come from the generated client and are never typed by hand.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  JoinRequestStatus,
  Mode,
  PrismaClient,
  SessionStatus,
} from '../src/generated/prisma/client';
// imports the helpers that build the test database client and empty every table.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// imports the helper that builds the test app with the same setup as the real server.
import { createTestApp } from './support/create-test-app';
// imports the helper that registers and logs in a test account through the real routes.
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// the test accounts.
// safety: these are made-up passwords for the empty test database only.
const LEADER = { name: 'Group Leader', email: 'leader@example.com', password: 'Correct-horse-9' };
const MEMBER = { name: 'Group Member', email: 'member@example.com', password: 'Correct-horse-9' };
const STUDENT = { name: 'Rafi Student', email: 'student@example.com', password: 'Correct-horse-9' };
const STRANGER = { name: 'Stranger Student', email: 'stranger@example.com', password: 'Correct-horse-9' };

// one hour in milliseconds.
const HOUR_MS = 60 * 60 * 1000;

// these tests check the close, archive, and reopen routes from the outside.
describe('group status routes (e2e)', () => {
  // the test database client, the app, and one subject, made fresh for every test.
  let prisma: PrismaClient;
  let app: INestApplication<App>;
  let subjectId: number;

  // calls one of the three status routes as the given person.
  function act(account: LoggedInAccount, groupId: number, action: 'close' | 'archive' | 'reopen') {
    return request(app.getHttpServer()).post(`/api/v1/groups/${groupId}/${action}`).set('Cookie', account.cookie);
  }

  // makes a group with its leader and one member straight in the test database, and gives back the group id.
  async function seedGroup(leaderId: number, memberId: number, status: GroupStatus = GroupStatus.active) {
    const group = await prisma.group.create({
      data: {
        title: 'Graph Prep',
        subjectId,
        leaderId,
        description: 'Made by the test.',
        mode: Mode.online,
        maxSize: 5,
        status,
        members: {
          create: [
            { userId: leaderId, role: GroupMemberRole.leader, status: GroupMemberStatus.active },
            { userId: memberId, role: GroupMemberRole.member, status: GroupMemberStatus.active },
          ],
        },
      },
      select: { id: true },
    });
    return group.id;
  }

  // makes a session that starts the given number of hours from now. a negative number means it already started.
  async function seedSession(groupId: number, createdBy: number, hours: number) {
    const session = await prisma.studySession.create({
      data: {
        groupId,
        createdBy,
        title: 'Seeded session',
        scheduledAt: new Date(Date.now() + hours * HOUR_MS),
        durationMinutes: 60,
        mode: Mode.online,
        meetingLink: 'https://meet.example.com/seeded',
      },
      select: { id: true },
    });
    return session.id;
  }

  // builds the test database client once.
  beforeAll(() => {
    prisma = createTestPrisma();
  });

  // closes the connection, so jest can exit cleanly.
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // empties every table and builds a fresh app before each test.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    app = await createTestApp();
    subjectId = (await prisma.subject.create({ data: { name: 'Data Structures' } })).id;
  });

  // closes the app after each test.
  afterEach(async () => {
    await app.close();
  });

  // safety: all three routes need a login.
  it('gives 401 on all three routes without a cookie', async () => {
    for (const action of ['close', 'archive', 'reopen']) {
      await request(app.getHttpServer()).post(`/api/v1/groups/1/${action}`).expect(401);
    }
  });

  // closing changes the status, rejects the waiting request, cancels only the unstarted session, and tells the member.
  it('closes a group and ends what was waiting', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    const student = await registerAndLogin(app, STUDENT);
    const groupId = await seedGroup(leader.id, member.id);
    const waiting = await prisma.joinRequest.create({
      data: { groupId, userId: student.id, status: JoinRequestStatus.pending },
    });
    const futureId = await seedSession(groupId, leader.id, 24);
    const runningId = await seedSession(groupId, leader.id, -0.5);

    const res = await act(leader, groupId, 'close').expect(200);

    expect(res.body.data).toMatchObject({ id: groupId, status: 'closed', my_role: 'leader' });
    expect(await prisma.joinRequest.findUniqueOrThrow({ where: { id: waiting.id } })).toMatchObject({
      status: JoinRequestStatus.rejected,
      reviewNote: 'This group was closed',
    });
    expect(await prisma.studySession.findUniqueOrThrow({ where: { id: futureId } })).toMatchObject({
      status: SessionStatus.cancelled,
      cancelReason: 'This group was closed',
    });
    expect((await prisma.studySession.findUniqueOrThrow({ where: { id: runningId } })).status).toBe(
      SessionStatus.scheduled,
    );
    const memberNotes = await prisma.notification.findMany({ where: { userId: member.id } });
    expect(memberNotes.map((note) => note.type)).toEqual(['group_status_changed']);
    const studentNotes = await prisma.notification.findMany({ where: { userId: student.id } });
    expect(studentNotes.map((note) => note.type)).toEqual(['join_request_rejected']);

    // a closed group is hidden from search.
    const search = await request(app.getHttpServer()).get('/api/v1/groups').set('Cookie', student.cookie).expect(200);
    expect(search.body.data).toEqual([]);
  });

  // a closed group can reopen. it can then be archived, and an archived group is final.
  it('reopens a closed group, archives it, and then refuses every move', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    const groupId = await seedGroup(leader.id, member.id, GroupStatus.closed);

    expect((await act(leader, groupId, 'reopen').expect(200)).body.data.status).toBe('active');
    expect((await act(leader, groupId, 'reopen').expect(409)).body.message).toBe('Only a closed group can be reopened');
    expect((await act(leader, groupId, 'archive').expect(200)).body.data.status).toBe('archived');
    expect((await act(leader, groupId, 'archive').expect(409)).body.message).toBe('This group is already archived');
    expect((await act(leader, groupId, 'close').expect(409)).body.message).toBe('Only an open group can be closed');
    await act(leader, groupId, 'reopen').expect(409);
  });

  // safety: a member gets 403, a stranger gets 404, and nothing changes.
  it('refuses everyone but the leader', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    const stranger = await registerAndLogin(app, STRANGER);
    const groupId = await seedGroup(leader.id, member.id);

    for (const action of ['close', 'archive', 'reopen'] as const) {
      await act(member, groupId, action).expect(403);
      await act(stranger, groupId, action).expect(404);
    }
    expect((await prisma.group.findUniqueOrThrow({ where: { id: groupId } })).status).toBe(GroupStatus.active);
  });

  // the rate limit: 10 calls per minute. the first call closes, the next nine give 409, and the 11th gives 429.
  it('allows 10 close calls per minute and refuses the 11th with 429', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    const groupId = await seedGroup(leader.id, member.id);

    await act(leader, groupId, 'close').expect(200);
    for (let call = 2; call <= 10; call += 1) {
      await act(leader, groupId, 'close').expect(409);
    }
    await act(leader, groupId, 'close').expect(429);
  });
});
