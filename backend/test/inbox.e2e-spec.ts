// borrows the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// borrows supertest, which sends http requests to the app.
import request from 'supertest';
import type { App } from 'supertest/types';
// borrows the socket.io client, which opens real live connections.
import { io, type Socket } from 'socket.io-client';
// borrows the database client type and the fixed words.
import { GroupMemberRole, Mode, PrismaClient } from '../src/generated/prisma/client';
// borrows the test helpers.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
import { createListeningTestApp } from './support/create-test-app';
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// safety: made-up accounts for the empty test database only.
const PASSWORD = 'Correct-horse-9';
const FRONTEND_URL = (process.env['FRONTEND_URL'] ?? '').replace(/\/+$/, '');

// waits a little, to be sure that an event did not arrive.
const pause = () => new Promise((resolve) => setTimeout(resolve, 300));

// these tests check the messages inbox from the outside, the way the header will use it.
describe('messages inbox (e2e)', () => {
  let prisma: PrismaClient;
  let app: INestApplication<App>;
  let chatUrl: string;
  let sockets: Socket[];
  let leader: LoggedInAccount;
  let member: LoggedInAccount;
  let groupId: number;
  let subjectId: number;

  beforeAll(() => {
    prisma = createTestPrisma();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // an empty database, a fresh app, a leader, a member, and one group for every test.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    const built = await createListeningTestApp();
    app = built.app;
    chatUrl = `${built.baseUrl}/chat`;
    sockets = [];
    subjectId = (await prisma.subject.create({ data: { name: 'Graph Theory' }, select: { id: true } })).id;
    leader = await registerAndLogin(app, { name: 'Group Leader', email: 'leader@example.com', password: PASSWORD });
    member = await registerAndLogin(app, { name: 'Chat Member', email: 'member@example.com', password: PASSWORD });
    groupId = await seedGroup('Graph Theory Prep');
  });

  afterEach(async () => {
    sockets.forEach((socket) => socket.disconnect());
    await app.close();
  });

  // makes a group with the leader and the member inside.
  async function seedGroup(title: string, status: 'active' | 'closed' | 'archived' = 'active'): Promise<number> {
    const group = await prisma.group.create({
      data: { title, subjectId, leaderId: leader.id, description: 'Made by the test.', mode: Mode.online, maxSize: 5, status },
      select: { id: true },
    });
    await prisma.groupMember.createMany({
      data: [
        { groupId: group.id, userId: leader.id, role: GroupMemberRole.leader },
        { groupId: group.id, userId: member.id, role: GroupMemberRole.member },
      ],
    });
    return group.id;
  }

  // saves one message straight in the database.
  function write(userId: number, body: string, group = groupId) {
    return prisma.message.create({ data: { groupId: group, userId, body }, select: { id: true } });
  }

  const get = (account: LoggedInAccount, path: string) =>
    request(app.getHttpServer()).get(`/api/v1/users/me/${path}`).set('Cookie', account.cookie);
  const markRead = (account: LoggedInAccount, group = groupId) =>
    request(app.getHttpServer()).post(`/api/v1/groups/${group}/messages/read`).set('Cookie', account.cookie);
  const unreadTotal = async (account: LoggedInAccount) =>
    (await get(account, 'inbox/unread-count').expect(200)).body.data.unread_count as number;

  // opens a live connection and collects the two inbox events. it does not join any group room.
  async function listen(account: LoggedInAccount) {
    const socket = io(chatUrl, {
      transports: ['websocket'],
      extraHeaders: { Origin: FRONTEND_URL, Cookie: account.cookie },
      reconnection: false,
      forceNew: true,
    });
    sockets.push(socket);
    const messages: unknown[] = [];
    const changes: unknown[] = [];
    socket.on('inbox_message', (payload: unknown) => messages.push(payload));
    socket.on('inbox_changed', (payload: unknown) => changes.push(payload));
    await new Promise<void>((resolve) => socket.once('connect', () => resolve()));
    return { socket, messages, changes };
  }

  // sends one chat message through the real socket event.
  async function send(socket: Socket, body: string): Promise<{ data: { id: string } }> {
    await socket.timeout(5000).emitWithAck('join_group', { group_id: groupId });
    return socket.timeout(5000).emitWithAck('send_message', { group_id: groupId, body });
  }

  it('needs a login', async () => {
    await request(app.getHttpServer()).get('/api/v1/users/me/inbox').expect(401);
    await request(app.getHttpServer()).post(`/api/v1/groups/${groupId}/messages/read`).expect(401);
  });

  it('lists the newest chat first, keeps empty groups last, and leaves archived groups out', async () => {
    const empty = await seedGroup('Empty Group');
    const closed = await seedGroup('Closed Group', 'closed');
    await seedGroup('Old Group', 'archived');
    await write(leader.id, 'first');
    await write(leader.id, 'newest', closed);

    const res = await get(member, 'inbox').expect(200);
    expect(res.body.data.map((item: { group_id: number }) => item.group_id)).toEqual([closed, groupId, empty]);
    expect(res.body.data[0]).toMatchObject({
      title: 'Closed Group',
      status: 'closed',
      unread_count: 1,
      last_message: { body: 'newest', author: { id: leader.id, name: 'Group Leader' } },
    });
    expect(res.body.data[2]).toMatchObject({ last_message: null, unread_count: 0 });
    expect(res.body.meta.total).toBe(3);
    expect(JSON.stringify(res.body).includes('@example.com')).toBe(false);

    const page = await get(member, 'inbox?page=2&limit=2').expect(200);
    expect(page.body.data.map((item: { group_id: number }) => item.group_id)).toEqual([empty]);
  });

  it('counts only visible messages of others that came after the join', async () => {
    const old = await write(leader.id, 'before the join');
    await prisma.message.update({ where: { id: old.id }, data: { createdAt: new Date('2020-01-01T00:00:00Z') } });
    await write(member.id, 'own message');
    const deleted = await write(leader.id, 'deleted');
    await prisma.message.update({ where: { id: deleted.id }, data: { deletedAt: new Date() } });
    await write(leader.id, 'counts');

    expect(await unreadTotal(member)).toBe(1);
  });

  it('marks a chat as read, and counts again for later messages', async () => {
    await write(leader.id, 'one');
    await write(leader.id, 'two');
    expect(await unreadTotal(member)).toBe(2);

    const res = await markRead(member).expect(200);
    expect(res.body.data).toEqual({ group_id: groupId, unread_count: 0 });
    await markRead(member).expect(200);
    expect(await unreadTotal(member)).toBe(0);
    await write(leader.id, 'three');
    expect(await unreadTotal(member)).toBe(1);
  });

  it('sends a new message to a member who has no chat open', async () => {
    const header = await listen(member);
    const chat = await listen(leader);
    const reply = await send(chat.socket, 'class at 5pm?');
    await pause();

    expect(header.messages).toEqual([
      {
        group_id: groupId,
        group_title: 'Graph Theory Prep',
        message: expect.objectContaining({ id: reply.data.id, body: 'class at 5pm?' }),
      },
    ]);
  });

  it('tells the inbox after a read and after a deleted message', async () => {
    const header = await listen(member);
    const message = await write(leader.id, 'hello');
    await markRead(member).expect(200);
    await request(app.getHttpServer()).delete(`/api/v1/messages/${message.id}`).set('Cookie', leader.cookie).expect(200);
    await pause();

    expect(header.changes).toEqual([{ group_id: groupId }, { group_id: groupId }]);
  });

  it('gives a removed member no row, no count, no read route, and no live event', async () => {
    await write(leader.id, 'secret');
    const header = await listen(member);
    const chat = await listen(leader);
    await request(app.getHttpServer())
      .delete(`/api/v1/groups/${groupId}/members/${member.id}`)
      .set('Cookie', leader.cookie)
      .expect(200);

    await send(chat.socket, 'after the removal');
    await pause();

    expect(header.messages).toEqual([]);
    expect((await get(member, 'inbox').expect(200)).body.data).toEqual([]);
    expect(await unreadTotal(member)).toBe(0);
    await markRead(member).expect(404);
  });
});
