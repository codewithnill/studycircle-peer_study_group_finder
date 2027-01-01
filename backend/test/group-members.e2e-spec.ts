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
  JoinRequestStatus,
  Mode,
  Prisma,
  PrismaClient,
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
const MEMBER_NOT_FOUND_MESSAGE = 'This person is not an active member of this group';
const CANNOT_REMOVE_SELF_MESSAGE = 'The leader cannot remove themselves. Use leave instead';
const ALREADY_LEADER_MESSAGE = 'You are already the leader of this group';
const GROUP_ARCHIVED_MESSAGE = 'Members cannot be changed in an archived group';
const LEADER_CONFLICT_MESSAGE = 'This group already has a leader. Please try again';
const TOO_MANY_REQUESTS_MESSAGE = 'Too many requests. Please try again later';

// the test accounts. each test uses at most five, because register and login allow five per minute.
// safety: these are made-up passwords for the empty test database only.
const LEADER = { name: 'Group Leader', email: 'leader@example.com', password: 'Correct-horse-9' };
const MEMBER = { name: 'Oldest Member', email: 'member@example.com', password: 'Correct-horse-9' };
const SECOND = { name: 'Second Member', email: 'second@example.com', password: 'Correct-horse-9' };
const STRANGER = { name: 'Stranger Student', email: 'stranger@example.com', password: 'Correct-horse-9' };
const STUDENT = { name: 'Waiting Student', email: 'student@example.com', password: 'Correct-horse-9' };

// two fixed join times. the older one wins the auto-promote.
const OLDER = new Date('2026-01-01T00:00:00.000Z');
const NEWER = new Date('2026-02-01T00:00:00.000Z');

// the exact keys of one person in the member list, sorted a to z.
// safety: no email, no role of the account, no status. only the safe profile fields and the group role.
const MEMBER_VIEW_KEYS = ['academic_year', 'department', 'joined_at', 'name', 'role', 'user_id'];

// the exact keys of the leave reply, sorted a to z.
const LEAVE_KEYS = ['group_archived', 'group_id', 'my_status', 'new_leader_id'];

// builds the three-key error body, so each check reads in one short line.
function errorBody(statusCode: number, message: string) {
  return { status_code: statusCode, message, errors: [] };
}

