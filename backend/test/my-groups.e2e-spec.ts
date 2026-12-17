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
} from '../src/generated/prisma/client';
// imports the helpers that build the test database client and empty every table.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// imports the helper that builds the test app with the same setup as the real server.
import { createTestApp } from './support/create-test-app';
// imports the helper that registers and logs in a test account through the real routes.
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// the exact message the frontend relies on, written out on purpose.
const UNAUTHENTICATED_MESSAGE = 'Please log in to continue';

// the test accounts. safety: these are made-up passwords for the empty test database only.
const LEADER = { name: 'Group Leader', email: 'leader@example.com', password: 'correct-horse-9' };
const MEMBER = { name: 'Group Member', email: 'member@example.com', password: 'correct-horse-9' };
const STRANGER = { name: 'Stranger Student', email: 'stranger@example.com', password: 'correct-horse-9' };

// the exact keys of one card, sorted a to z.
// safety: no email, no is_flagged, no description, and no other private field.
const CARD_KEYS = [
  'exam_date',
  'id',
  'joined_at',
  'level',
  'max_size',
  'member_count',
  'mode',
  'my_role',
  'next_session_at',
  'seats_left',
  'status',
  'subject',
  'title',
];

// two fixed join times. the newer one comes first in the list.
const OLDER = new Date('2026-01-01T00:00:00.000Z');
const NEWER = new Date('2026-02-01T00:00:00.000Z');

// builds the three-key error body.
function errorBody(statusCode: number, message: string) {
  return { status_code: statusCode, message, errors: [] };
}

// these tests check GET /api/v1/users/me/groups from the outside, the way the home page will call it.
describe('my groups route (e2e)', () => {
  // the test database client.
  let prisma: PrismaClient;
  // a fresh app for every test.
  let app: INestApplication<App>;
  // an active subject, made fresh for every test.
  let subjectId: number;

  // makes a group and its leader row straight in the test database, and gives back the new group id.
  async function seedGroup(
    leaderId: number,
    title: string,
    data: Partial<Prisma.GroupUncheckedCreateInput> = {},
  ): Promise<number> {
    const group = await prisma.group.create({
      data: { title, subjectId, leaderId, description: 'Made by the test.', mode: Mode.online, maxSize: 5, ...data },
      select: { id: true },
    });
    await prisma.groupMember.create({
      data: {
        groupId: group.id,
        userId: leaderId,
        role: GroupMemberRole.leader,
        status: GroupMemberStatus.active,
        joinedAt: OLDER,
      },
    });
    return group.id;
  }

  // adds a person to a group straight in the test database, with a given status and join time.
  async function addMember(
    groupId: number,
    userId: number,
    joinedAt: Date,
    status: GroupMemberStatus = GroupMemberStatus.active,
  ) {
    await prisma.groupMember.create({
      data: { groupId, userId, role: GroupMemberRole.member, status, joinedAt },
    });
  }

  // calls the route through the real app as the given person.
  function myGroups(account: LoggedInAccount, query = '') {
    return request(app.getHttpServer()).get(`/api/v1/users/me/groups${query}`).set('Cookie', account.cookie);
  }

  // runs once before all tests. builds the test database client.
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

  // runs after each test. closes the app.
  afterEach(async () => {
    await app.close();
  });

  // safety: the route needs a login.
  it('gives 401 without a cookie', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/users/me/groups').expect(401);
    expect(res.body).toEqual(errorBody(401, UNAUTHENTICATED_MESSAGE));
  });

  // the main path: only the active memberships in live groups, the newest join first, with the next session.
  it('lists only active memberships in live groups, newest join first', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    // the member joined "Old Group" earlier and "New Group" later.
    const oldGroupId = await seedGroup(leader.id, 'Old Group');
    await addMember(oldGroupId, member.id, OLDER);
    const newGroupId = await seedGroup(leader.id, 'New Group', { status: GroupStatus.closed });
    await addMember(newGroupId, member.id, NEWER);
    // these three must not show: a group the member left, a removed group, and an archived group.
    const leftGroupId = await seedGroup(leader.id, 'Left Group');
    await addMember(leftGroupId, member.id, NEWER, GroupMemberStatus.left);
    const removedGroupId = await seedGroup(leader.id, 'Removed Group', { status: GroupStatus.removed });
    await addMember(removedGroupId, member.id, NEWER);
    const archivedGroupId = await seedGroup(leader.id, 'Archived Group', { status: GroupStatus.archived });
    await addMember(archivedGroupId, member.id, NEWER);
    // the old group has two planned sessions. the sooner one is the "next session". a cancelled one never counts.
    const soon = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const later = new Date(Date.now() + 72 * 60 * 60 * 1000);
    for (const [scheduledAt, status] of [
      [later, SessionStatus.scheduled],
      [soon, SessionStatus.scheduled],
      [new Date(Date.now() + 2 * 60 * 60 * 1000), SessionStatus.cancelled],
    ] as const) {
      await prisma.studySession.create({
        data: {
          groupId: oldGroupId,
          createdBy: leader.id,
          title: 'Planned session',
          scheduledAt,
          durationMinutes: 60,
          mode: Mode.online,
          meetingLink: 'https://meet.example.com/x',
          status,
        },
      });
    }

    const res = await myGroups(member).expect(200);

    expect((res.body.data as { title: string }[]).map((card) => card.title)).toEqual(['New Group', 'Old Group']);
    expect(Object.keys(res.body.data[0]).sort()).toEqual(CARD_KEYS);
    expect(res.body.data[0]).toMatchObject({ status: 'closed', my_role: 'member', next_session_at: null });
    expect(res.body.data[1]).toMatchObject({
      id: oldGroupId,
      my_role: 'member',
      member_count: 2,
      seats_left: 3,
      next_session_at: soon.toISOString(),
      subject: { id: subjectId, name: 'Data Structures' },
    });
    expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 2, total_pages: 1 });
    // safety: no email of anyone is in the reply.
    expect(JSON.stringify(res.body).includes('@example.com')).toBe(false);

    // the leader sees "leader" as the role in every group they lead and are still inside.
    const leaderRes = await myGroups(leader).expect(200);
    expect((leaderRes.body.data as { my_role: string }[]).every((card) => card.my_role === 'leader')).toBe(true);
  });

  // pages work, a person in no group gets an empty page, and an unknown query key gives 400.
  it('pages the list, gives an empty page to a person in no group, and refuses an unknown key', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const stranger = await registerAndLogin(app, STRANGER);
    await seedGroup(leader.id, 'First Group');
    await seedGroup(leader.id, 'Second Group');

    const page2 = await myGroups(leader, '?page=2&limit=1').expect(200);
    expect((page2.body.data as unknown[]).length).toBe(1);
    expect(page2.body.meta).toEqual({ page: 2, limit: 1, total: 2, total_pages: 2 });

    expect((await myGroups(stranger).expect(200)).body).toEqual({
      data: [],
      meta: { page: 1, limit: 10, total: 0, total_pages: 0 },
    });

    await myGroups(leader, '?user_id=1').expect(400);
  });
});
