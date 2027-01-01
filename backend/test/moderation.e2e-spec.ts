// imports the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// imports supertest, which sends http requests to the app, and the server type it expects.
import request from 'supertest';
import type { App } from 'supertest/types';
// imports the socket.io client, to open a real chat connection.
import { io, Socket } from 'socket.io-client';
// imports the database client type and the fixed words.
import { GroupMemberRole, GroupStatus, Mode, PrismaClient, Role, SessionStatus } from '../src/generated/prisma/client';
// imports the test helpers.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
import { createListeningTestApp } from './support/create-test-app';
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// safety: made-up passwords for the empty test database only.
const PASSWORD = 'Correct-horse-9';
const ADMIN = { name: 'Boss', email: 'boss@example.com', password: PASSWORD };
const LEADER = { name: 'Lead', email: 'lead@example.com', password: PASSWORD };
const MEMBER = { name: 'Memo', email: 'memo@example.com', password: PASSWORD };
const OUTSIDER = { name: 'Outa', email: 'outa@example.com', password: PASSWORD };

// these tests check reports, suspensions, group actions, and the activity log from the outside.
describe('reports and moderation (e2e)', () => {
  let prisma: PrismaClient;
  let app: INestApplication<App>;
  let baseUrl: string;
  // the four accounts and the one group of every test.
  let admin: LoggedInAccount;
  let leader: LoggedInAccount;
  let member: LoggedInAccount;
  let outsider: LoggedInAccount;
  let groupId: number;
  // open sockets, closed after every test.
  const sockets: Socket[] = [];

  // one database connection for the whole file, used to prepare and to check rows.
  beforeAll(() => {
    prisma = createTestPrisma();
  });

  // closes that connection at the end.
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // a clean database and a fresh app (so the rate limit counts start at zero) for every test.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    ({ app, baseUrl } = await createListeningTestApp());
    admin = await registerAndLogin(app, ADMIN);
    // the guard reads the role from the database, so the same cookie works as an admin.
    await prisma.user.update({ where: { id: admin.id }, data: { role: Role.admin } });
    leader = await registerAndLogin(app, LEADER);
    member = await registerAndLogin(app, MEMBER);
    outsider = await registerAndLogin(app, OUTSIDER);

    const subject = await prisma.subject.create({ data: { name: 'Graphs' } });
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
            { userId: leader.id, role: GroupMemberRole.leader },
            { userId: member.id, role: GroupMemberRole.member },
          ],
        },
      },
    });
    groupId = group.id;
  });

  // closes open chat connections and the app after every test.
  afterEach(async () => {
    sockets.splice(0).forEach((socket) => socket.disconnect());
    await app.close();
  });

  // sends a request as one account. a null account means logged out.
  function call(method: 'get' | 'post' | 'delete', path: string, who: LoggedInAccount | null, body?: object) {
    const req = request(app.getHttpServer())[method](`/api/v1${path}`);
    if (who) {
      void req.set('Cookie', who.cookie);
    }
    return body ? req.send(body) : req;
  }

  // makes one chat message of the leader, the content that gets reported.
  async function leaderMessage(): Promise<string> {
    const message = await prisma.message.create({ data: { groupId, userId: leader.id, body: 'buy my notes' } });
    return message.id.toString();
  }

  // sends one report and gives back its id.
  async function report(who: LoggedInAccount, type: string, targetId: number | string): Promise<number> {
    const res = await call('post', '/reports', who, { target_type: type, target_id: targetId, reason: 'spam' }).expect(201);
    return res.body.data.id as number;
  }

  // ---- reporting ----

  it('saves a report of each of the five kinds', async () => {
    // one post and one file of the leader are made, then the member reports all five kinds.
    const messageId = await leaderMessage();
    const post = await prisma.groupPost.create({ data: { groupId, authorId: leader.id, body: 'ad' } });
    const file = await prisma.groupFile.create({
      data: { groupId, uploadedBy: leader.id, title: 'ad', originalName: 'ad.txt', storedName: 'x1', mimeType: 'text/plain', sizeBytes: 3 },
    });
    await report(member, 'user', leader.id);
    await report(member, 'group', groupId);
    await report(member, 'message', messageId);
    await report(member, 'post', post.id);
    await report(member, 'file', file.id);
    expect(await prisma.report.count({ where: { reportedBy: member.id } })).toBe(5);
  });

  it('refuses a logged-out person, the admin, and a suspended person', async () => {
    // 401 means not logged in, and 403 means logged in but not allowed.
    const body = { target_type: 'group', target_id: groupId, reason: 'spam' };
    await call('post', '/reports', null, body).expect(401);
    await call('post', '/reports', admin, body).expect(403);
    await prisma.user.update({ where: { id: member.id }, data: { status: 'suspended' } });
    await call('post', '/reports', member, body).expect(401);
  });

  it('gives the same 404 for hidden and unknown things', async () => {
    // the outsider is in no group, so the chat message must look like it does not exist.
    const messageId = await leaderMessage();
    const tries = [
      { target_type: 'message', target_id: messageId },
      { target_type: 'message', target_id: '999999' },
      { target_type: 'user', target_id: admin.id },
      { target_type: 'group', target_id: 3_000_000_000 },
    ];
    for (const target of tries) {
      const res = await call('post', '/reports', outsider, { ...target, reason: 'spam' }).expect(404);
      expect(res.body.message).toBe('What you are reporting does not exist');
    }
  });

  it('refuses yourself, your own group, and a second open report', async () => {
    // 400 for own things, and 409 for a repeat.
    await call('post', '/reports', leader, { target_type: 'user', target_id: leader.id, reason: 'spam' }).expect(400);
    await call('post', '/reports', leader, { target_type: 'group', target_id: groupId, reason: 'spam' }).expect(400);
    await report(member, 'group', groupId);
    await call('post', '/reports', member, { target_type: 'group', target_id: groupId, reason: 'other', details: 'x' }).expect(409);
  });

  it('checks the reason and the details', async () => {
    // an unknown reason, missing details, long details, and an extra field are all refused.
    const base = { target_type: 'group', target_id: groupId };
    await call('post', '/reports', member, { ...base, reason: 'boring' }).expect(400);
    const res = await call('post', '/reports', member, { ...base, reason: 'other' }).expect(400);
    expect(res.body.errors[0].field).toBe('details');
    await call('post', '/reports', member, { ...base, reason: 'spam', details: 'a'.repeat(1001) }).expect(400);
    await call('post', '/reports', member, { ...base, reason: 'spam', status: 'resolved' }).expect(400);
  });

  it('allows 10 reports in 10 minutes, then 429', async () => {
    // 429 means too many requests. refused reports count too.
    const body = { target_type: 'group', target_id: 999999, reason: 'spam' };
    for (let i = 0; i < 10; i += 1) {
      await call('post', '/reports', member, body).expect(404);
    }
    await call('post', '/reports', member, body).expect(429);
  });

  // ---- access to the admin routes ----

  it('gives 401 to a logged-out person and 403 to a student on every admin route', async () => {
    const routes: Array<['get' | 'post' | 'delete', string]> = [
      ['get', '/admin/reports'],
      ['get', '/admin/reports/1'],
      ['post', '/admin/reports/1/resolve'],
      ['post', '/admin/reports/1/dismiss'],
      ['post', '/admin/users/1/suspend'],
      ['post', '/admin/users/1/unsuspend'],
      ['delete', '/admin/users/1'],
      ['post', `/admin/groups/${groupId}/remove`],
      ['post', `/admin/groups/${groupId}/restore`],
      ['post', `/admin/groups/${groupId}/flag`],
      ['post', `/admin/groups/${groupId}/unflag`],
      ['get', '/admin/actions'],
    ];
    for (const [method, path] of routes) {
      await call(method, path, null).expect(401);
      await call(method, path, leader).expect(403);
    }
  });

  it('refuses a suspended account on every admin route', async () => {
    // safety: even an admin role gives nothing once the account is suspended.
    await prisma.user.update({ where: { id: admin.id }, data: { status: 'suspended' } });
    await call('get', '/admin/reports', admin).expect(401);
    await call('get', '/admin/actions', admin).expect(401);
    await call('post', `/admin/users/${member.id}/suspend`, admin, { reason: 'x' }).expect(401);
  });

  it('keeps a suspended leader out of the report and admin routes', async () => {
    // the old cookie of the leader stops working.
    await call('post', `/admin/users/${leader.id}/suspend`, admin, { reason: 'spam' }).expect(200);
    await call('post', '/reports', leader, { target_type: 'user', target_id: member.id, reason: 'spam' }).expect(401);
    await call('get', '/admin/reports', leader).expect(401);
  });

  // ---- the queue ----

  it('lists open reports, shows the item, and counts them on the dashboard', async () => {
    // safety: no email may appear anywhere in the reply.
    const messageId = await leaderMessage();
    const id = await report(member, 'message', messageId);

    const list = await call('get', '/admin/reports?target_type=message&reason=spam', admin).expect(200);
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data[0]).toMatchObject({ id, target_id: messageId, reporter: { id: member.id, name: 'Memo' } });

    const one = await call('get', `/admin/reports/${id}`, admin).expect(200);
    expect(one.body.data.target).toMatchObject({ body: 'buy my notes', deleted: false, author: { id: leader.id } });
    expect(JSON.stringify(one.body)).not.toContain('@example.com');

    const dashboard = await call('get', '/admin/dashboard', admin).expect(200);
    expect(dashboard.body.data.open_reports).toBe(1);
    await call('get', '/admin/reports/999', admin).expect(404);
  });

  it('dismisses a report once', async () => {
    // a closed report leaves the default list.
    const id = await report(member, 'group', groupId);
    await call('post', `/admin/reports/${id}/dismiss`, admin, { note: 'fine' }).expect(200);
    await call('post', `/admin/reports/${id}/dismiss`, admin, { note: 'again' }).expect(409);
    expect((await call('get', '/admin/reports', admin)).body.meta.total).toBe(0);
    expect((await call('get', '/admin/reports?status=dismissed', admin)).body.meta.total).toBe(1);
  });

  it('removes content and closes every open report about it', async () => {
    // two people report the same message, and one action answers both.
    const messageId = await leaderMessage();
    const first = await report(member, 'message', messageId);
    await prisma.report.create({
      data: { reportedBy: outsider.id, targetType: 'message', targetId: BigInt(messageId), reason: 'spam' },
    });
    const res = await call('post', `/admin/reports/${first}/resolve`, admin, { action: 'remove_content', note: 'advert' }).expect(200);
    expect(res.body.data.closed_report_ids).toHaveLength(2);
    const message = await prisma.message.findUniqueOrThrow({ where: { id: BigInt(messageId) } });
    expect(message.deletedAt).not.toBeNull();
    const actions = (await prisma.adminAction.findMany({ orderBy: { id: 'asc' } })).map((row) => row.action);
    expect(actions).toEqual(['removed_message', 'resolved_report', 'resolved_report']);
  });

  it('refuses an action that does not fit, and saves nothing', async () => {
    // a group has no single content or writer to act on.
    const id = await report(member, 'group', groupId);
    await call('post', `/admin/reports/${id}/resolve`, admin, { action: 'remove_content', note: 'x' }).expect(400);
    await call('post', `/admin/reports/${id}/resolve`, admin, { action: 'suspend_user', note: 'x' }).expect(400);
    await call('post', `/admin/reports/${id}/resolve`, admin, { action: 'warn', note: 'x' }).expect(400);
    expect(await prisma.adminAction.count()).toBe(0);
  });

  it('suspends the writer of reported content', async () => {
    // the leader wrote the reported message.
    const id = await report(member, 'message', await leaderMessage());
    await call('post', `/admin/reports/${id}/resolve`, admin, { action: 'suspend_user', note: 'spam' }).expect(200);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: leader.id } });
    expect(user.status).toBe('suspended');
  });

  // ---- suspensions ----

  it('suspends a leader: no login, no tokens, chat cut, and the next member leads', async () => {
    // the leader opens a real chat connection first.
    const socket = io(`${baseUrl}/chat`, {
      transports: ['websocket'],
      extraHeaders: { Origin: process.env['FRONTEND_URL'] ?? '', Cookie: leader.cookie },
      reconnection: false,
      forceNew: true,
    });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', () => resolve());
      socket.once('connect_error', reject);
    });
    const cut = new Promise<string>((resolve) => socket.once('disconnect', resolve));

    await call('post', `/admin/users/${leader.id}/suspend`, admin, { reason: 'spam' }).expect(200);

    await expect(cut).resolves.toBe('io server disconnect');
    await call('get', '/users/me/profile', leader).expect(401);
    await call('post', '/auth/login', null, { email: LEADER.email, password: PASSWORD }).expect(401);
    expect(await prisma.refreshToken.count({ where: { userId: leader.id, revokedAt: null } })).toBe(0);
    const group = await prisma.group.findUniqueOrThrow({ where: { id: groupId } });
    expect(group.leaderId).toBe(member.id);
    const rows = await prisma.groupMember.findMany({ where: { groupId }, orderBy: { id: 'asc' } });
    expect(rows.map((row) => [row.role, row.status])).toEqual([
      ['member', 'active'],
      ['leader', 'active'],
    ]);
    await call('post', `/admin/users/${leader.id}/suspend`, admin, { reason: 'again' }).expect(409);
  });

  it('archives the group of a suspended leader who is alone, and unsuspending does not undo it', async () => {
    // the member row is removed first, so nobody can take over.
    await prisma.groupMember.deleteMany({ where: { userId: member.id } });
    await call('post', `/admin/users/${leader.id}/suspend`, admin, { reason: 'spam' }).expect(200);
    await call('post', `/admin/users/${leader.id}/unsuspend`, admin).expect(200);
    await call('post', `/admin/users/${leader.id}/unsuspend`, admin).expect(409);
    const group = await prisma.group.findUniqueOrThrow({ where: { id: groupId } });
    expect(group.status).toBe(GroupStatus.archived);
    await call('post', '/auth/login', null, { email: LEADER.email, password: PASSWORD }).expect(200);
  });

  it('refuses to restore a member when the group has filled up, and allows it after a place is free', async () => {
    // the group holds two. the member is suspended, and an outsider takes the place.
    await prisma.group.update({ where: { id: groupId }, data: { maxSize: 2 } });
    await call('post', `/admin/users/${member.id}/suspend`, admin, { reason: 'spam' }).expect(200);
    await prisma.groupMember.create({ data: { groupId, userId: outsider.id, role: GroupMemberRole.member } });

    const refused = await call('post', `/admin/users/${member.id}/unsuspend`, admin).expect(409);
    expect(refused.body.message).toContain('"Graph Club"');
    const still = await prisma.user.findUniqueOrThrow({ where: { id: member.id } });
    expect(still.status).toBe('suspended');

    // the place becomes free again.
    await prisma.groupMember.deleteMany({ where: { groupId, userId: outsider.id } });
    await call('post', `/admin/users/${member.id}/unsuspend`, admin).expect(200);
  });

  it('protects the admin account and needs a reason', async () => {
    // a reason of only spaces counts as empty.
    await call('post', `/admin/users/${admin.id}/suspend`, admin, { reason: 'x' }).expect(403);
    await call('delete', `/admin/users/${admin.id}`, admin, { reason: 'x' }).expect(403);
    await call('post', `/admin/users/${member.id}/suspend`, admin, { reason: '   ' }).expect(400);
    await call('post', '/admin/users/999/suspend', admin, { reason: 'x' }).expect(404);
  });

  it('soft deletes a user and frees the seat', async () => {
    // the row stays, with a delete time.
    await call('delete', `/admin/users/${leader.id}`, admin, { reason: 'fake' }).expect(200);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: leader.id } });
    expect(user.deletedAt).not.toBeNull();
    const row = await prisma.groupMember.findFirstOrThrow({ where: { userId: leader.id } });
    expect(row.status).toBe('left');
    const group = await prisma.group.findUniqueOrThrow({ where: { id: groupId } });
    expect(group.leaderId).toBe(member.id);
    await call('get', '/users/me/profile', leader).expect(401);
    await call('delete', `/admin/users/${leader.id}`, admin, { reason: 'again' }).expect(404);
  });

  it('frees the email of a deleted account for a new sign up', async () => {
    await call('delete', `/admin/users/${member.id}`, admin, { reason: 'fake' }).expect(200);
    const old = await prisma.user.findUniqueOrThrow({ where: { id: member.id } });
    expect(old.email).toBe(`deleted-${member.id}@deleted.invalid`);
    // the same address makes a new account, with a new id.
    const again = await registerAndLogin(app, MEMBER);
    expect(again.id).not.toBe(member.id);
  });

  // ---- groups ----

  it('removes a group and restores it', async () => {
    // an upcoming session is made first, to check that it gets cancelled.
    const session = await prisma.studySession.create({
      data: { groupId, createdBy: leader.id, title: 'Next', scheduledAt: new Date(Date.now() + 86_400_000), mode: Mode.online },
    });
    await call('post', `/admin/groups/${groupId}/remove`, admin, { reason: 'spam' }).expect(200);
    await call('get', `/groups/${groupId}`, member).expect(404);
    expect((await prisma.studySession.findUniqueOrThrow({ where: { id: session.id } })).status).toBe(SessionStatus.cancelled);
    expect(await prisma.notification.count({ where: { type: 'group_status_changed' } })).toBe(2);
    await call('post', `/admin/groups/${groupId}/remove`, admin, { reason: 'again' }).expect(409);

    const res = await call('post', `/admin/groups/${groupId}/restore`, admin).expect(200);
    expect(res.body.data.status).toBe('active');
    await call('get', `/groups/${groupId}`, member).expect(200);
    await call('post', `/admin/groups/${groupId}/restore`, admin).expect(409);
  });

  it('hides chat, posts, and files of a removed group from its members', async () => {
    await call('post', `/admin/groups/${groupId}/remove`, admin, { reason: 'spam' }).expect(200);
    for (const part of ['messages', 'posts', 'files']) {
      await call('get', `/groups/${groupId}/${part}`, member).expect(404);
    }
  });

  it('gives a restored group a new leader when the old one was suspended meanwhile', async () => {
    // the suspension happens while the group is hidden.
    await call('post', `/admin/groups/${groupId}/remove`, admin, { reason: 'check' }).expect(200);
    await call('post', `/admin/users/${leader.id}/suspend`, admin, { reason: 'spam' }).expect(200);
    await call('post', `/admin/groups/${groupId}/restore`, admin).expect(200);
    const group = await prisma.group.findUniqueOrThrow({ where: { id: groupId } });
    expect(group.leaderId).toBe(member.id);
  });

  it('flags quietly and lists every action in the log', async () => {
    // students never see the flag.
    await call('post', `/admin/groups/${groupId}/flag`, admin, { reason: 'look' }).expect(200);
    await call('post', `/admin/groups/${groupId}/flag`, admin, { reason: 'look' }).expect(409);
    const page = await call('get', `/groups/${groupId}`, member).expect(200);
    expect(page.body.data).not.toHaveProperty('is_flagged');
    await call('post', `/admin/groups/${groupId}/unflag`, admin).expect(200);
    await call('post', `/admin/groups/${groupId}/unflag`, admin).expect(409);

    const log = await call('get', '/admin/actions?target_type=group', admin).expect(200);
    expect(log.body.data.map((row: { action: string }) => row.action)).toEqual(['unflagged_group', 'flagged_group']);
    expect(log.body.data[1]).toMatchObject({ target_id: String(groupId), details: { reason: 'look' }, admin: { id: admin.id } });
    await call('get', '/admin/actions?action=nothing', admin).expect(400);
  });

  // ---- report feedback ----

  // reads the report notices of one person.
  function notices(userId: number) {
    return prisma.notification.findMany({ where: { userId, type: 'report_reviewed' } });
  }

  it('tells every reporter about a resolved report, and leaks nothing', async () => {
    const messageId = await leaderMessage();
    const first = await report(member, 'message', messageId);
    await prisma.report.create({
      data: { reportedBy: outsider.id, targetType: 'message', targetId: BigInt(messageId), reason: 'spam' },
    });
    await call('post', `/admin/reports/${first}/resolve`, admin, { action: 'remove_content', note: 'SECRET-NOTE' }).expect(200);

    const list = await call('get', '/users/me/notifications', member).expect(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]).toMatchObject({
      type: 'report_reviewed',
      group_id: groupId,
      group_title: 'Graph Club',
      related_id: first,
      message: 'Thanks for your report about a message in Graph Club. Our team reviewed it and handled it.',
    });
    // safety: no note, no action word, no admin name, and no text of the reported message.
    const text = JSON.stringify(list.body);
    for (const hidden of ['SECRET-NOTE', 'remove_content', 'Boss', 'Lead', 'buy my notes']) {
      expect(text).not.toContain(hidden);
    }
    expect(await notices(outsider.id)).toHaveLength(1);
    // the reported person hears nothing.
    expect(await notices(leader.id)).toHaveLength(0);
  });

  it('tells the reporter once about a dismissed report of a person, with no group', async () => {
    const id = await report(member, 'user', leader.id);
    await call('post', `/admin/reports/${id}/dismiss`, admin, { note: 'SECRET-NOTE' }).expect(200);
    await call('post', `/admin/reports/${id}/dismiss`, admin, { note: 'again' }).expect(409);

    const rows = await notices(member.id);
    expect(rows).toHaveLength(1);
    expect(rows[0].payload).toEqual({
      group_id: null,
      group_title: null,
      message: 'Thanks for your report about a user. Our team reviewed it and found that no rule was broken.',
      related_id: id,
    });
  });

  it('names a reported group in the notice', async () => {
    const id = await report(member, 'group', groupId);
    await call('post', `/admin/reports/${id}/resolve`, admin, { action: 'none', note: 'checked' }).expect(200);
    const [row] = await notices(member.id);
    expect(row.payload).toMatchObject({
      message: 'Thanks for your report about the group Graph Club. Our team reviewed it and handled it.',
    });
  });

  it('sends nothing to a suspended or deleted reporter', async () => {
    const first = await report(member, 'group', groupId);
    const second = await report(outsider, 'user', leader.id);
    await prisma.user.update({ where: { id: member.id }, data: { status: 'suspended' } });
    await prisma.user.update({ where: { id: outsider.id }, data: { deletedAt: new Date() } });
    await call('post', `/admin/reports/${first}/dismiss`, admin, { note: 'x' }).expect(200);
    await call('post', `/admin/reports/${second}/resolve`, admin, { action: 'none', note: 'x' }).expect(200);
    expect(await prisma.notification.count({ where: { type: 'report_reviewed' } })).toBe(0);
  });
});