// these tests check the four member routes from the outside, the same way the frontend will call them.
describe('group member routes (e2e)', () => {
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
  // "joinedAt" sets the join time, which decides who is promoted first.
  async function addMember(groupId: number, userId: number, joinedAt: Date = new Date()) {
    await prisma.groupMember.create({
      data: { groupId, userId, role: GroupMemberRole.member, status: GroupMemberStatus.active, joinedAt },
    });
  }

  // reads one member row back, for the checks.
  function memberRow(groupId: number, userId: number) {
    return prisma.groupMember.findUniqueOrThrow({ where: { groupId_userId: { groupId, userId } } });
  }

  // counts the active leader rows of a group. the rule says it must always be exactly 1 while people are inside.
  function countActiveLeaders(groupId: number) {
    return prisma.groupMember.count({
      where: { groupId, role: GroupMemberRole.leader, status: GroupMemberStatus.active },
    });
  }

  // the four routes, called through the real app as the given person.
  function listMembers(account: LoggedInAccount, groupId: number | string) {
    return request(app.getHttpServer()).get(`/api/v1/groups/${groupId}/members`).set('Cookie', account.cookie);
  }

  function leave(account: LoggedInAccount, groupId: number | string) {
    return request(app.getHttpServer()).post(`/api/v1/groups/${groupId}/leave`).set('Cookie', account.cookie);
  }

  function removeMember(account: LoggedInAccount, groupId: number | string, userId: number | string) {
    return request(app.getHttpServer())
      .delete(`/api/v1/groups/${groupId}/members/${userId}`)
      .set('Cookie', account.cookie);
  }

  function handOver(account: LoggedInAccount, groupId: number | string, body: object) {
    return request(app.getHttpServer())
      .post(`/api/v1/groups/${groupId}/handover`)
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

  // safety: all four routes need a login.
  it('gives 401 on all four routes without a cookie', async () => {
    const server = app.getHttpServer();
    const replies = [
      await request(server).get('/api/v1/groups/1/members'),
      await request(server).post('/api/v1/groups/1/leave'),
      await request(server).delete('/api/v1/groups/1/members/2'),
      await request(server).post('/api/v1/groups/1/handover').send({ new_leader_id: 2 }),
    ];
    for (const res of replies) {
      expect(res.status).toBe(401);
      expect(res.body).toEqual(errorBody(401, UNAUTHENTICATED_MESSAGE));
    }
  });

  describe('GET /api/v1/groups/:id/members', () => {
    // a member sees the leader first, then the oldest member, with only safe fields and no hidden accounts.
    it('shows an active member the list, leader first, with no email and no suspended account', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id, OLDER);
      await addMember(groupId, second.id, NEWER);
      // a suspended account stays hidden from every view.
      await prisma.user.update({ where: { id: second.id }, data: { status: UserStatus.suspended } });

      const res = await listMembers(member, groupId).expect(200);

      expect((res.body.data as { user_id: number }[]).map((item) => item.user_id)).toEqual([leader.id, member.id]);
      expect(Object.keys(res.body.data[0]).sort()).toEqual(MEMBER_VIEW_KEYS);
      expect(res.body.data[0]).toMatchObject({ role: 'leader', name: LEADER.name });
      expect(res.body.data[1]).toMatchObject({ role: 'member', name: MEMBER.name });
      // safety: no email of anyone is in the reply.
      expect(JSON.stringify(res.body).includes('@example.com')).toBe(false);
    });

    // safety: a stranger, an unknown group, and a word as the id all get the group's 404.
    it('refuses a stranger, an unknown group, and a bad id with 404', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);

      for (const id of [groupId, 99999, 'abc']) {
        expect((await listMembers(stranger, id).expect(404)).body).toEqual(errorBody(404, GROUP_NOT_FOUND_MESSAGE));
      }
    });
  });

  describe('POST /api/v1/groups/:id/leave', () => {
    // a normal member leaves: the row stays as history, the count drops, and access ends at once.
    it('lets a member leave, keeps the row as history, and ends access at once', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);

      const res = await leave(member, groupId).expect(200);

      expect(Object.keys(res.body.data).sort()).toEqual(LEAVE_KEYS);
      expect(res.body.data).toEqual({
        group_id: groupId,
        my_status: 'left',
        new_leader_id: null,
        group_archived: false,
      });
      const row = await memberRow(groupId, member.id);
      expect(row).toMatchObject({ status: GroupMemberStatus.left, role: GroupMemberRole.member });
      expect(row.leftAt).not.toBeNull();

      // the leader still leads, and the group page counts one person.
      expect((await prisma.group.findUniqueOrThrow({ where: { id: groupId } })).leaderId).toBe(leader.id);
      const page = await request(app.getHttpServer())
        .get(`/api/v1/groups/${groupId}`)
        .set('Cookie', leader.cookie)
        .expect(200);
      expect(page.body.data).toMatchObject({ member_count: 1, seats_left: 4 });

      // safety: the person who left can no longer read the member list or leave a second time.
      expect((await listMembers(member, groupId).expect(404)).body).toEqual(errorBody(404, GROUP_NOT_FOUND_MESSAGE));
      expect((await leave(member, groupId).expect(404)).body).toEqual(errorBody(404, GROUP_NOT_FOUND_MESSAGE));
    });

    // the leader leaves: the longest-standing member is promoted in the same transaction, and is told.
    it('promotes the longest-standing member when the leader leaves', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      // "second" is added first, but "member" joined earlier, so "member" wins: joined_at counts, not the row order.
      await addMember(groupId, second.id, NEWER);
      await addMember(groupId, member.id, OLDER);

      const res = await leave(leader, groupId).expect(200);

      expect(res.body.data).toEqual({
        group_id: groupId,
        my_status: 'left',
        new_leader_id: member.id,
        group_archived: false,
      });
      // both leader records changed together, and there is exactly one active leader.
      expect((await prisma.group.findUniqueOrThrow({ where: { id: groupId } })).leaderId).toBe(member.id);
      expect(await memberRow(groupId, member.id)).toMatchObject({ role: GroupMemberRole.leader });
      expect(await memberRow(groupId, leader.id)).toMatchObject({
        role: GroupMemberRole.member,
        status: GroupMemberStatus.left,
      });
      expect(await countActiveLeaders(groupId)).toBe(1);

      // the new leader got a became_leader notification with the four payload keys.
      const notes = await prisma.notification.findMany({ where: { userId: member.id } });
      expect(notes).toHaveLength(1);
      expect(notes[0].type).toBe('became_leader');
      expect(notes[0].payload).toEqual({
        group_id: groupId,
        group_title: 'Graph Theory Prep',
        message: 'You are now the leader of Graph Theory Prep, because the previous leader stepped down',
        related_id: groupId,
      });
    });

    // two members with the same join time: the lower member id wins.
    it('uses the lowest member id when two members joined at the same time', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      // "second" gets the lower member row id, because its row is created first.
      await addMember(groupId, second.id, OLDER);
      await addMember(groupId, member.id, OLDER);

      const res = await leave(leader, groupId).expect(200);

      expect(res.body.data.new_leader_id).toBe(second.id);
    });

    // a suspended account is skipped, even when it joined first.
    it('skips a suspended member and promotes the next one', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id, OLDER);
      await addMember(groupId, second.id, NEWER);
      await prisma.user.update({ where: { id: member.id }, data: { status: UserStatus.suspended } });

      const res = await leave(leader, groupId).expect(200);

      expect(res.body.data.new_leader_id).toBe(second.id);
      expect(await memberRow(groupId, member.id)).toMatchObject({ role: GroupMemberRole.member });
    });

    // the last person leaves: the group is archived, and its pending requests are answered.
    it('archives the group when the last person leaves and rejects its pending requests', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const student = await registerAndLogin(app, STUDENT);
      const groupId = await seedGroup(leader.id);
      const pending = await prisma.joinRequest.create({
        data: { groupId, userId: student.id, status: JoinRequestStatus.pending },
      });

      const res = await leave(leader, groupId).expect(200);

      expect(res.body.data).toEqual({
        group_id: groupId,
        my_status: 'left',
        new_leader_id: null,
        group_archived: true,
      });
      // the group is archived. leader_id keeps the last leader, because the column can never be empty.
      expect(await prisma.group.findUniqueOrThrow({ where: { id: groupId } })).toMatchObject({
        status: GroupStatus.archived,
        leaderId: leader.id,
      });
      // the waiting request was rejected by the system, with the reason, and the student was told.
      expect(await prisma.joinRequest.findUniqueOrThrow({ where: { id: pending.id } })).toMatchObject({
        status: JoinRequestStatus.rejected,
        reviewNote: 'This group was archived',
        reviewedBy: null,
      });
      const notes = await prisma.notification.findMany({ where: { userId: student.id } });
      expect(notes.map((note) => note.type)).toEqual(['join_request_rejected']);
      // nobody got a became_leader notification.
      expect(await prisma.notification.count({ where: { type: 'became_leader' } })).toBe(0);
      // the former leader is no longer a member, so the archived group is hidden from them.
      await request(app.getHttpServer()).get(`/api/v1/groups/${groupId}`).set('Cookie', leader.cookie).expect(404);
    });

    // the rate limit: 10 leaves per minute from one address. the 11th gets 429 with the plain sentence.
    it('allows 10 leaves per minute and refuses the 11th with 429', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);

      // the first leave works. the next nine are refused as "not a member", but they still count toward the limit.
      await leave(member, groupId).expect(200);
      for (let i = 0; i < 9; i += 1) {
        await leave(member, groupId).expect(404);
      }

      const limited = await leave(member, groupId).expect(429);
      expect(limited.body).toEqual(errorBody(429, TOO_MANY_REQUESTS_MESSAGE));
      expect(limited.headers['retry-after']).toBeDefined();
    });
  });

  describe('DELETE /api/v1/groups/:id/members/:userId', () => {
    // the leader removes a member. the removed person, with their own account, loses access at once.
    it('removes a member, and the removed member loses access at once', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await addMember(groupId, second.id);

      // before: the member can read the member list.
      await listMembers(member, groupId).expect(200);

      const res = await removeMember(leader, groupId, member.id).expect(200);
      expect(res.body.data).toEqual({ group_id: groupId, user_id: member.id, status: 'removed' });

      // the row stays as history, with the leader saved in removed_by.
      const row = await memberRow(groupId, member.id);
      expect(row).toMatchObject({ status: GroupMemberStatus.removed, role: GroupMemberRole.member, removedBy: leader.id });
      expect(row.leftAt).not.toBeNull();

      // after: every member-only action refuses the removed person, with their own login.
      expect((await listMembers(member, groupId).expect(404)).body).toEqual(errorBody(404, GROUP_NOT_FOUND_MESSAGE));
      expect((await leave(member, groupId).expect(404)).body).toEqual(errorBody(404, GROUP_NOT_FOUND_MESSAGE));
      expect((await removeMember(member, groupId, second.id).expect(404)).body).toEqual(
        errorBody(404, GROUP_NOT_FOUND_MESSAGE),
      );
      expect((await handOver(member, groupId, { new_leader_id: second.id }).expect(404)).body).toEqual(
        errorBody(404, GROUP_NOT_FOUND_MESSAGE),
      );
      // the group page still opens (the group is public in search), but the person is no longer inside.
      const page = await request(app.getHttpServer())
        .get(`/api/v1/groups/${groupId}`)
        .set('Cookie', member.cookie)
        .expect(200);
      expect(page.body.data).toMatchObject({ my_role: null, member_count: 2 });
      // the removed person also cannot act as a leader on join requests.
      await request(app.getHttpServer())
        .get(`/api/v1/groups/${groupId}/join-requests`)
        .set('Cookie', member.cookie)
        .expect(404);
    });

    // safety: a member gets 403, a stranger gets 404, the leader cannot remove themselves,
    // and an unknown person or a word as the id gives the member 404. nothing changes.
    it('refuses a member, a stranger, the leader on themselves, and an unknown person', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await addMember(groupId, second.id);

      expect((await removeMember(member, groupId, second.id).expect(403)).body).toEqual(
        errorBody(403, LEADER_ONLY_MESSAGE),
      );
      expect((await removeMember(stranger, groupId, second.id).expect(404)).body).toEqual(
        errorBody(404, GROUP_NOT_FOUND_MESSAGE),
      );
      expect((await removeMember(leader, groupId, leader.id).expect(400)).body).toEqual(
        errorBody(400, CANNOT_REMOVE_SELF_MESSAGE),
      );
      for (const id of [stranger.id, 99999, 'abc']) {
        expect((await removeMember(leader, groupId, id).expect(404)).body).toEqual(
          errorBody(404, MEMBER_NOT_FOUND_MESSAGE),
        );
      }
      expect(await prisma.groupMember.count({ where: { groupId, status: GroupMemberStatus.active } })).toBe(3);
    });

    // an archived group is history, so its members cannot change.
    it('refuses a change in an archived group with 409', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id, { status: GroupStatus.archived });
      await addMember(groupId, member.id);

      expect((await removeMember(leader, groupId, member.id).expect(409)).body).toEqual(
        errorBody(409, GROUP_ARCHIVED_MESSAGE),
      );
      expect((await handOver(leader, groupId, { new_leader_id: member.id }).expect(409)).body).toEqual(
        errorBody(409, GROUP_ARCHIVED_MESSAGE),
      );
      expect(await memberRow(groupId, member.id)).toMatchObject({ status: GroupMemberStatus.active });
    });

    // the rate limit: 20 removes per minute from one address. the 21st gets 429.
    it('allows 20 removes per minute and refuses the 21st with 429', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);

      // each call asks to remove an unknown person, so it gives 404, but it still counts toward the limit.
      for (let i = 0; i < 20; i += 1) {
        await removeMember(leader, groupId, 99999).expect(404);
      }

      const limited = await removeMember(leader, groupId, 99999).expect(429);
      expect(limited.body).toEqual(errorBody(429, TOO_MANY_REQUESTS_MESSAGE));
    });
  });

  describe('POST /api/v1/groups/:id/handover', () => {
    // the main path: instant handover, both leader records change together, and the old leader stays as a member.
    it('hands leadership over at once and tells the new leader', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id, OLDER);
      await addMember(groupId, second.id, NEWER);

      // the newer member is chosen on purpose: a handover may go to any active member, not only the oldest.
      const res = await handOver(leader, groupId, { new_leader_id: second.id }).expect(200);

      expect(res.body.data).toEqual({ group_id: groupId, leader_id: second.id, previous_leader_id: leader.id });
      expect((await prisma.group.findUniqueOrThrow({ where: { id: groupId } })).leaderId).toBe(second.id);
      expect(await memberRow(groupId, second.id)).toMatchObject({ role: GroupMemberRole.leader });
      // the old leader stays inside as a normal member.
      expect(await memberRow(groupId, leader.id)).toMatchObject({
        role: GroupMemberRole.member,
        status: GroupMemberStatus.active,
      });
      expect(await countActiveLeaders(groupId)).toBe(1);

      const notes = await prisma.notification.findMany({ where: { userId: second.id } });
      expect(notes).toHaveLength(1);
      expect(notes[0]).toMatchObject({ type: 'became_leader' });
      expect(notes[0].payload).toMatchObject({
        group_id: groupId,
        message: 'You are now the leader of Graph Theory Prep. The previous leader handed it over to you',
        related_id: groupId,
      });

      // the new powers work at once, and the old leader lost them at once.
      expect((await handOver(leader, groupId, { new_leader_id: member.id }).expect(403)).body).toEqual(
        errorBody(403, LEADER_ONLY_MESSAGE),
      );
      await removeMember(second, groupId, member.id).expect(200);
    });

    // safety: a member gets 403, a stranger gets 404, and the leader cannot pick themselves.
    it('refuses a member, a stranger, and the leader on themselves', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);

      expect((await handOver(member, groupId, { new_leader_id: member.id }).expect(403)).body).toEqual(
        errorBody(403, LEADER_ONLY_MESSAGE),
      );
      expect((await handOver(stranger, groupId, { new_leader_id: member.id }).expect(404)).body).toEqual(
        errorBody(404, GROUP_NOT_FOUND_MESSAGE),
      );
      expect((await handOver(leader, groupId, { new_leader_id: leader.id }).expect(400)).body).toEqual(
        errorBody(400, ALREADY_LEADER_MESSAGE),
      );
      expect((await prisma.group.findUniqueOrThrow({ where: { id: groupId } })).leaderId).toBe(leader.id);
    });

    // leadership can go only to an active member with an active account (decision 8).
    it('refuses a non-member, a member who left, and a suspended member with 404', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await addMember(groupId, second.id);
      // "member" left the group, and "second" is suspended.
      await prisma.groupMember.update({
        where: { groupId_userId: { groupId, userId: member.id } },
        data: { status: GroupMemberStatus.left, leftAt: new Date() },
      });
      await prisma.user.update({ where: { id: second.id }, data: { status: UserStatus.suspended } });

      for (const id of [stranger.id, member.id, second.id, 99999]) {
        expect((await handOver(leader, groupId, { new_leader_id: id }).expect(404)).body).toEqual(
          errorBody(404, MEMBER_NOT_FOUND_MESSAGE),
        );
      }
      expect(await countActiveLeaders(groupId)).toBe(1);
      expect(await prisma.notification.count()).toBe(0);
    });

    // safety: the body must hold exactly one whole number id.
    it('refuses a missing id, text, and an unknown field with 400', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);

      for (const body of [{}, { new_leader_id: 'abc' }, { new_leader_id: member.id, role: 'leader' }]) {
        const res = await handOver(leader, groupId, body).expect(400);
        expect(res.body.message).toBe('Validation failed');
      }
      expect((await prisma.group.findUniqueOrThrow({ where: { id: groupId } })).leaderId).toBe(leader.id);
    });

    // the one-leader index is broken on purpose with a real request (tracker item 57).
    // to reach it, the two leader records are first pushed out of step, the way a bug could do it:
    // groups.leader_id points to "member", but "leader" still holds the active leader row.
    // "member" then hands over to "second". the code steps "member" down (already a member) and makes "second"
    // the leader, so the group would have two active leaders. the database refuses it with P2002,
    // the api answers 409, and the whole transaction rolls back.
    it('refuses a second active leader through the database index with 409', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await addMember(groupId, second.id);
      // the made-up bug: the two leader records disagree.
      await prisma.group.update({ where: { id: groupId }, data: { leaderId: member.id } });

      const res = await handOver(member, groupId, { new_leader_id: second.id }).expect(409);

      expect(res.body).toEqual(errorBody(409, LEADER_CONFLICT_MESSAGE));
      // nothing changed: still one active leader row, "second" is still a member, and no notification was saved.
      expect(await countActiveLeaders(groupId)).toBe(1);
      expect(await memberRow(groupId, leader.id)).toMatchObject({ role: GroupMemberRole.leader });
      expect(await memberRow(groupId, second.id)).toMatchObject({ role: GroupMemberRole.member });
      expect((await prisma.group.findUniqueOrThrow({ where: { id: groupId } })).leaderId).toBe(member.id);
      expect(await prisma.notification.count()).toBe(0);
    });
  });

  describe('a handover and "the leader leaves" at the same moment', () => {
    // two requests from the same leader arrive together: a handover to "second" and a leave.
    // the row lock makes one wait for the other, and the serializable level runs the waiting one again with fresh data.
    // there are two safe endings:
    // 1. the handover wins: "second" leads, and the leave then runs for a normal member (200 and 200).
    // 2. the leave wins: "member" (the oldest) is promoted, and the handover then finds a non-member (200 and 404).
    // either way the group must end with exactly one active leader that matches groups.leader_id,
    // and exactly one became_leader notification.
    it('always ends with exactly one active leader', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id, OLDER);
      await addMember(groupId, second.id, NEWER);

      // Promise.all starts both requests before either one finishes.
      const replies = await Promise.all([
        handOver(leader, groupId, { new_leader_id: second.id }),
        leave(leader, groupId),
      ]);

      // every reply is a safe one. 409 can appear only if all three tries collided ("The server was busy").
      const statuses = replies.map((res) => res.status);
      for (const status of statuses) {
        expect([200, 404, 409]).toContain(status);
      }
      expect(statuses).toContain(200);

      // the rule of the whole project: exactly one active leader, and both leader records agree.
      const leaderRows = await prisma.groupMember.findMany({
        where: { groupId, role: GroupMemberRole.leader, status: GroupMemberStatus.active },
      });
      expect(leaderRows).toHaveLength(1);
      const group = await prisma.group.findUniqueOrThrow({ where: { id: groupId } });
      expect(group.leaderId).toBe(leaderRows[0].userId);
      expect([member.id, second.id]).toContain(group.leaderId);
      expect(group.status).toBe(GroupStatus.active);

      // only the person who really became the leader was told.
      const notes = await prisma.notification.findMany({ where: { type: 'became_leader' } });
      expect(notes).toHaveLength(1);
      expect(notes[0].userId).toBe(group.leaderId);
    });
  });

  // the count on the group page must match the member list.
  it('leaves suspended and deleted accounts out of the member count', async () => {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    const second = await registerAndLogin(app, SECOND);
    const groupId = await seedGroup(leader.id);
    await addMember(groupId, member.id);
    await addMember(groupId, second.id);
    // one account is suspended and one is deleted. both memberships stay "active".
    await prisma.user.update({ where: { id: member.id }, data: { status: UserStatus.suspended } });
    await prisma.user.update({ where: { id: second.id }, data: { deletedAt: new Date() } });

    const list = await listMembers(leader, groupId);
    const page = await request(app.getHttpServer()).get(`/api/v1/groups/${groupId}`).set('Cookie', leader.cookie);

    // only the leader is left, in the list and in both numbers.
    expect(list.body.data).toHaveLength(1);
    expect(page.body.data.member_count).toBe(1);
    expect(page.body.data.seats_left).toBe(4);
  });
});
