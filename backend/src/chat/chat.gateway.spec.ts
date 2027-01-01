// imports: the 404 and 409 errors, so the fake services can throw what the real ones throw. "Logger" is silenced in one test.
import { ConflictException, Logger, NotFoundException } from '@nestjs/common';
// import type: the socket.io namespace type. a small fake stands in for it.
import type { Namespace } from 'socket.io';
// imports: the service types. small fakes stand in for them.
import { ChatAuthService, ChatSession } from './chat-auth.service';
import { ChatRateLimiter } from './chat-rate-limiter';
import { ChatRoomsService } from './chat-rooms.service';
import { MessagesService } from './messages.service';
// import: the gateway under test.
// borrows only the type of the inbox service, for the fake.
import type { InboxService } from './inbox.service';
import { ChatGateway } from './chat.gateway';

// the people and the group in the tests.
const USER_ID = 3;
const GROUP_ID = 26;
// one fixed time for a saved message.
const SENT_AT = new Date('2026-12-19T10:00:00.000Z');

// the event handlers that the gateway registers on one fake socket, by event name.
type Handler = (payload?: unknown, ack?: unknown) => void;

// a fake socket: it records what the gateway does with it.
interface FakeSocket {
  id: string;
  data: { session?: ChatSession };
  handshake: { headers: { cookie?: string } };
  handlers: Map<string, Handler>;
  on: jest.Mock;
  join: jest.Mock;
  leave: jest.Mock;
  emit: jest.Mock;
  disconnect: jest.Mock;
}

// builds a fake socket with an optional session.
function fakeSocket(session?: ChatSession): FakeSocket {
  const handlers = new Map<string, Handler>();
  return {
    id: 'socket-1',
    data: { session },
    handshake: { headers: { cookie: 'access_token=fake' } },
    handlers,
    on: jest.fn((event: string, handler: Handler) => handlers.set(event, handler)),
    join: jest.fn(),
    leave: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
  };
}

// a session that is still valid for 15 minutes.
function freshSession(): ChatSession {
  return { userId: USER_ID, expiresAt: new Date(Date.now() + 15 * 60 * 1000) };
}

// sends one event to the fake socket the way a client does, and waits for the ack reply.
function sendEvent(socket: FakeSocket, event: string, payload: unknown): Promise<unknown> {
  return new Promise((resolve) => {
    const handler = socket.handlers.get(event);
    if (!handler) {
      throw new Error(`no handler for ${event}`);
    }
    handler(payload, resolve);
  });
}

