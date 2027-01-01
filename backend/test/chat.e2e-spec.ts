// imports the type of a built nestjs app, so the variable below has a clear type.
import type { INestApplication } from '@nestjs/common';
// imports supertest. it sends http requests to the app (here: the remove and leave routes).
import request from 'supertest';
// imports the server type that supertest expects.
import type { App } from 'supertest/types';
// imports the socket.io client. it opens real live connections to the app, the same way the frontend will.
// "Socket" is the type of one client connection.
import { io, type Socket } from 'socket.io-client';
// imports the prisma client type and the fixed words the test needs.
// safety: the fixed words come from the generated client and are never typed by hand.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  Mode,
  PrismaClient,
  UserStatus,
} from '../src/generated/prisma/client';
// imports the helpers that build the test database client and empty every table.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// imports the helper that builds the test app on a real port, with the same setup as the real server.
import { createListeningTestApp } from './support/create-test-app';
// imports the helper that registers and logs in a test account through the real routes.
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// the exact messages and event names the frontend relies on. they are written out on purpose,
// so a changed message or name makes this test fail and forces a decision.
const UNAUTHENTICATED_MESSAGE = 'Please log in to continue';
const GROUP_NOT_FOUND_MESSAGE = 'This group does not exist';
const ARCHIVED_MESSAGE = 'Messages cannot be sent in an archived group';
const DELETE_ARCHIVED_MESSAGE = 'Messages cannot be deleted in an archived group';
const MESSAGE_NOT_FOUND_MESSAGE = 'This message does not exist';
const DELETE_NOT_ALLOWED_MESSAGE = 'Only the author or the group leader can delete this message';
const RATE_LIMIT_MESSAGE = 'Too many requests. Please try again later';

// the test accounts. each test uses at most four, because register and login allow five per minute.
// safety: these are made-up passwords for the empty test database only.
const LEADER = { name: 'Group Leader', email: 'leader@example.com', password: 'Correct-horse-9' };
const MEMBER = { name: 'Chat Member', email: 'member@example.com', password: 'Correct-horse-9' };
const STRANGER = { name: 'Stranger Student', email: 'stranger@example.com', password: 'Correct-horse-9' };

// the exact keys of one message on the socket, sorted a to z.
// safety: no email, no user status, no token. only the id, the group, the text, the author, and the time.
const MESSAGE_KEYS = ['author', 'body', 'created_at', 'group_id', 'id'];

// how long a test waits to be sure that an event did NOT arrive.
const QUIET_WAIT_MS = 300;

// the one allowed frontend address. configureApp() refuses to start without it, so it is always set here.
const FRONTEND_URL = (process.env['FRONTEND_URL'] ?? '').replace(/\/+$/, '');

// builds the three-key error body, so each check reads in one short line.
function errorBody(statusCode: number, message: string) {
  return { status_code: statusCode, message, errors: [] };
}

// waits a little, without blocking anything else.
function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// what a connection attempt gives back: the socket, and the error when the connection was refused.
interface ConnectResult {
  socket: Socket;
  error?: Error & { data?: unknown };
}

