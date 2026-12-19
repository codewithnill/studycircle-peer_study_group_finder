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
});