// "describe" groups the tests for one thing. here: the chat gateway.
describe('ChatGateway', () => {
  // every fake function, each kept in its own variable (lint rule "unbound-method").
  let authenticate: jest.Mock;
  let isAccountActive: jest.Mock;
  let findReadableGroup: jest.Mock;
  let createMessage: jest.Mock;
  let attach: jest.Mock;
  let use: jest.Mock;
  let to: jest.Mock;
  let roomEmit: jest.Mock;
  let tryConsume: jest.Mock;
  let tryConsumeRoomEvent: jest.Mock;
  // the fake "/chat" namespace.
  let namespace: Namespace;
  // the gateway under test.
  let gateway: ChatGateway;

  // "beforeEach" runs before every test, so each test starts fresh, on the happy path.
  beforeEach(() => {
    authenticate = jest.fn().mockResolvedValue(freshSession());
    isAccountActive = jest.fn().mockResolvedValue(true);
    findReadableGroup = jest.fn().mockResolvedValue({ id: GROUP_ID, status: 'active' });
    createMessage = jest.fn().mockResolvedValue({
      id: 9007n,
      groupId: GROUP_ID,
      body: 'Hello group',
      author: { id: USER_ID, name: 'Rafi Sarker' },
      createdAt: SENT_AT,
    });
    attach = jest.fn();
    use = jest.fn();
    roomEmit = jest.fn();
    to = jest.fn().mockReturnValue({ emit: roomEmit });
    namespace = { use, to } as unknown as Namespace;
    // the rate limit lets every message go, unless a test says otherwise.
    tryConsume = jest.fn().mockReturnValue(true);
    tryConsumeRoomEvent = jest.fn().mockReturnValue(true);

    gateway = new ChatGateway(
      { authenticate, isAccountActive } as unknown as ChatAuthService,
      { findReadableGroup, createMessage } as unknown as MessagesService,
      { attach } as unknown as ChatRoomsService,
      { tryConsume, tryConsumeRoomEvent } as unknown as ChatRateLimiter,
      // a fake inbox. the inbox has its own tests.
      { announceNewMessage: jest.fn() } as unknown as InboxService,
    );
    // nestjs fills the @WebSocketServer() field when the app starts. the test fills it by hand.
    Object.assign(gateway, { namespace });
    gateway.afterInit(namespace);
  });

  // runs the connection middleware for one socket and gives back what it passed to next().
  function runMiddleware(socket: FakeSocket): Promise<unknown> {
    const middleware = use.mock.calls[0][0] as (socket: unknown, next: (error?: unknown) => void) => void;
    return new Promise((resolve) => middleware(socket, resolve));
  }

  describe('connecting', () => {
    // the rooms service gets the namespace, so other modules can cut off a removed member.
    it('hands the namespace to the rooms service', () => {
      expect(attach).toHaveBeenCalledWith(namespace);
    });

    // a good login cookie is accepted, and the session is kept on the socket.
    it('accepts a connection with a good login cookie', async () => {
      const socket = fakeSocket();

      await expect(runMiddleware(socket)).resolves.toBeUndefined();
      expect(authenticate).toHaveBeenCalledWith('access_token=fake');
      expect(socket.data.session?.userId).toBe(USER_ID);
    });

    // safety: no login refuses the connection with the same 401 sentence as the http guard.
    it('refuses a connection without a valid login', async () => {
      authenticate.mockResolvedValue(null);
      const socket = fakeSocket();

      const error = (await runMiddleware(socket)) as Error & { data: unknown };

      expect(error.message).toBe('Please log in to continue');
      expect(error.data).toEqual({ status_code: 401, message: 'Please log in to continue', errors: [] });
      expect(socket.data.session).toBeUndefined();
    });

    // safety: an unexpected problem refuses the connection with the generic sentence, never the real details.
    it('refuses with the generic sentence when the check itself fails', async () => {
      jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      authenticate.mockRejectedValue(new Error('database is down'));

      const error = (await runMiddleware(fakeSocket())) as Error;

      expect(error.message).toBe('Something went wrong on our side');
    });

    // an accepted connection joins the private room of its person and listens for the three client events.
    it('joins the private room and listens for the three client events', () => {
      const socket = fakeSocket(freshSession());

      gateway.handleConnection(socket as never);

      expect(socket.join).toHaveBeenCalledWith('user:3');
      expect([...socket.handlers.keys()].sort()).toEqual(['join_group', 'leave_group', 'send_message']);
      gateway.handleDisconnect(socket as never);
    });
  });

  describe('join_group', () => {
    // an active member joins the group room and gets the group id back.
    it('lets an active member join the group room', async () => {
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      const reply = await sendEvent(socket, 'join_group', { group_id: GROUP_ID });

      expect(reply).toEqual({ data: { group_id: GROUP_ID } });
      expect(socket.join).toHaveBeenCalledWith('group:26');
      // the membership is checked before and after joining.
      expect(findReadableGroup).toHaveBeenCalledTimes(2);
      gateway.handleDisconnect(socket as never);
    });

    // safety: a non-member gets the group's 404 and never joins the room.
    it('refuses a non-member with 404', async () => {
      findReadableGroup.mockResolvedValue(null);
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      const reply = await sendEvent(socket, 'join_group', { group_id: GROUP_ID });

      expect(reply).toEqual({ status_code: 404, message: 'This group does not exist', errors: [] });
      expect(socket.join).not.toHaveBeenCalledWith('group:26');
      gateway.handleDisconnect(socket as never);
    });

    // safety: a removal at the same moment as the join is caught by the second check, and the room is left again.
    it('leaves the room again when the person was removed during the join', async () => {
      findReadableGroup.mockResolvedValueOnce({ id: GROUP_ID, status: 'active' }).mockResolvedValueOnce(null);
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      const reply = await sendEvent(socket, 'join_group', { group_id: GROUP_ID });

      expect(reply).toEqual({ status_code: 404, message: 'This group does not exist', errors: [] });
      expect(socket.leave).toHaveBeenCalledWith('group:26');
      gateway.handleDisconnect(socket as never);
    });

    // bad data gives 400 with the snake_case field name.
    it('refuses bad data with 400', async () => {
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      const reply = (await sendEvent(socket, 'join_group', { group_id: 'abc' })) as {
        status_code: number;
        errors: { field: string }[];
      };

      expect(reply.status_code).toBe(400);
      expect(reply.errors.every((item) => item.field === 'group_id')).toBe(true);
      gateway.handleDisconnect(socket as never);
    });
  });

  describe('leave_group', () => {
    // a connection can always leave a room.
    it('leaves the group room', async () => {
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      const reply = await sendEvent(socket, 'leave_group', { group_id: GROUP_ID });

      expect(reply).toEqual({ data: { group_id: GROUP_ID } });
      expect(socket.leave).toHaveBeenCalledWith('group:26');
      gateway.handleDisconnect(socket as never);
    });

    // a client that sends only an ack function and no data still gets a reply (a 400, because group_id is missing).
    it('replies when the client sends only the ack function', async () => {
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      const reply = await new Promise((resolve) => socket.handlers.get('leave_group')?.(resolve));

      expect(reply).toEqual({ status_code: 400, message: 'The request could not be understood', errors: [] });
      gateway.handleDisconnect(socket as never);
    });
  });

  describe('send_message', () => {
    // the message is saved, sent to the whole group room, and given back in the reply.
    it('saves the message and sends it to the group room', async () => {
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      const reply = await sendEvent(socket, 'send_message', { group_id: GROUP_ID, body: '  Hello group  ' });

      const expected = {
        id: '9007',
        group_id: GROUP_ID,
        body: 'Hello group',
        author: { id: USER_ID, name: 'Rafi Sarker' },
        created_at: '2026-12-19T10:00:00.000Z',
      };
      expect(reply).toEqual({ data: expected });
      // the body arrives trimmed, and the sender is the person from the session.
      expect(createMessage).toHaveBeenCalledWith(GROUP_ID, USER_ID, 'Hello group');
      expect(to).toHaveBeenCalledWith('group:26');
      expect(roomEmit).toHaveBeenCalledWith('new_message', expected);
      gateway.handleDisconnect(socket as never);
    });

    // a service rule (404, 409) reaches the client as the same three-key reply, and nothing is sent to the room.
    it('passes a service refusal to the client and sends nothing to the room', async () => {
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      createMessage.mockRejectedValueOnce(new NotFoundException('This group does not exist'));
      await expect(sendEvent(socket, 'send_message', { group_id: GROUP_ID, body: 'Hi' })).resolves.toEqual({
        status_code: 404,
        message: 'This group does not exist',
        errors: [],
      });

      createMessage.mockRejectedValueOnce(new ConflictException('Messages cannot be sent in an archived group'));
      await expect(sendEvent(socket, 'send_message', { group_id: GROUP_ID, body: 'Hi' })).resolves.toMatchObject({
        status_code: 409,
      });

      expect(roomEmit).not.toHaveBeenCalled();
      expect(socket.disconnect).not.toHaveBeenCalled();
      gateway.handleDisconnect(socket as never);
    });

    // safety: an account suspended while connected gets 401 on the next event, and the connection is closed.
    it('refuses an account that became suspended and closes the connection', async () => {
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);
      isAccountActive.mockResolvedValue(false);

      const reply = await sendEvent(socket, 'send_message', { group_id: GROUP_ID, body: 'Hi' });

      expect(reply).toEqual({ status_code: 401, message: 'Please log in to continue', errors: [] });
      expect(createMessage).not.toHaveBeenCalled();
      expect(socket.disconnect).toHaveBeenCalledWith(true);
      gateway.handleDisconnect(socket as never);
    });

    // safety: an event after the token's expiry time gets 401 and closes the connection.
    it('refuses an event after the token has expired', async () => {
      const socket = fakeSocket({ userId: USER_ID, expiresAt: new Date(Date.now() + 60_000) });
      gateway.handleConnection(socket as never);
      // the token ran out while the connection stayed open.
      socket.data.session = { userId: USER_ID, expiresAt: new Date(Date.now() - 1000) };

      const reply = await sendEvent(socket, 'send_message', { group_id: GROUP_ID, body: 'Hi' });

      expect(reply).toEqual({ status_code: 401, message: 'Please log in to continue', errors: [] });
      expect(socket.disconnect).toHaveBeenCalledWith(true);
      gateway.handleDisconnect(socket as never);
    });
  });

  describe('the message rate limit', () => {
    // every send attempt is counted for the logged-in person.
    it('counts each send attempt for the logged-in person', async () => {
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      await sendEvent(socket, 'send_message', { group_id: GROUP_ID, body: 'Hi' });

      expect(tryConsume).toHaveBeenCalledWith(USER_ID);
      gateway.handleDisconnect(socket as never);
    });

    // safety: over the limit, the message is refused with 429 before any database work, and the connection stays open.
    it('refuses with 429 over the limit, before any database work', async () => {
      tryConsume.mockReturnValue(false);
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      const reply = await sendEvent(socket, 'send_message', { group_id: GROUP_ID, body: 'Hi' });

      expect(reply).toEqual({ status_code: 429, message: 'Too many requests. Please try again later', errors: [] });
      expect(isAccountActive).not.toHaveBeenCalled();
      expect(createMessage).not.toHaveBeenCalled();
      expect(roomEmit).not.toHaveBeenCalled();
      expect(socket.disconnect).not.toHaveBeenCalled();
      gateway.handleDisconnect(socket as never);
    });

    // joining and leaving have their own count, so they never use up messages.
    it('counts join and leave as room events, not as messages', async () => {
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);

      await sendEvent(socket, 'join_group', { group_id: GROUP_ID });
      await sendEvent(socket, 'leave_group', { group_id: GROUP_ID });

      expect(tryConsume).not.toHaveBeenCalled();
      expect(tryConsumeRoomEvent).toHaveBeenCalledTimes(2);
      gateway.handleDisconnect(socket as never);
    });

    // safety: over the room limit, both events get 429 before any database work.
    it('refuses join and leave with 429 over the room limit', async () => {
      tryConsumeRoomEvent.mockReturnValue(false);
      const socket = fakeSocket(freshSession());
      gateway.handleConnection(socket as never);
      const refused = { status_code: 429, message: 'Too many requests. Please try again later', errors: [] };

      await expect(sendEvent(socket, 'join_group', { group_id: GROUP_ID })).resolves.toEqual(refused);
      await expect(sendEvent(socket, 'leave_group', { group_id: GROUP_ID })).resolves.toEqual(refused);

      expect(isAccountActive).not.toHaveBeenCalled();
      expect(findReadableGroup).not.toHaveBeenCalled();
      expect(socket.leave).not.toHaveBeenCalled();
      gateway.handleDisconnect(socket as never);
    });
  });

  describe('token expiry', () => {
    // "useFakeTimers" lets the test move the clock forward without waiting for real minutes.
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    // safety: the connection closes itself when the 15-minute token runs out, and the client is told why.
    it('closes the connection at the expiry time with session_expired', () => {
      const socket = fakeSocket({ userId: USER_ID, expiresAt: new Date(Date.now() + 15 * 60 * 1000) });
      gateway.handleConnection(socket as never);

      jest.advanceTimersByTime(15 * 60 * 1000 - 1);
      expect(socket.disconnect).not.toHaveBeenCalled();

      jest.advanceTimersByTime(1);
      expect(socket.emit).toHaveBeenCalledWith('session_expired', {
        status_code: 401,
        message: 'Please log in to continue',
        errors: [],
      });
      expect(socket.disconnect).toHaveBeenCalledWith(true);
    });

    // a connection that closes earlier stops its timer, so nothing fires later.
    it('stops the timer when the connection closes earlier', () => {
      const socket = fakeSocket({ userId: USER_ID, expiresAt: new Date(Date.now() + 60_000) });
      gateway.handleConnection(socket as never);

      gateway.handleDisconnect(socket as never);
      jest.advanceTimersByTime(60_000);

      expect(socket.emit).not.toHaveBeenCalled();
      expect(socket.disconnect).not.toHaveBeenCalled();
    });
  });
});