// these tests check the live chat from the outside, over real connections, the same way the frontend will use it.
describe('chat gateway (e2e)', () => {
  // the test database client. it sets up states and reads rows back.
  let prisma: PrismaClient;
  // a fresh app on a real port for every test. a fresh app also means fresh rate limit counts.
  let app: INestApplication<App>;
  // the chat address of the test app, like http://127.0.0.1:53017/chat.
  let chatUrl: string;
  // an active subject, made fresh for every test.
  let subjectId: number;
  // every socket opened in a test, so they can all be closed afterwards.
  let openSockets: Socket[];

  // opens a live connection. "cookie" is the login cookie (or none), and "origin" is the page address (or none).
  // the node client may set these two headers by hand. a real browser sets them by itself.
  function connect(cookie: string | null, origin: string | null = FRONTEND_URL): Promise<ConnectResult> {
    const headers: Record<string, string> = {};
    if (origin !== null) {
      headers['Origin'] = origin;
    }
    if (cookie !== null) {
      headers['Cookie'] = cookie;
    }
    const socket = io(`${chatUrl}`, {
      // websocket only, so each test opens exactly one real connection.
      transports: ['websocket'],
      extraHeaders: headers,
      // no automatic retry, so a refused connection stays refused.
      reconnection: false,
      // a new connection every time, never a shared one.
      forceNew: true,
    });
    openSockets.push(socket);
    return new Promise((resolve) => {
      socket.once('connect', () => resolve({ socket }));
      socket.once('connect_error', (error: Error & { data?: unknown }) => resolve({ socket, error }));
    });
  }

  // opens a connection for a logged-in account and fails the test at once if it is refused.
  async function connectAs(account: LoggedInAccount): Promise<Socket> {
    const { socket, error } = await connect(account.cookie);
    if (error) {
      throw new Error(`the connection was refused: ${error.message}`);
    }
    return socket;
  }

  // sends one event and waits for the ack reply.
  function ask(socket: Socket, event: string, data: unknown): Promise<unknown> {
    return socket.timeout(5000).emitWithAck(event, data);
  }

  // waits for the next copy of one server event on a socket.
  function nextEvent(socket: Socket, event: string): Promise<unknown> {
    return new Promise((resolve) => socket.once(event, resolve));
  }

  // collects every copy of one server event on a socket, so a test can check later that none arrived.
  function collect(socket: Socket, event: string): unknown[] {
    const seen: unknown[] = [];
    socket.on(event, (payload: unknown) => seen.push(payload));
    return seen;
  }

  // makes a group and its leader row straight in the test database, and gives back the new group id.
  async function seedGroup(leaderId: number, status: GroupStatus = GroupStatus.active): Promise<number> {
    const group = await prisma.group.create({
      data: {
        title: 'Graph Theory Prep',
        subjectId,
        leaderId,
        description: 'Made by the test.',
        mode: Mode.online,
        maxSize: 5,
        status,
      },
      select: { id: true },
    });
    await prisma.groupMember.create({
      data: { groupId: group.id, userId: leaderId, role: GroupMemberRole.leader, status: GroupMemberStatus.active },
    });
    return group.id;
  }

  // saves messages straight in the test database, one after the other, and gives back their ids, oldest first.
  // "createMany" cannot give ids back, so the rows are made one by one. the ids then grow in the same order.
  async function seedMessages(groupId: number, userId: number, count: number): Promise<bigint[]> {
    const ids: bigint[] = [];
    for (let i = 1; i <= count; i += 1) {
      const row = await prisma.message.create({
        data: { groupId, userId, body: `Message ${i}` },
        select: { id: true },
      });
      ids.push(row.id);
    }
    return ids;
  }

  // reads one page of a group's history through the real route.
  function getHistory(account: LoggedInAccount, groupId: number, query = '') {
    return request(app.getHttpServer()).get(`/api/v1/groups/${groupId}/messages${query}`).set('Cookie', account.cookie);
  }

  // deletes one message through the real route.
  function deleteMessage(account: LoggedInAccount, messageId: bigint | string) {
    return request(app.getHttpServer()).delete(`/api/v1/messages/${messageId}`).set('Cookie', account.cookie);
  }

  // adds a person to a group straight in the test database, as an active member.
  async function addMember(groupId: number, userId: number): Promise<void> {
    await prisma.groupMember.create({
      data: { groupId, userId, role: GroupMemberRole.member, status: GroupMemberStatus.active },
    });
  }

  // runs once before all tests. builds the test database client. the guard runs inside the helper.
  beforeAll(() => {
    prisma = createTestPrisma();
    if (FRONTEND_URL === '') {
      throw new Error('FRONTEND_URL is missing. add it to backend/.env (see backend/.env.example).');
    }
  });

  // runs once after all tests. closes the connection, so jest can exit cleanly.
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // runs before each test: empty every table, build a fresh app on a free port, and make one active subject.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    const listening = await createListeningTestApp();
    app = listening.app;
    chatUrl = `${listening.baseUrl}/chat`;
    subjectId = (await prisma.subject.create({ data: { name: 'Data Structures' } })).id;
    openSockets = [];
  });

  // runs after each test: close every socket first, then the app and its database connection.
  afterEach(async () => {
    for (const socket of openSockets) {
      socket.close();
    }
    await app.close();
  });

  describe('connecting', () => {
    // safety: no login cookie means no connection, with the same 401 sentence as the http routes.
    it('refuses a connection without a login cookie', async () => {
      const { error } = await connect(null);

      expect(error?.message).toBe(UNAUTHENTICATED_MESSAGE);
      expect(error?.data).toEqual(errorBody(401, UNAUTHENTICATED_MESSAGE));
    });

    // safety: a wrong origin and a missing origin are refused before the login is even read.
    it('refuses a wrong origin and a missing origin, even with a good cookie', async () => {
      const member = await registerAndLogin(app, MEMBER);

      const wrong = await connect(member.cookie, 'http://evil.example.com');
      const missing = await connect(member.cookie, null);

      expect(wrong.error).toBeDefined();
      expect(wrong.socket.connected).toBe(false);
      expect(missing.error).toBeDefined();
      expect(missing.socket.connected).toBe(false);
    });

    // safety: a suspended account and a deleted account cannot connect, even with a token that has not expired.
    it('refuses a suspended or deleted account', async () => {
      const member = await registerAndLogin(app, MEMBER);

      await prisma.user.update({ where: { id: member.id }, data: { status: UserStatus.suspended } });
      expect((await connect(member.cookie)).error?.message).toBe(UNAUTHENTICATED_MESSAGE);

      await prisma.user.update({
        where: { id: member.id },
        data: { status: UserStatus.active, deletedAt: new Date() },
      });
      expect((await connect(member.cookie)).error?.message).toBe(UNAUTHENTICATED_MESSAGE);
    });
  });

  describe('sending and receiving', () => {
    // the main path: two members join, one sends, both get the saved message, and the row is in the database.
    it('saves a message and sends it to every member in the group room, with no email', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const leaderSocket = await connectAs(leader);
      const memberSocket = await connectAs(member);

      await expect(ask(leaderSocket, 'join_group', { group_id: groupId })).resolves.toEqual({
        data: { group_id: groupId },
      });
      await expect(ask(memberSocket, 'join_group', { group_id: groupId })).resolves.toEqual({
        data: { group_id: groupId },
      });

      const arrived = nextEvent(memberSocket, 'new_message');
      const reply = (await ask(leaderSocket, 'send_message', {
        group_id: groupId,
        body: '  Bring the past paper  ',
      })) as {
        data: Record<string, unknown>;
      };
      const received = (await arrived) as Record<string, unknown>;

      // the reply and the live event carry the same message.
      expect(received).toEqual(reply.data);
      expect(Object.keys(received).sort()).toEqual(MESSAGE_KEYS);
      expect(received).toMatchObject({
        group_id: groupId,
        body: 'Bring the past paper',
        author: { id: leader.id, name: LEADER.name },
      });
      // the bigint id travels as text.
      expect(typeof received['id']).toBe('string');
      // safety: no email of anyone is in the event.
      expect(JSON.stringify(received).includes('@example.com')).toBe(false);

      // the message is saved in postgresql, trimmed, and not deleted.
      const rows = await prisma.message.findMany({ where: { groupId } });
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ userId: leader.id, body: 'Bring the past paper', deletedAt: null });
      expect(rows[0].id.toString()).toBe(received['id']);
    });

    // safety: a stranger can neither join the room nor send, and gets the same 404 as the http group routes.
    it('refuses a non-member with 404 on join and on send', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      const strangerSocket = await connectAs(stranger);

      await expect(ask(strangerSocket, 'join_group', { group_id: groupId })).resolves.toEqual(
        errorBody(404, GROUP_NOT_FOUND_MESSAGE),
      );
      await expect(ask(strangerSocket, 'send_message', { group_id: groupId, body: 'Hello?' })).resolves.toEqual(
        errorBody(404, GROUP_NOT_FOUND_MESSAGE),
      );
      // an unknown group gives the same reply.
      await expect(ask(strangerSocket, 'join_group', { group_id: 99999 })).resolves.toEqual(
        errorBody(404, GROUP_NOT_FOUND_MESSAGE),
      );
      expect(await prisma.message.count()).toBe(0);
    });

    // bad data is refused with 400 and the snake_case field name. an unknown field is refused too.
    it('refuses bad data with 400 and the field name', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      const socket = await connectAs(leader);

      const blank = (await ask(socket, 'send_message', { group_id: groupId, body: '    ' })) as {
        status_code: number;
        errors: { field: string }[];
      };
      expect(blank.status_code).toBe(400);
      expect(blank.errors.every((item) => item.field === 'body')).toBe(true);

      // safety: nobody can choose the sender with an extra field.
      await expect(ask(socket, 'send_message', { group_id: groupId, body: 'Hi', user_id: 1 })).resolves.toEqual({
        status_code: 400,
        message: 'Validation failed',
        errors: [{ field: 'user_id', message: 'property user_id should not exist' }],
      });
      expect(await prisma.message.count()).toBe(0);
    });

    // an archived group stays readable, but takes no new messages.
    it('lets a member join an archived group but refuses new messages with 409', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id, GroupStatus.archived);
      const socket = await connectAs(leader);

      await expect(ask(socket, 'join_group', { group_id: groupId })).resolves.toEqual({ data: { group_id: groupId } });
      await expect(ask(socket, 'send_message', { group_id: groupId, body: 'Anyone here?' })).resolves.toEqual(
        errorBody(409, ARCHIVED_MESSAGE),
      );
      expect(await prisma.message.count()).toBe(0);
    });
  });

  describe('losing access while connected', () => {
    // safety: the leader removes a member through the real route. the member's own open connection is told,
    // stops receiving at once, and can no longer send or join again.
    it('cuts a removed member off at once, on their own open connection', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const leaderSocket = await connectAs(leader);
      const memberSocket = await connectAs(member);
      await ask(leaderSocket, 'join_group', { group_id: groupId });
      await ask(memberSocket, 'join_group', { group_id: groupId });
      const memberInbox = collect(memberSocket, 'new_message');

      // the removal, through the real http route, as the leader.
      const removedEvent = nextEvent(memberSocket, 'removed_from_group');
      await request(app.getHttpServer())
        .delete(`/api/v1/groups/${groupId}/members/${member.id}`)
        .set('Cookie', leader.cookie)
        .expect(200);
      await expect(removedEvent).resolves.toEqual({ group_id: groupId });

      // the leader keeps talking. the removed member's connection receives nothing.
      await ask(leaderSocket, 'send_message', { group_id: groupId, body: 'After the removal' });
      await pause(QUIET_WAIT_MS);
      expect(memberInbox).toEqual([]);

      // the removed member's own connection can no longer send or join again.
      await expect(ask(memberSocket, 'send_message', { group_id: groupId, body: 'Still here?' })).resolves.toEqual(
        errorBody(404, GROUP_NOT_FOUND_MESSAGE),
      );
      await expect(ask(memberSocket, 'join_group', { group_id: groupId })).resolves.toEqual(
        errorBody(404, GROUP_NOT_FOUND_MESSAGE),
      );
      // the connection itself stays open: the person may still be in other groups.
      expect(memberSocket.connected).toBe(true);
    });

    // a member who leaves through the real route stops receiving the group's messages, with no event.
    it('stops sending messages to a member who left', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const leaderSocket = await connectAs(leader);
      const memberSocket = await connectAs(member);
      await ask(leaderSocket, 'join_group', { group_id: groupId });
      await ask(memberSocket, 'join_group', { group_id: groupId });
      const memberInbox = collect(memberSocket, 'new_message');
      const removedEvents = collect(memberSocket, 'removed_from_group');

      await request(app.getHttpServer())
        .post(`/api/v1/groups/${groupId}/leave`)
        .set('Cookie', member.cookie)
        .expect(200);
      await ask(leaderSocket, 'send_message', { group_id: groupId, body: 'After the leave' });
      await pause(QUIET_WAIT_MS);

      expect(memberInbox).toEqual([]);
      expect(removedEvents).toEqual([]);
    });

    // safety: an account suspended while connected gets 401 on its next event, and the connection is closed.
    it('closes the open connection of an account that became suspended', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      const socket = await connectAs(leader);
      await ask(socket, 'join_group', { group_id: groupId });

      const closed = nextEvent(socket, 'disconnect');
      await prisma.user.update({ where: { id: leader.id }, data: { status: UserStatus.suspended } });

      await expect(ask(socket, 'send_message', { group_id: groupId, body: 'Hello' })).resolves.toEqual(
        errorBody(401, UNAUTHENTICATED_MESSAGE),
      );
      await closed;
      expect(socket.connected).toBe(false);
      expect(await prisma.message.count()).toBe(0);
    });
  });

  describe('the message rate limit', () => {
    // safety: 10 messages in a burst are fine, the 11th gets 429, and only 10 rows are saved.
    it('allows 10 messages in a burst and refuses the 11th with 429', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      const socket = await connectAs(leader);

      for (let i = 1; i <= 10; i += 1) {
        const reply = (await ask(socket, 'send_message', { group_id: groupId, body: `Burst ${i}` })) as {
          data?: unknown;
        };
        expect(reply.data).toBeDefined();
      }
      await expect(ask(socket, 'send_message', { group_id: groupId, body: 'One too many' })).resolves.toEqual(
        errorBody(429, RATE_LIMIT_MESSAGE),
      );

      expect(await prisma.message.count()).toBe(10);
      // the connection stays open. the person only has to wait a few seconds.
      expect(socket.connected).toBe(true);
    });

    // safety: 30 room events are fine, and the 31st gets 429.
    it('allows 30 join and leave events and refuses the 31st with 429', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      const socket = await connectAs(leader);

      for (let i = 1; i <= 15; i += 1) {
        await expect(ask(socket, 'join_group', { group_id: groupId })).resolves.toEqual({
          data: { group_id: groupId },
        });
        await expect(ask(socket, 'leave_group', { group_id: groupId })).resolves.toEqual({
          data: { group_id: groupId },
        });
      }
      await expect(ask(socket, 'join_group', { group_id: groupId })).resolves.toEqual(
        errorBody(429, RATE_LIMIT_MESSAGE),
      );
      expect(socket.connected).toBe(true);
    });
  });

  describe('GET /api/v1/groups/:id/messages (history)', () => {
    // 35 messages: the first page holds the newest 30, oldest first, and the cursor leads to the last 5.
    it('gives the history in cursor pages, oldest first inside a page', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      const ids = (await seedMessages(groupId, leader.id, 35)).map((id) => id.toString());

      const first = await getHistory(leader, groupId).expect(200);
      expect(first.body.data.map((item: { id: string }) => item.id)).toEqual(ids.slice(5));
      expect(first.body.meta).toEqual({ limit: 30, next_cursor: ids[5] });
      // each item has the same keys as the live new_message event, and no email.
      expect(Object.keys(first.body.data[0]).sort()).toEqual(MESSAGE_KEYS);
      expect(first.body.data[0]).toMatchObject({ group_id: groupId, author: { id: leader.id, name: LEADER.name } });
      expect(JSON.stringify(first.body).includes('@example.com')).toBe(false);

      const second = await getHistory(leader, groupId, `?before_id=${first.body.meta.next_cursor}`).expect(200);
      expect(second.body.data.map((item: { id: string }) => item.id)).toEqual(ids.slice(0, 5));
      expect(second.body.meta).toEqual({ limit: 30, next_cursor: null });
    });

    // the limit is fixed, not refused: a word uses 30, and a big number is cut down to 50.
    it('fixes a bad or too big limit', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);
      await seedMessages(groupId, leader.id, 3);

      expect((await getHistory(leader, groupId, '?limit=abc').expect(200)).body.meta.limit).toBe(30);
      expect((await getHistory(leader, groupId, '?limit=999').expect(200)).body.meta.limit).toBe(50);
      const small = await getHistory(leader, groupId, '?limit=2').expect(200);
      expect(small.body.data).toHaveLength(2);
      expect(small.body.meta.next_cursor).not.toBeNull();
    });

    // a broken cursor and an unknown key are refused with 400 and the field named in snake_case.
    it('refuses a bad before_id and an unknown key with 400', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);

      for (const value of ['abc', '-1', '1.5', '99999999999999999999']) {
        const reply = await getHistory(leader, groupId, `?before_id=${value}`).expect(400);
        expect(reply.body).toEqual({
          status_code: 400,
          message: 'Validation failed',
          errors: [{ field: 'before_id', message: 'before_id must be an id written as digits, like 9007' }],
        });
      }
      const unknown = await getHistory(leader, groupId, '?user_id=1').expect(400);
      expect(unknown.body.errors).toEqual([{ field: 'user_id', message: 'property user_id should not exist' }]);
    });

    // safety: deleted messages and messages of a suspended account are never shown.
    // messages of a person who left stay, with their name.
    it('hides deleted messages and suspended authors, and keeps messages of people who left', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await addMember(groupId, stranger.id);
      const [kept, deleted] = await seedMessages(groupId, leader.id, 2);
      const [fromLeaver] = await seedMessages(groupId, member.id, 1);
      const [fromSuspended] = await seedMessages(groupId, stranger.id, 1);
      await prisma.message.update({ where: { id: deleted }, data: { deletedAt: new Date() } });
      await prisma.groupMember.updateMany({
        where: { groupId, userId: member.id },
        data: { status: GroupMemberStatus.left, leftAt: new Date() },
      });
      await prisma.user.update({ where: { id: stranger.id }, data: { status: UserStatus.suspended } });

      const reply = await getHistory(leader, groupId).expect(200);

      const shown = reply.body.data.map((item: { id: string }) => item.id);
      expect(shown).toEqual([kept.toString(), fromLeaver.toString()]);
      expect(shown).not.toContain(fromSuspended.toString());
    });

    // safety: a stranger gets the group's 404, and a removed member gets it at once with their own login.
    it('refuses a stranger and a removed member with 404', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await seedMessages(groupId, leader.id, 2);

      expect((await getHistory(stranger, groupId).expect(404)).body).toEqual(errorBody(404, GROUP_NOT_FOUND_MESSAGE));

      // the member can read the history, until the leader removes them through the real route.
      await getHistory(member, groupId).expect(200);
      await request(app.getHttpServer())
        .delete(`/api/v1/groups/${groupId}/members/${member.id}`)
        .set('Cookie', leader.cookie)
        .expect(200);
      expect((await getHistory(member, groupId).expect(404)).body).toEqual(errorBody(404, GROUP_NOT_FOUND_MESSAGE));
    });

    // an archived group's history stays readable.
    it('reads the history of an archived group', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id, GroupStatus.archived);
      await seedMessages(groupId, leader.id, 1);

      expect((await getHistory(leader, groupId).expect(200)).body.data).toHaveLength(1);
    });
  });

  describe('DELETE /api/v1/messages/:id', () => {
    // the author deletes their own message: a soft delete, the live room is told, and the history no longer shows it.
    it('lets the author delete their own message, tells the room, and hides it from the history', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const [messageId] = await seedMessages(groupId, member.id, 1);
      const leaderSocket = await connectAs(leader);
      await ask(leaderSocket, 'join_group', { group_id: groupId });

      const announced = nextEvent(leaderSocket, 'message_deleted');
      const reply = await deleteMessage(member, messageId).expect(200);

      expect(reply.body).toEqual({ data: { id: messageId.toString(), deleted: true } });
      await expect(announced).resolves.toEqual({ id: messageId.toString(), group_id: groupId });
      // the row stays, with deleted_at set.
      const row = await prisma.message.findUnique({ where: { id: messageId } });
      expect(row?.deletedAt).not.toBeNull();
      expect((await getHistory(leader, groupId).expect(200)).body.data).toEqual([]);
      // a second delete finds nothing.
      expect((await deleteMessage(member, messageId).expect(404)).body).toEqual(
        errorBody(404, MESSAGE_NOT_FOUND_MESSAGE),
      );
    });

    // only the author or the leader: another member gets 403, and the leader may delete any message.
    it('refuses another member with 403 and lets the leader delete any message', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const other = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await addMember(groupId, other.id);
      const [messageId] = await seedMessages(groupId, member.id, 1);

      expect((await deleteMessage(other, messageId).expect(403)).body).toEqual(
        errorBody(403, DELETE_NOT_ALLOWED_MESSAGE),
      );
      expect((await deleteMessage(leader, messageId).expect(200)).body.data).toEqual({
        id: messageId.toString(),
        deleted: true,
      });
    });

    // safety: a stranger, a word, a number too big for the column, and an unknown id all get the same 404.
    it('gives the same 404 to a stranger and to an id that can never exist', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      const [messageId] = await seedMessages(groupId, leader.id, 1);

      for (const id of [messageId.toString(), 'abc', '0', '99999999999999999999', '424242']) {
        const who = id === messageId.toString() ? stranger : leader;
        expect((await deleteMessage(who, id).expect(404)).body).toEqual(errorBody(404, MESSAGE_NOT_FOUND_MESSAGE));
      }
      // the real message is untouched.
      expect((await prisma.message.findUnique({ where: { id: messageId } }))?.deletedAt).toBeNull();
    });

    // an archived group's history never changes.
    it('refuses a delete in an archived group with 409', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id, GroupStatus.archived);
      const [messageId] = await seedMessages(groupId, leader.id, 1);

      expect((await deleteMessage(leader, messageId).expect(409)).body).toEqual(
        errorBody(409, DELETE_ARCHIVED_MESSAGE),
      );
    });
  });
});
